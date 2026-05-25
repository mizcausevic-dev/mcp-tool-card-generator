#!/usr/bin/env node
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

import { generateCards } from "./generate.js";
import type { ToolsListResult } from "./types.js";

interface Args {
  source?: string;
  serverId?: string;
  serverUri?: string;
  out?: string;
  version?: string;
  help: boolean;
}

function parseArgs(argv: string[]): Args {
  const args: Args = { help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "-h" || a === "--help") args.help = true;
    else if (a === "--server-id") args.serverId = argv[++i];
    else if (a === "--server-uri") args.serverUri = argv[++i];
    else if (a === "--out") args.out = argv[++i];
    else if (a === "--version") args.version = argv[++i];
    else if (!a.startsWith("-")) args.source = a;
    else throw new Error(`Unknown option: ${a}`);
  }
  return args;
}

const HELP = `mcp-tool-card-generator — bootstrap spec-conformant MCP Tool Cards from a tools/list

Usage:
  mcp-toolcard-gen <tools.json> --server-id <id> --server-uri <uri> [options]

Input: a JSON file with an MCP "tools/list" result ({ "tools": [...] }).

Required:
  --server-id <id>     Reverse-DNS-ish server id, e.g. io.github.acme/widgets
  --server-uri <uri>   Absolute URI of the MCP server

Options:
  --out <dir>          Write one <tool>.json per tool into <dir>. Otherwise
                       prints a JSON array of cards to stdout.
  --version <x.y.z>    Semver stamped on each card (default 0.1.0).
  -h, --help           Show this help.

Cards are emitted at tool_card_version 0.1 with a CONSERVATIVE inferred safety
profile (side-effect class, reversibility, PII/secret exposure) for you to review.
Exit codes: 0 ok, 2 usage/IO error.`;

export function run(argv: string[]): number {
  let args: Args;
  try {
    args = parseArgs(argv);
  } catch (e) {
    process.stderr.write(`${(e as Error).message}\n`);
    return 2;
  }
  if (args.help || !args.source) {
    process.stdout.write(`${HELP}\n`);
    return args.help ? 0 : 2;
  }
  if (!args.serverId || !args.serverUri) {
    process.stderr.write("error: --server-id and --server-uri are required\n");
    return 2;
  }
  let list: ToolsListResult;
  try {
    list = JSON.parse(readFileSync(args.source, "utf8")) as ToolsListResult;
  } catch (e) {
    process.stderr.write(`error: ${(e as Error).message}\n`);
    return 2;
  }
  let cards;
  try {
    cards = generateCards(list, {
      serverId: args.serverId,
      serverUri: args.serverUri,
      version: args.version
    });
  } catch (e) {
    process.stderr.write(`error: ${(e as Error).message}\n`);
    return 2;
  }
  if (args.out) {
    try {
      mkdirSync(args.out, { recursive: true });
      for (const { filename, card } of cards) {
        writeFileSync(
          join(args.out, filename),
          `${JSON.stringify(card, null, 2)}\n`,
          "utf8"
        );
      }
    } catch (e) {
      process.stderr.write(`error writing cards: ${(e as Error).message}\n`);
      return 2;
    }
    process.stdout.write(
      `wrote ${cards.length} tool card(s) to ${args.out}\n`
    );
  } else {
    process.stdout.write(
      `${JSON.stringify(cards.map((c) => c.card), null, 2)}\n`
    );
  }
  return 0;
}

const invokedDirectly =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (invokedDirectly) {
  process.exit(run(process.argv.slice(2)));
}
