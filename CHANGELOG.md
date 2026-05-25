# Changelog

## v0.1.0 — 2026-05-25

- Initial release: generate spec-conformant [MCP Tool Cards](https://github.com/mizcausevic-dev/mcp-tool-card-spec) (`tool_card_version` 0.1) from an MCP `tools/list` result.
- Conservative safety inference per tool: side-effect class (read / mutating / external / destructive), reversibility, PII exposure, secret exposure — with the spec's destructive→human-approval invariant enforced.
- Library API (`generateCard`, `generateCards`, `inferSafety`) + CLI (`mcp-toolcard-gen`) that writes one `<tool>.json` per tool or prints a JSON array.
- Node 20/22 CI (lint, typecheck, coverage, build, demo, `npm audit`), AGPL-3.0-or-later, Dependabot.
