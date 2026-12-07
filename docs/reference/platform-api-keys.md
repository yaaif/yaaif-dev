---
title: "API keys (`ymp-`)"
---

# API keys (`ymp-`)

Scoped opaque credentials for **downstream systems calling YAAIF platform APIs** (context-store, approval read, ambient HTTP, local-tools, skills read, files, and tenant user provisioning). Primary consumers are MCP tool servers; the same key family can serve other partner/outbound callers that need least-privilege platform access.

These are **not** inbound MCP OAuth tokens (`mcp:read` / `mcp:chat` / `mcp:skill:trigger` on agent-service `/mcp`), and they are **not** the shared Keycloak client `yaaif-platform-s2s`. They are **not** accepted on general api-server management routes. The exception is the tenant user catalog (`GET/POST /api/users`, `GET /api/users/:id`, `PUT /api/users/:id`, `GET /api/roles`) when the key has `users:read` / `users:write`.

## Why

| Channel | Who calls MCP | MCP → YAAIF today without `ymp-` |
|---|---|---|
| Chat / Teams | agent-service with user JWT as `X-Upstream-Authorization` | Most context-store MCP clients ignore upstream JWT and use S2S/static |
| Ambient `tool_call` | agent-service ToolService **without** user JWT | S2S / static only — **primary reason for `ymp-`** |
| Desktop remote MCP | A2A → worker command MCP | Same as ambient for outbound platform APIs |
| Chat→ambient trigger | In-process `trigger_ambient_workflow` | Session/agent JWT — **does not use `ymp-`** |
| Email outbound | email-mcp | Already uses `yeo-` (same product pattern) |

## Credential families

| Family | Prefix / client | Purpose |
|---|---|---|
| Platform S2S | Per-service Keycloak clients (`yaaif-*-s2s`) | Core platform services only — **never inject into MCP pods** |
| API key | `ymp-…` | Downstream → context-store / approval read / ambient HTTP / local-tools / skills read / files / user catalog |
| Email outbound | `yeo-…` | MCP / ambient → email-service send |
| AI gateway | `ygw-…` | Downstream LLM proxy |
| Desktop connection key | opaque | Desktop worker → agent-service |
| Inbound MCP OAuth | opaque DB token | External hosts → agent-service `/mcp` |
| User JWT | OIDC access token | Humans / Teams bridge; forwarded as `X-Upstream-Authorization` to MCP |

## Issue and bind

1. Admin UI → **API Keys** (`/admin/api-keys`) — create with least scopes.
2. Plaintext is shown once and auto-imported into Credentials (`kind=yaaif-api-key`, field `api_key`).
3. **Preferred binding** (mirrors email `yeo-`):
   - MCP server credential profile field_map:
     - `api_key` → `headers.X-YAAIF-Platform-Key`
   - Or deployment `secret_env`:
     - `YAAIF_MCP_PLATFORM_API_KEY` ← credential `api_key`
4. After mint, use **Bind secret_env** on the create reveal (or mobile key card) to attach the credential to an MCP deployment in one click.
5. MCP outbound clients prefer (in order): call-bound bearer / `YAAIF_MCP_PLATFORM_API_KEY` / platform S2S.

See also [mcp-credential-profiles.md](./mcp-credential-profiles.md) for named MCP server profiles (business secrets and header/env injection).

## Scopes (deny by default)

| Scope | Allows |
|---|---|
| `context_store:read` / `:write` | context-store APIs |
| `approvals:read` | approval instance read (submit/decide/cancel blocked for API keys) |
| `local_tools:list` / `:call` | partner HTTP local-tools umbrella |
| `ambient:read` / `:trigger` | partner HTTP ambient (not chat local tools) |
| `skills:read` | read/list skill local-tools (`skill_search`, bundles, catalogs, …); mutations require non-ymp auth |
| `files:read` / `:write` / `:share` | file list/search/load vs attach/generate vs `file_share_link` |
| `users:read` / `:write` | list/get tenant users and roles; create or update users on api-server. ADMIN grants and delete/invite stay blocked |

Optional allowlists: MCP server IDs, context plugins, workflow IDs, agent IDs.

Removed from the product vocabulary: `approvals:submit`, `skills:write`, `api:read`, `api:write`.

## User provisioning

Downstream IAM / HR systems can create the same tenant user the Admin UI creates:

```http
POST /api/users
Authorization: Bearer ymp-...
X-Tenant-ID: <tenant-id>
Content-Type: application/json

{"name":"Ada Lovelace","email":"ada@example.com","role":"VIEWER","active":true}
```

Create User always provisions a Keycloak email/password login, generates a one-time `temporary_password` (reset required on first login), then saves the YAAIF user. The password is returned once and is not stored in YAAIF. A Keycloak user that already exists for that email returns `409`.

`users:write` also allows `PUT /api/users/:id`. `users:read` covers `GET /api/users`, `GET /api/users/:id`, and `GET /api/roles`. API keys cannot grant `ADMIN`, delete users, or send Keycloak invites.

## Rotate / revoke

Rotate keeps the same Credentials `credential_id` (bindings stay valid) and keeps the previous hash valid for a short grace window (default 15m). Disable or delete to revoke.

## Operator checklist

- [ ] Mint with only the scopes the MCP needs
- [ ] Confirm Credentials link is present on the key row
- [ ] Bind via skill/tool field_map or deployment `secret_env` (one-click bind available after mint)
- [ ] Confirm MCP env does **not** contain `YAAIF_PLATFORM_S2S_OAUTH_CLIENT_SECRET`
- [ ] Ambient `tool_call` path works without a user JWT
- [ ] Chat→ambient local trigger still works with the user session only
