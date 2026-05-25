# Security Policy

`mcp-tool-card-generator` is an offline code generator. It reads a JSON
`tools/list` file you provide and writes Tool Card JSON files. It performs no
network calls and does not execute the described tools or MCP server.

The inferred safety profile in each generated card is a **conservative starting
point produced by keyword heuristics** — it is not authoritative. Review every
card before publishing it as a disclosure.

## Supported versions

Only the latest tagged release is supported.

## Reporting a vulnerability

Please use GitHub Security Advisories for private disclosure:

- [Open a security advisory](https://github.com/mizcausevic-dev/mcp-tool-card-generator/security/advisories/new)

Do not file public issues for security reports.
