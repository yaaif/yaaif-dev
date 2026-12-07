---
sidebar_position: 2
title: REST, MCP, and A2A
---

# REST, MCP, and A2A

YAAIF exposes different interfaces for different integration jobs. The console keeps examples for each protocol in separate collections.

## REST management and runtime APIs

Use REST to inspect tenants, users, agents, skills, workflows, and runs. Most management requests need a bearer token and `X-Tenant-ID`. The Admin UI routes many `/api/*` calls through the API server BFF; agent-runtime paths use the `/agent-service` prefix.

Start with **Getting started → Platform version**, then **Identity → My tenants**. These requests help separate connectivity problems from catalog permissions.

See [Chat UI backend communication](../reference/chat-ui-backend-communication.md) and [Workflow step types](../reference/workflow-step-types.md) for the underlying route and payload guidance.

## MCP JSON-RPC

MCP clients connect to `/agent-service/mcp` or an agent-specific MCP endpoint. Send an `initialize` request first, inspect the negotiated protocol and session response headers, then use `tools/list` and `tools/call` with the same identity and session.

The console exposes the raw JSON-RPC body so you can see exactly what is sent. MCP streaming capabilities and session requirements can vary by deployment and client; the console is a request inspector, not a persistent MCP host.

See [MCP Registry and Hosts](../platform/mcp.md) for inbound authentication, grants, sessions, and feature requirements.

## A2A tasks

A2A is intended for partner agents that perform work, return artifacts, or ask for input. Authenticate the agent-card request, use an interface URL from the returned card, and include `A2A-Version: 1.0` on JSON-RPC calls.

`SendMessage` returns task and context identifiers. Use those values for `GetTask`, follow-up input, or cancellation. Do not reuse a message ID with a different logical message.

See [Partner connections](../platform/partner-connections.md) for publication, task state, idempotency, approvals, and cancellation semantics.
