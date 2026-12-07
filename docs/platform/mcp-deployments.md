---
title: "MCP Deployments"
---

# MCP Deployments

> **2.x presentation:** This deep dive retains the detailed object, API, and operational guidance. Use [Product navigation and the current Admin UI](./product-navigation.md) for the latest layout. Current sanitized screenshots replace relevant legacy captures; outdated images containing tenant data are not carried forward.

Route: `MCP Registry → Deployments` (`/admin/capabilities/deployments`). Create URL: `/admin/capabilities/deployments?create_deployment=1`.

This is the Admin UI page for **starting a container image** as an MCP tool server. Register an already-running URL on `MCP Registry` (`/admin/capabilities`) instead. Servers and hosts overview: [MCP](./mcp.md). Scenario create path: [Create catalog objects from a Scenario](./create-from-scenario.md). IDE path: [Create catalog objects from an AI IDE](./create-from-scenario-ide.md).

Screenshots below are from an **example tenant**. Names and failed rows are sample catalog objects, not platform defaults.

## Register vs deploy

| You have | Use |
| --- | --- |
| A reachable MCP URL the platform can call | **Add MCP Server** on `MCP Registry` (`/admin/capabilities`) |
| A container image the environment can pull | **Deploy MCP Server** (this page) |

**Deploy** starts (or updates) the container and, when toggles are on, **registers** the generated endpoint and **imports tools**. **Register with agent-service** on a row only publishes an already-running endpoint to agents. Do not import tools from a `failed` or still-`deploying` row.

Confirm deployment-service is healthy in `About` (`/admin/about`) before you deploy. If it is down, register an already-running endpoint instead.

## The deployments catalog

Open `MCP Registry` (`/admin/capabilities`) → **Deploy MCP Server**, or go directly to `/admin/capabilities/deployments`. The toolbar also has **MCP Servers** (back to the registry) and **Catalog** (installation templates).

Tiles: **Deployments** (all rows), **Running**, **Registered** (linked to agent-service), **Failed** (last error). Search by name, image, or phase.

The tenant **deployment method** (Docker Compose vs Kubernetes) is shown in the page hint. Change it under `YAA\F Settings` (`/admin/settings`) → **Deployment Platform**. On many tenants the method is fixed; the create panel then says so.

| Column | What it shows |
| --- | --- |
| Deployment | Name, image, MCP path, compose project or cluster identity |
| Method | `Docker Compose`, Kubernetes in-cluster, or Kubernetes GitOps |
| Runtime | Transport, port, generated endpoint |
| Status | Phase (`draft`, `deploying`, `sync_pending`, `running`, `failed`, `stopped`) plus retry (`Retrying N/M` or `Retries exhausted`) |
| Actions | Logs, status, and the row menu |

Failed rows keep the last error in the table (image pull, health probe, missing Docker network). That is expected until you **Edit** and **Deploy or update** again.

## Create: Deploy MCP Server

Select **Deploy MCP Server**. You go to `?create_deployment=1`. **Cancel** discards the draft. **Save Draft** stores the row without starting a container. **Save & Deploy** starts Compose; on Kubernetes the same button is **Save & Start Flow**. Name and image are required before Save is enabled.

### Container Identity

| Field | What to enter |
| --- | --- |
| Name | Short slug, for example `invoice-tools` |
| Image | Registry image and tag the environment can pull, for example `ghcr.io/acme/mcp-server:1.0.0` |

### Registry Authentication

Private images need a `Credentials` (`/admin/credentials`) entry of kind **container-registry**. Public images leave **Container Registry Credential** empty. This is not a chat secret and not an API key.

### Runtime Routing

| Field | What it does |
| --- | --- |
| Deployment Method | Shown only when the tenant allows more than one. Otherwise it is fixed to the Settings preference. |
| Transport | `STREAMABLE_HTTP` (usual) or `SSE` |
| Container Port | Port the process listens on inside the container (default `8080`) |
| MCP Path | Path on that port (default `/mcp`) |
| Registration endpoint | How agent-service will call the server: Docker DNS name, `localhost` (host-published port), or a reachable host |
| Host | Filled for you on Docker DNS; type a hostname when the mode needs one |

The panel previews the endpoint, for example `http://{docker-dns-name}:8080/mcp`. Use Docker DNS when agent-service is on the same Docker network. Use `localhost` only when agent-service runs on the host. A laptop `localhost` is not reachable from a cluster.

### Environment and secrets

| Section | What to put there |
| --- | --- |
| Environment | Non-secret `KEY=value` lines (`LOG_LEVEL=info`) |
| Secret Environment | Map an OpenBao credential field to a runtime env name (`GITHUB_TOKEN`) |
| Client Secret Headers | Same idea for request headers (`Authorization`) |
| Auto register | Create or update the MCP Registry server after the runtime is ready (on by default) |
| Auto import tools | Discover and import tools after register (on by default; requires Auto register) |

Do not paste passwords into Environment. Point Secret Environment / Client Secret Headers at `Credentials` (`/admin/credentials`).

Never put these in deployment env:

