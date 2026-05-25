import type {
  McpTool,
  PiiExposure,
  SecretsExposure,
  SideEffectClass,
  ToolCardSafety
} from "./types.js";

// Conservative keyword heuristics. The goal is a SAFE default the author
// reviews — when unsure we err toward the higher-risk classification.

const DESTRUCTIVE = /\b(delete|destroy|drop|remove|purge|wipe|truncate|revoke|terminate|uninstall|reset)\b/i;
const MUTATING = /\b(create|update|insert|set|write|edit|modify|patch|put|post|add|append|rename|move|upload|send|publish|deploy|approve|cancel|refund|charge|pay|transfer)\b/i;
const READ = /\b(get|list|read|fetch|search|query|find|view|show|describe|inspect|lookup|count|status|health|export)\b/i;
const EXTERNAL = /\b(http|https|api|webhook|email|sms|slack|notify|call|request|remote|cloud|s3|bucket|stripe|twilio|github|jira)\b/i;

const PII = /\b(email|phone|address|ssn|name|user|customer|patient|person|profile|contact|dob|birth)\b/i;
const SECRET = /\b(secret|token|key|password|credential|apikey|api[_-]?key|auth)\b/i;

const matchText = (t: McpTool): string =>
  `${t.name} ${t.description ?? ""}`.toLowerCase();

export function inferSideEffectClass(t: McpTool): SideEffectClass {
  const s = matchText(t);
  if (DESTRUCTIVE.test(s)) return "destructive";
  if (MUTATING.test(s)) return "mutating";
  if (EXTERNAL.test(s) && !READ.test(s)) return "external";
  if (READ.test(s)) return "read";
  // Unknown verb → assume it mutates (safer than assuming read-only).
  return "mutating";
}

function inferPii(t: McpTool): PiiExposure {
  return PII.test(matchText(t)) ? "medium" : "none";
}

function inferSecrets(t: McpTool): SecretsExposure {
  return SECRET.test(matchText(t)) ? "reads_secret_material" : "none";
}

export function inferSafety(t: McpTool): ToolCardSafety {
  const cls = inferSideEffectClass(t);
  const destructive = cls === "destructive";
  return {
    side_effect_class: cls,
    // Read tools are trivially reversible; anything that changes state is
    // assumed irreversible until the author confirms otherwise.
    reversible: cls === "read",
    rate_limited: false,
    pii_exposure: inferPii(t),
    secrets_exposure: inferSecrets(t),
    // Spec rule: destructive tools MUST require human approval.
    human_approval_required: destructive
  };
}
