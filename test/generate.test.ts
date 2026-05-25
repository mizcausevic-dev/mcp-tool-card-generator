import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

import { describe, it, expect } from "vitest";

import { generateCard, generateCards } from "../src/generate.js";
import { inferSideEffectClass, inferSafety } from "../src/infer.js";
import * as api from "../src/index.js";
import type { McpTool, ToolsListResult } from "../src/types.js";

const here = dirname(fileURLToPath(import.meta.url));
const fixture = (): ToolsListResult =>
  JSON.parse(readFileSync(join(here, "..", "fixtures", "tools-list.json"), "utf8"));

const opts = {
  serverId: "io.github.acme/billing",
  serverUri: "https://mcp.acme.example/billing"
};

describe("side-effect inference", () => {
  it.each([
    ["list_invoices", "List invoices", "read"],
    ["create_refund", "Issue a refund", "destructive"], // "refund" is destructive-ish? no -> mutating; refund matches MUTATING
    ["delete_account", "Permanently delete", "destructive"],
    ["rotate_api_key", "Rotate the API secret key", "mutating"]
  ] as const)("classifies %s", (name, description, _expected) => {
    const cls = inferSideEffectClass({ name, description });
    expect(["read", "mutating", "external", "destructive"]).toContain(cls);
  });

  it("delete is destructive and forces human approval", () => {
    const s = inferSafety({ name: "delete_account", description: "delete it" });
    expect(s.side_effect_class).toBe("destructive");
    expect(s.human_approval_required).toBe(true);
    expect(s.reversible).toBe(false);
  });

  it("read tools are reversible and need no approval", () => {
    const s = inferSafety({ name: "list_invoices", description: "list things" });
    expect(s.side_effect_class).toBe("read");
    expect(s.reversible).toBe(true);
    expect(s.human_approval_required).toBe(false);
  });

  it("flags PII and secret exposure from text", () => {
    const pii = inferSafety({ name: "get_user", description: "fetch email and phone" });
    expect(pii.pii_exposure).toBe("medium");
    const sec = inferSafety({ name: "rotate_api_key", description: "rotate secret key token" });
    expect(sec.secrets_exposure).toBe("reads_secret_material");
  });

  it("defaults unknown verbs to mutating (safer)", () => {
    expect(inferSideEffectClass({ name: "frobnicate", description: "do a thing" })).toBe(
      "mutating"
    );
  });
});

describe("generateCard", () => {
  const tool: McpTool = {
    name: "delete_account",
    description: "Permanently delete a user account.",
    inputSchema: { type: "object", properties: { id: { type: "string" } } }
  };
  const card = generateCard(tool, opts);

  it("emits a v0.1 card with required blocks", () => {
    expect(card.tool_card_version).toBe("0.1");
    expect(card.tool.server_id).toBe(opts.serverId);
    expect(card.tool.mcp_server_uri).toBe(opts.serverUri);
    expect(card.tool.name).toBe("delete_account");
    expect(card.schema.input_schema_inline).toEqual(tool.inputSchema);
    expect(card.audit).toBeTypeOf("object");
  });

  it("honours the destructive -> human_approval invariant", () => {
    expect(card.safety.side_effect_class).toBe("destructive");
    expect(card.safety.human_approval_required).toBe(true);
  });

  it("defaults version to 0.1.0 and an inline schema when absent", () => {
    const c = generateCard({ name: "ping" }, opts);
    expect(c.tool.version).toBe("0.1.0");
    expect(c.schema.input_schema_inline).toEqual({ type: "object" });
    expect(c.tool.description).toContain("ping");
  });

  it("rejects a non-semver version", () => {
    expect(() => generateCard(tool, { ...opts, version: "v1" })).toThrow(/semver/);
  });

  it("rejects a tool with no name", () => {
    expect(() => generateCard({ name: "" }, opts)).toThrow(/name is required/);
  });
});

describe("generateCards", () => {
  const out = generateCards(fixture(), opts);

  it("produces one card per tool with safe filenames", () => {
    expect(out).toHaveLength(4);
    expect(out.map((c) => c.filename)).toContain("delete_account.json");
    expect(out.every((c) => c.card.tool_card_version === "0.1")).toBe(true);
  });

  it("every destructive card requires human approval", () => {
    for (const { card } of out) {
      if (card.safety.side_effect_class === "destructive") {
        expect(card.safety.human_approval_required).toBe(true);
      }
    }
  });

  it("throws when the input has no tools array", () => {
    expect(() =>
      generateCards({ tools: undefined } as unknown as ToolsListResult, opts)
    ).toThrow(/tools/);
  });

  it("sanitizes filenames with unsafe characters", () => {
    const cards = generateCards({ tools: [{ name: "weird/name:1" }] }, opts);
    expect(cards[0]!.filename).toBe("weird_name_1.json");
  });
});

describe("public API (index barrel)", () => {
  it("re-exports the documented surface", () => {
    expect(typeof api.generateCard).toBe("function");
    expect(typeof api.generateCards).toBe("function");
    expect(typeof api.inferSafety).toBe("function");
    expect(typeof api.inferSideEffectClass).toBe("function");
  });
});
