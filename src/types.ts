// MCP Tool Card types — a typed subset of the mcp-tool-card-spec
// (https://github.com/mizcausevic-dev/mcp-tool-card-spec) tool-card.schema.json,
// plus the MCP `tools/list` input shape this generator consumes.

/** A single tool as returned by an MCP server's `tools/list`. */
export interface McpTool {
  name: string;
  description?: string;
  inputSchema?: Record<string, unknown>;
  outputSchema?: Record<string, unknown>;
}

/** Minimal `tools/list` result envelope. */
export interface ToolsListResult {
  tools: McpTool[];
}

export type SideEffectClass = "read" | "mutating" | "external" | "destructive";
export type PiiExposure = "none" | "low" | "medium" | "high";
export type SecretsExposure =
  | "none"
  | "reads_secret_material"
  | "writes_secret_material"
  | "handles_keys";

export interface ToolCardTool {
  server_id: string;
  name: string;
  version: string;
  mcp_server_uri: string;
  description: string;
}

export interface ToolCardSchema {
  input_schema_uri?: string;
  input_schema_inline?: Record<string, unknown>;
  output_schema_uri?: string;
  output_schema_inline?: Record<string, unknown>;
}

export interface ToolCardSafety {
  side_effect_class: SideEffectClass;
  external_systems?: string[];
  reversible: boolean;
  rate_limited: boolean;
  pii_exposure: PiiExposure;
  secrets_exposure: SecretsExposure;
  human_approval_required: boolean;
  refusal_modes?: string[];
}

export interface ToolCard {
  tool_card_version: "0.1";
  tool: ToolCardTool;
  schema: ToolCardSchema;
  safety: ToolCardSafety;
  audit: Record<string, unknown>;
}

export interface GenerateOptions {
  /** Reverse-DNS-ish server id, e.g. "io.github.acme/widgets". */
  serverId: string;
  /** Absolute URI of the MCP server. */
  serverUri: string;
  /** Default semver stamped on each card's tool.version. Default "0.1.0". */
  version?: string;
}
