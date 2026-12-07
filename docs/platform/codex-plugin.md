---
title: "Codex Plugin"
---

# Codex Plugin

> **2.x presentation:** This deep dive retains the detailed object, API, and operational guidance. Use [Product navigation and the current Admin UI](./product-navigation.md) for the latest layout. Current sanitized screenshots replace relevant legacy captures; outdated images containing tenant data are not carried forward.

Use the **YAAIF** (`yaaif-platform`) plugin in Codex to authenticate to YAA\F, plan a use case, create skills and MCP tools, maintain Scenarios, and build ambient workflows. The plugin bundles Codex-native skills and starts a local stdio MCP bridge; it does not add an app UI.

The same MCP tool contract ships for three IDEs. Each plugin keeps its own login state:

| IDE | Product guide | State directory | OIDC client |
| --- | --- | --- | --- |
| Cursor | [Cursor Plugin](./cursor-plugin.md) | `~/.yaaif/cursor` | `yaaif-cursor` |
| Codex | this page | `~/.yaaif/codex` | `yaaif-codex` |
| Claude Code | [Claude Code Plugin](./claude-plugin.md) | `~/.yaaif/claude` | `yaaif-claude` |

**Marketplace name:** `yaaif`  
**Plugin ID:** `yaaif-platform`  
**Plugin source:** https://github.com/yaaif/codex-plugin  
**Plugin contract:** `1.4.0` · **MCP package:** `@yaaif/platform-mcp@1.3.5`

You do **not** need the `yaaif-platform` monorepo. Platform developers pin the public repo as `integrations/codex-plugin`; see `integrations/README.md`.

Short names match Cursor/Claude (`yaaif-login`, `yaaif-plan`, `yaaif-sync-scenario`). Codex invokes them as skills (`$yaaif-login`), not `/yaaif-platform:` slashes. Copy-paste install commands also live on Admin UI `Integrations` (`/admin/integrations`).

## Contents

