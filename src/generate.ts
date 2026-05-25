import { inferSafety } from "./infer.js";
import type {
  GenerateOptions,
  McpTool,
  ToolCard,
  ToolsListResult
} from "./types.js";

const SEMVER = /^\d+\.\d+\.\d+(?:[-+].+)?$/;

function safeFilename(name: string): string {
  return name.replace(/[^A-Za-z0-9._-]/g, "_");
}

/** Generate a spec-conformant Tool Card (v0.1) for one MCP tool. */
export function generateCard(tool: McpTool, opts: GenerateOptions): ToolCard {
  if (!tool.name) throw new Error("tool.name is required");
  const version = opts.version ?? "0.1.0";
  if (!SEMVER.test(version)) {
    throw new Error(`version "${version}" is not semver (x.y.z)`);
  }
  const card: ToolCard = {
    tool_card_version: "0.1",
    tool: {
      server_id: opts.serverId,
      name: tool.name,
      version,
      mcp_server_uri: opts.serverUri,
      description: tool.description?.trim() || `MCP tool ${tool.name}.`
    },
    schema: tool.inputSchema
      ? { input_schema_inline: tool.inputSchema }
      : { input_schema_inline: { type: "object" } },
    safety: inferSafety(tool),
    audit: {}
  };
  if (tool.outputSchema) card.schema.output_schema_inline = tool.outputSchema;
  return card;
}

export interface GeneratedCard {
  filename: string;
  card: ToolCard;
}

/** Generate one card per tool in a `tools/list` result. */
export function generateCards(
  list: ToolsListResult,
  opts: GenerateOptions
): GeneratedCard[] {
  if (!Array.isArray(list.tools)) {
    throw new Error("input must have a `tools` array (an MCP tools/list result)");
  }
  return list.tools.map((tool) => ({
    filename: `${safeFilename(tool.name)}.json`,
    card: generateCard(tool, opts)
  }));
}
