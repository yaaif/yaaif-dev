---
sidebar_position: 0
title: YAA\\F developer documentation
description: Build, connect, and test with the YAAIF platform.
---

# Build with YAAIF

YAAIF brings agents, durable workflows, enterprise tools, knowledge, and human approvals into one governed platform. This portal combines the current platform guides with a browser-based API console for testing your own installation.

## Start building

- **[Open the API console](/console)** — choose a curated request, connect to your platform, and inspect the live response.
- **[Connect your platform](./portal/connect.md)** — configure the base URL, tenant, and credential safely.
- **[Platform getting started](./platform/getting-started.md)** — confirm your tenant, role, model, and first use case.
- **[Architecture](./platform/architecture.md)** — understand services, MCP, workflows, desktop workers, and systems of record.

## Protocols and integration guides

| Guide | Use it for |
| --- | --- |
| [Agents](./platform/agents.md) | Chat, ambient, and desktop agent configuration |
| [Workflows](./platform/workflows.md) | Durable graphs, triggers, signals, and approvals |
| [MCP](./platform/mcp.md) | Outbound tool servers and inbound MCP hosts |
| [Partner connections](./platform/partner-connections.md) | A2A agent cards, tasks, and hosted MCP tools |
| [Platform API keys](./reference/platform-api-keys.md) | Scoped downstream access with `ymp-` credentials |
| [IDE plugins](./platform/cursor-plugin.md) | Build and operate from Cursor, Codex, or Claude Code |

## Documentation source

The platform guides are synchronized from the current YAAIF `v2.0.7` documentation. Portal-specific pages explain how to use this developer console; they do not replace the upstream product documentation.

:::tip Test safely
Use a test tenant, synthetic data, and a short-lived least-privilege credential. The console sends requests directly from your browser and never persists your credential.
:::