- [Install](#install)
- [Getting started](#getting-started)
- [Configure environment](#configure-environment)
- [Skills and commands](#skills-and-commands)
- [Using the plugin (examples)](#using-the-plugin-examples)
- [Open in Codex from Admin UI](#open-in-codex-from-admin-ui)
- [Update](#update)
- [Troubleshooting](#troubleshooting)

---

## Install

**Prerequisites:** Node.js 20 or later (available to the Codex process), Git, Codex. Your YAA\F user needs the platform **`DEVELOPER`** role. Native `.pkg` / `.msi` / `.deb` packages are no longer published.

Run the sample for your operating system from your **home directory**. The shared npm installer writes the Codex profile and can open browser login. It does **not** add the plugin to Codex.

macOS:

```bash
cd ~
npx -y @yaaif/platform-mcp@1.3.5 --install --client codex
```

Linux:

```bash
cd ~
npx -y @yaaif/platform-mcp@1.3.5 --install --client codex
```

Windows (PowerShell):

```powershell
Set-Location $env:USERPROFILE
npx -y @yaaif/platform-mcp@1.3.5 --install --client codex
```

Non-interactive:

```bash
npx -y @yaaif/platform-mcp@1.3.5 --install --client codex --yaaif-url https://your.yaaif.host
npx -y @yaaif/platform-mcp@1.3.5 --install --client codex --profile hosted --no-login
```

The installed MCP command is pinned to:

```text
npx -y @yaaif/platform-mcp@1.3.5 --client codex
```

`--offline` pins absolute `node` + `cli.js`. `--cli-path` is required if the running CLI lives under an `npx` cache.

The bridge inherits `YAAIF_*` from the Codex process. Do not place S2S keys, Keycloak client secrets, or platform administrator credentials in that environment. Confirm `npm view @yaaif/platform-mcp version` reports `1.3.5` (or newer).

### Register in Codex (required)

1. Clone the public repository:

   ```bash
   git clone https://github.com/yaaif/codex-plugin.git
   ```

2. In Codex, add the clone as a **local marketplace** named **`yaaif`**.
3. Install **YAAIF** (`yaaif-platform`). The marketplace policy is `AVAILABLE` / `ON_INSTALL`.
4. Start a **new** Codex task so Codex rediscovers skills and starts the MCP bridge.
5. Ask Codex to run `$yaaif-login` then `$yaaif-doctor`.

### Air-gap

On a machine with npm: `npm pack @yaaif/platform-mcp@1.3.5`. Copy the `.tgz` plus the plugin clone.

```bash
npm install -g ./yaaif-platform-mcp-1.3.5.tgz
yaaif-platform-mcp --install --client codex --plugin-src ./codex-plugin --offline
```

Ask your operator to enable the public Keycloak client `yaaif-codex` if login fails with an unknown-client error (`scripts/keycloak/ensure-yaaif-codex-client.sh`).

### Public directory release

After local marketplace validation, use the published YAAIF listing in the OpenAI plugin directory. Do not install an untested directory revision over a working local marketplace.

### Business sample

**Acme Finance** runs the npm installer from home, clones `codex-plugin`, adds it as the `yaaif` marketplace, installs **YAAIF**, and starts a new task. After one PKCE login, every skill and workflow they create lands in Acme’s tenant.

---

## Getting started

1. Install **YAAIF** with the [npm installer](#install), then register it from the `yaaif` marketplace.
2. Start a new Codex task. Ask it to use `yaaif-auth` with the desired profile (`hosted`, `local`, `local-hybrid`, or a saved custom id).
3. Codex calls `yaaif_ensure_session` and opens browser PKCE login when required. Select a tenant if more than one is available.
4. Run `yaaif_doctor`. Continue only when it reports `ready: true`.
5. Describe the business outcome, then either:
   - **Full use case:** `yaaif-plan-usecase` → review the plan → approve → execute
   - **Single artifact:** `yaaif-create-skill`, `yaaif-create-ambient`, or `yaaif-create-mcp`
   - **Existing Scenario:** `yaaif-scenario` (or Admin UI **Open in Codex**)

For a headless or remote session, use `yaaif_login_device` and complete the device authorization prompt.

### Business samples

| Business ask | What to run | What you get |
| --- | --- | --- |
| “AP analysts need chat answers on vendor payment status.” | `yaaif-plan-usecase` (chat-only) or `yaaif-create-skill` | Chat skill mapped to the AP agent |
| “Paste an invoice number, kick off clearance, pause for finance.” | `yaaif-plan-usecase` (chat → ambient) | Scenario + orchestration skill + ambient graph + approval strategy |
| “Warehouse posts goods issue from a Windows worker.” | `yaaif-plan-usecase` (desktop) | Desktop skill + worker mapping |

---

## Configure environment

Codex keeps all bridge state in `~/.yaaif/codex`. It never reads or overwrites Cursor’s `~/.yaaif/cursor` or Claude’s `~/.yaaif/claude`.

| Profile | OIDC and API location | When to use it |
| --- | --- | --- |
| `hosted` | Hosted platform endpoints | SaaS / `platform.yaaif.ai` (default `--install` prompt) |
| custom URL | Customer host via `--yaaif-url` | Private region / partner stack |
| `local` | Local OIDC and local APIs | Fully local stack |
| `local-hybrid` | Hosted/tunnel OIDC and local APIs | Local APIs with a stable issuer |

```bash
export YAAIF_PLATFORM_PROFILE=hosted
export YAAIF_OIDC_AUTHORITY=https://platform.yaaif.ai/auth/realms/yaaif
export YAAIF_API_BASE_URL=https://platform.yaaif.ai
export YAAIF_AGENT_BASE_URL=https://platform.yaaif.ai/agent-service
export YAAIF_DEFAULT_TENANT_ID=<tenant-uuid>
export YAAIF_OIDC_CLIENT_ID=yaaif-codex
```

Set only the values your deployment needs. For a corporate CA or mTLS:

```bash
export YAAIF_EXTRA_CA_FILE=/absolute/path/to/corp-ca.pem
export YAAIF_CLIENT_CERT_FILE=/absolute/path/to/client.crt
export YAAIF_CLIENT_KEY_FILE=/absolute/path/to/client.key
```

Or save a named profile with `yaaif_platform_save` and activate it with `yaaif_platform_use`.

### Business sample

**Contoso Manufacturing** saves profile `contoso-prod` (their region URL + `yaaif-codex`), logs in with Contoso SSO, and selects tenant `contoso-emea`. The same engineer later switches to `hosted` with `yaaif_platform_use` — no plugin reinstall.

---

## Skills and commands

Ask Codex to use the skill by name. Do not invent REST paths.

| Skill | Purpose | When to use |
| --- | --- | --- |
| `yaaif-auth` | Profile + login + tenant | Start of every task |
| `yaaif-doctor` | Connectivity / TLS / auth / catalog | Login issues, missing tools |
| `yaaif-plan-usecase` | Propose → approve → create Scenario + objects | Multi-step use cases |
| `yaaif-scenario` | Create or maintain a Scenario | Admin UI **Open in Codex** with `spec_id` |
| `yaaif-sync-scenario` | Preview then apply spec → objects, or adopt live drift | After spec or catalog edits |
| `yaaif-create-skill` | Author + load one skill | Single chat or desktop skill |
| `yaaif-create-ambient` | Ambient workflow graphs | Async work and HITL |
| `yaaif-create-mcp` | Scaffold / deploy / link MCP | New system APIs |
| `yaaif-platform-tools` | Discover built-in local tools | Before writing skill `tools:` lists |
| `yaaif-ops-support` | Read-only incident triage | “Why did this run fail?” |

Useful tools: `yaaif_catalog_overview`, `yaaif_skill_tools_check` (server wildcards such as `sap-odata:*`), `yaaif_skill_map_agents_merge`, `yaaif_list_ambient_workflows`, `yaaif_trigger_ambient_workflow`, `yaaif_plan_verify`, `yaaif_desktop_skill_mapping_set`, `yaaif_roles_list` / `yaaif_user_list` / `yaaif_user_get` / `yaaif_user_role_set` (ADMIN grant needs `confirm_admin_grant=true`), `yaaif_agent_spec_delete`.

Frontmatter `tools` / `allowed-tools` must be real registered MCP names. Chat→ambient skills must include `list_ambient_workflows` and `trigger_ambient_workflow`. Prefer `yaaif_skill_map_agents_merge` over replace.

---

## Using the plugin (examples)

These prompts assume a new Codex task after `yaaif-auth` and `yaaif_doctor` (`ready: true`).

### Example 1 — Chat skill

```text
Use yaaif-create-skill. Create a chat skill that answers
“Is vendor V123 blocked?” using only registered vendor-status MCP tools.
Map it to the Procurement agent. Do not invent tool names.
```

Expected path: list tools → draft → `yaaif_skill_tools_check` → enable → merge-map → refresh. Confirm on `Skills` (`/admin/skills`).

### Example 2 — Chat → ambient plan

```text
Use yaaif-plan-usecase. Controllers paste an invoice number in chat.
Chat validates via MCP, then triggers an ambient clearance workflow that
pauses for a finance approver before posting. Persist a Scenario first
and bind every object with spec_id + slot_key. Show me the plan and wait
for approval before creating anything.
```

Expected path: written plan → your approval → Scenario → MCP if needed → agents → approval strategy → ambient graph → orchestration skill. Catalogs: [Scenarios](./scenarios.md), [Workflows](./workflows.md).

### Example 3 — Link MCP

```text
Use yaaif-create-mcp. Link the invoice MCP at http://localhost:8091/mcp
(STREAMABLE_HTTP). Test the connection, import tools, and bind the
default credential profile. Do not copy keys into SKILL.md.
```

Confirm on `MCP Registry` (`/admin/capabilities`). See [MCP](./mcp.md).

### Example 4 — Read-only ops

```text
Use yaaif-ops-support. Ambient run id: <run-id>.
Why is clearance paused? Do not approve, retry, or stop anything.
```

A human decides in `Approvals` (`/admin/approvals`). Full how-to: [Manage operations from an AI IDE](./operate-from-ide.md).

### Example 5 — Device login (headless)

```text
Use yaaif_login_device on profile hosted, then yaaif_whoami.
```

Complete the device code in a browser, then continue the task.

---

## Open in Codex from Admin UI

After the plugin is installed, Admin UI **Open in IDE → Open in Codex** launches `codex://threads/new?prompt=…`.

| Admin surface | Skill named in the prompt | Typical ids |
| --- | --- | --- |
| `Scenarios` (`/admin/scenarios`) | `yaaif-scenario` | `spec_id`, slug, readiness blockers |
| `Skills` (`/admin/skills`) | `yaaif-create-skill` | `skill_id`, goal |
| `Workflows` (`/admin/workflows`) | `yaaif-create-ambient` | `workflow_id`, ambient `agent_id` |
| `Agents` (`/admin/agents`) | agent MCP tools | `agent_id`, type |

**Worked example — continue a Scenario**

1. Open the spec on `Scenarios` (`/admin/scenarios`).
2. Choose **Open in IDE → Open in Codex**.
3. Stay in Codex. Do not reopen Admin UI URLs for the same object.
4. The new thread already names `yaaif-scenario` and the `spec_id`. Ask:

```text
Fill the unmapped chat-agent slot from this spec_id and slot_key.
Then draft the orchestration skill and map it. Do not create a second Scenario.
```

5. On the Scenario, use **Apply to catalog** to push Scenario names/graphs onto bound objects. Use **Adopt live catalog** only when you want live object edits to overwrite the Scenario.

Full IDE create path (plan → MCP → credentials → agents → workflows → skills): [Create catalog objects from an AI IDE](./create-from-scenario-ide.md). Day-2 updates: [Maintain and improve Scenarios from an AI IDE](./maintain-from-ide.md).

---

## Update

Pull the marketplace clone, refresh the profile, then start a new Codex task. `--no-login` keeps the saved host. Profiles under `~/.yaaif/codex/` stay in place.

```bash
cd ~/codex-plugin
git pull
npx -y @yaaif/platform-mcp@1.3.5 --install --client codex --no-login
```

Refresh the `yaaif` marketplace, reinstall **YAAIF** (`yaaif-platform`), start a new task, then run `$yaaif-doctor`.

On a yaaif-platform checkout, add `integrations/codex-plugin` as the local marketplace named `yaaif`, install **YAAIF**, and start a new task. Cursor’s dev-checkout installer is in [Cursor Plugin → Update](./cursor-plugin.md#update). Restart **agent-service** when the plugin calls platform routes the running process does not have yet.

For platform developers, update the pinned submodule rather than copying files into `integrations/codex-plugin`. The same steps are on Admin UI `Integrations` (`/admin/integrations`) (**Update an existing install**).

---

## Troubleshooting

| Symptom | Check |
| --- | --- |
| MCP does not start | Node.js 20+, network access to npm, pinned `@yaaif/platform-mcp@1.3.5` (`npm view @yaaif/platform-mcp version`). Run `--install` from `$HOME`. Start a new task after updating. |
| Browser login fails | `yaaif_configure_check`; OIDC issuer must match Keycloak `KC_HOSTNAME`. Callbacks are loopback only. |
| Device login fails | Keycloak client `yaaif-codex` exists and device authorization is enabled (`scripts/keycloak/ensure-yaaif-codex-client.sh`). |
| Local TLS failure | `yaaif_doctor`; install the CA or set `YAAIF_EXTRA_CA_FILE`. Keep OIDC on the issuer hostname for `local-hybrid`. |
| Wrong tenant or profile | `yaaif_platform_list` → `yaaif_platform_use` → `yaaif_ensure_session` → `yaaif_set_tenant`. |
| Permission denied | User has the platform `DEVELOPER` role. Do not substitute a service credential. |
| Skills are missing | Plugin installed from marketplace `yaaif`, refresh, then a **new** task. |

Platform-side Keycloak: Keycloak authentication.
