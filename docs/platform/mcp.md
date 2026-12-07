---
title: "MCP (MCP Registry and Hosts)"
---

# MCP (MCP Registry and Hosts)

> **2.x presentation:** This deep dive retains the detailed object, API, and operational guidance. Use [Product navigation and the current Admin UI](./product-navigation.md) for the latest layout. Current sanitized screenshots replace relevant legacy captures; outdated images containing tenant data are not carried forward.

Routes: `MCP Registry` (`/admin/capabilities`) (outbound servers and tools), `MCP Hosts` (`/admin/mcp-hosts`) (inbound clients), `Credentials` (`/admin/credentials`), `API Keys` (`/admin/api-keys`).

MCP **servers** are tool hosts agents and skills call. MCP **hosts** are Claude, ChatGPT, and similar clients that connect *into* YAA\F. Do not confuse the two pages.

How MCP sits between YAA\F and an ERP, versus a desktop agent: [Architecture](./architecture.md). Prefer registering a server from a [Scenario](./scenarios.md) MCP slot. Secrets stay in OpenBao; tools receive them by profile injection. Do not copy keys into `SKILL.md`. Create path from a Scenario (register or deploy, then credential mapping): [Create catalog objects from a Scenario](./create-from-scenario.md).

Deploy an image: [MCP deployments](./mcp-deployments.md). Skill bindings: [Skills](./skills.md). Day-2 refresh/redeploy from an IDE: [Maintain and improve Scenarios from an AI IDE](./maintain-from-ide.md).

## MCP Servers (`/admin/capabilities`)

Side panels: `mcp-server`, `mcp-deployment`, `tool` (`?sp=…`). Sections: installed registry (**MCP Servers** | **MCP Tools**) and optional catalog (Docker MCP store).

### Registry actions

| Action | What it does |
| --- | --- |
| Add MCP Server | Manual register (endpoint, transport, headers) |
| Deploy MCP Server | Opens `/admin/capabilities/deployments?create_deployment=1` |
| Refresh | Reload health and tool lists |
| Adopt all | Register unregistered servers and relink tools |
| Reap stale | Remove stale desktop MCP servers |
| Filter | Registration / validation status; table or cards |

Validation errors are first-class. Do not ignore a broken localhost or stale endpoint.

### Server side panel

| Tab | Actions |
| --- | --- |
| Configuration | Endpoint, transport (`STREAMABLE_HTTP`, `SSE`, `COMMAND`), enable/disable, edit/delete |
| Credential profiles | Create/edit/delete named profiles; set default; field maps for tool arg injection |
| Linked tools | Tenant tools on this server; **Cleanse** orphans |
| Desktop workers | Worker attachments for desktop MCP |
| Remote tools | **Discover/refresh** remote tools; select and **import** missing tools |

### Tool side panel

View or edit schema and transport. Enable/disable. **Test** (live and draft). Save. Delete. Open linked skills.

Save a server only after a successful connection test when you are adding a new endpoint.

### Deployments (`/admin/capabilities/deployments`)

When deployment-service is configured (compose or Kubernetes):

- Create/edit: image, registry credential, env/header secret maps.
- **Save & Deploy** / **Save & Start Flow** (Kubernetes); auto-register and auto-import tools.
- Status, logs, stop, redeploy, register.

Full field list, phases, and screenshots: [MCP deployments](./mcp-deployments.md).

## MCP Hosts (`/admin/mcp-hosts`)

Inbound clients. Plugin-gated. Tabs: **Hosts** | **Active sessions** | **Per-agent grants** | **Audit log** | **Register host**.

| Action | What it does |
| --- | --- |
| Register host | Client ID, redirect URIs, auth method: **Public · PKCE** or confidential Basic/Form |
| View hosts | Auth badge and created date |
| Revoke session | End an active session by token prefix |
| Revoke grant | Remove a `(user, host, agent)` grant |
| Audit log | Last 100 host connection events |

Public hosts use PKCE; confidential hosts are pre-registered. Sessions, grants, and audit keep inbound MCP accountable.

## Secrets and keys

| Surface | Use |
| --- | --- |
| `Credentials` (`/admin/credentials`) | OpenBao metadata, rotation, versions. MCP mappings bind a profile to a server. |
| Server **Credential profiles** tab | Field map + injection so tools never see copied keys in skill packs. |
| `API Keys` (`/admin/api-keys`) | Scoped keys for platform APIs (context-store, ambient, local-tools). Bind to a deployment when the MCP calls platform APIs. Never use S2S or desktop connection keys for that. |

## AI Gateway (`/admin/ai-gateway`)

Not an MCP surface. Issues bearer keys and model aliases so **downstream apps** call configured `AI models` (`/admin/llm-models`) without holding provider credentials. Optional allow-list of aliases; optional `X-User-ID` / `X-User-Email` for attribution.

## When to use which page

- Agent cannot call a tool: MCP Registry → server health, Test, credential profile.
- Claude or ChatGPT connecting in: MCP Hosts → sessions and grants.
- New tool host for a Scenario: create from the MCP slot, then register or [deploy](./mcp-deployments.md).