- Platform S2S client secrets
- Desktop worker `connection_key`
- AI Gateway bearer keys (`AI Gateway` (`/admin/ai-gateway`) is for downstream apps, not MCP pods)

### After Save & Deploy

Watch phase: `draft` → `deploying` (or `sync_pending` on GitOps) → `running`. While deploying, **Deploy or update** stays disabled and you may see `Retrying N/M`.

When `running`, open `MCP Registry` (`/admin/capabilities`) and confirm the generated endpoint, **Test**, and imported tool names. Then bind the server to the Scenario MCP slot.

**Save Draft** only. Use it to park an image and credential map. Tools do not appear until you deploy and the row is `running`.

## Status and logs

Each row has **View deployment status** and **View container logs**. Open these when the table shows `failed` or `Retrying`.

Status shows image, transport, endpoint, whether an external server is registered, compose project or cluster identity, last deploy / register times, and the persisted runtime error.

Logs stay empty until a container actually starts. A failed health probe can still produce HTTP lines (MCP GET often returns 405/406). Use the last error on Status for pull / network / missing-object failures.

## Row actions

| Action | What it does |
| --- | --- |
| Edit configuration | Same panel as create: image, env, ports, paths, secret maps |
| Deploy or update | Rebuild / restart Compose, or apply / watch Kubernetes. Disabled while an apply is in progress |
| Stop runtime | Shut down containers, or scale down the Kubernetes release |
| Open server panel here | MCP Registry server side panel on this page (only after register) |
| Open in MCP Servers | Full `MCP Registry` (`/admin/capabilities`) tools view |
| Register with agent-service | Publish the generated endpoint to agents without redeploying |
| Delete deployment | Remove the definition and records. Confirm first |

On Kubernetes, **Runtime Rollout** on an existing row pulls the configured image and restarts pods (or refreshes the GitOps overlay). Save configuration changes before rollout.

## Bind to a Scenario

Prefer creating the deployment from a Scenario MCP slot so `spec_id` and `slot_key` stay attached. After `running`:

1. Confirm tools on `MCP Registry` (`/admin/capabilities`) → **MCP Tools**.
2. Open the Scenario architecture tree and map the MCP slot (or finish the bind from **Open in IDE**).
3. Create the credential **profile** on the server. Skills store the profile name only.

Walkthrough: [Create catalog objects from a Scenario](./create-from-scenario.md) step 2.

## If this MCP calls YAA\F platform APIs

Some tools call context-store, approvals, ambient HTTP, or local-tools. Those calls are **not** the user’s login.

1. Open `API Keys` (`/admin/api-keys`).
2. Create a key with the **least** scopes the tool needs.
3. Bind the key to **this** deployment.
4. Copy the plaintext **once** and finish the bind immediately. Do not paste it into `SKILL.md`, chat, or a ticket.

## Phases

| Phase | Meaning |
| --- | --- |
| `draft` | Saved. No container yet |
| `deploying` | Compose up or in-cluster apply in progress. Deploy stays disabled |
| `sync_pending` | GitOps overlay committed; waiting for cluster sync |
| `running` | Health check passed. Safe to register / import / bind the slot |
| `failed` | Last error is on the row. Open Status and logs. Do not import tools |
| `stopped` | Runtime shut down. Deploy again to start |

Transient pull or daemon errors retry (`Retrying N/M`). Owner mistakes (bad image name, missing credential) fail without retry.

## From an AI IDE

The plugin does the same work with `/yaaif-new-mcp` after `yaaif_deployment_settings_status`. Ask it to wait until phase is `running`, then list imported **tool names**. Do not invent tools. Create prompts: [Create catalog objects from an AI IDE](./create-from-scenario-ide.md). Redeploy / refresh on an existing spec: [Maintain and improve Scenarios from an AI IDE](./maintain-from-ide.md).

## If something looks wrong

| You see | What to do |
| --- | --- |
| Save & Deploy disabled | Name and image are required |
| `failed` + no such host / Docker network | Endpoint mode or Settings network does not match how agent-service runs. Prefer Docker DNS on the compose network |
| `failed` + docker inspect: no such object | Container never started or was removed. Open logs, then **Deploy or update** |
| `failed` + image pull | Tag, registry credential, or network to the registry |
| `sync_pending` for a long time | GitOps overlay or cluster sync. After timeout the row becomes `failed` |
| Server saved, zero tools | Auto-import only runs after `running`. Discover/refresh on the server |
| Registered but agents cannot call tools | Open the server on MCP Registry, **Test**, then reload agent memory after the skill lists those exact names |

## Related pages

- [MCP](./mcp.md) — servers, hosts, credentials, API keys
- [Create catalog objects from a Scenario](./create-from-scenario.md) — Admin UI order
- [Create catalog objects from an AI IDE](./create-from-scenario-ide.md) — `/yaaif-new-mcp`
- [Maintain and improve Scenarios from an AI IDE](./maintain-from-ide.md) — redeploy and refresh tools
- `Credentials` (`/admin/credentials`) — OpenBao secrets and registry credentials
- `API Keys` (`/admin/api-keys`) — scoped keys bound to a deployment
- [Troubleshooting](./troubleshooting.md)
