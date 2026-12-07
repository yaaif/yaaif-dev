---
title: "Claude Code Plugin"
---

# Claude Code Plugin

> **2.x presentation:** This deep dive retains the detailed object, API, and operational guidance. Use [Product navigation and the current Admin UI](./product-navigation.md) for the latest layout. Current sanitized screenshots replace relevant legacy captures; outdated images containing tenant data are not carried forward.

Use the **YAAIF** (`yaaif-platform`) plugin in Claude Code to authenticate to YAA\F, plan a use case, create skills and MCP tools, maintain Scenarios, and build ambient workflows. The plugin bundles Claude-Code-native skills and starts a local stdio MCP bridge.

The same MCP tool contract ships for three IDEs. Each plugin keeps its own login state:

| IDE | Product guide | State directory | OIDC client |
| --- | --- | --- | --- |
| Cursor | [Cursor Plugin](./cursor-plugin.md) | `~/.yaaif/cursor` | `yaaif-cursor` |
| Codex | [Codex Plugin](./codex-plugin.md) | `~/.yaaif/codex` | `yaaif-codex` |
| Claude Code | this page | `~/.yaaif/claude` | `yaaif-claude` |

**Marketplace name:** `yaaif`  
**Plugin ID:** `yaaif-platform`  
**Plugin source:** https://github.com/yaaif/claude-plugin  
**Plugin contract:** `1.4.0` · **MCP package:** `@yaaif/platform-mcp@1.3.5`

You do **not** need the `yaaif-platform` monorepo. Platform developers pin the public repo as `integrations/claude-plugin`; see `integrations/README.md`.

Skills are invoked as `/yaaif-platform:<skill-name>` (for example `/yaaif-platform:yaaif-doctor`). Short command aliases match the Cursor plugin names (`/yaaif-platform:yaaif-login`, `/yaaif-platform:yaaif-plan`, `/yaaif-platform:yaaif-sync-scenario`). Copy-paste install commands also live on Admin UI `Integrations` (`/admin/integrations`).

## Contents

- [Install](#install)
- [Getting started](#getting-started)
- [Configure environment](#configure-environment)
- [Skills and commands](#skills-and-commands)
- [Using the plugin (examples)](#using-the-plugin-examples)
- [Open in Claude Code from Admin UI](#open-in-claude-code-from-admin-ui)
- [Update](#update)
- [Troubleshooting](#troubleshooting)

---

## Install

**Prerequisites:** Node.js 20 or later, Git, Claude Code (Desktop app and/or CLI). Your YAA\F user needs the platform **`DEVELOPER`** role. Native `.pkg` / `.msi` / `.deb` packages are no longer published.

Run the sample for your operating system from your **home directory**. The shared npm installer writes the Claude profile and can open browser login. It does **not** add the plugin to Claude Code.

macOS:

```bash
cd ~
npx -y @yaaif/platform-mcp@1.3.5 --install --client claude
```

Linux:

```bash
cd ~
npx -y @yaaif/platform-mcp@1.3.5 --install --client claude
```

Windows (PowerShell):

```powershell
Set-Location $env:USERPROFILE
npx -y @yaaif/platform-mcp@1.3.5 --install --client claude
```

Non-interactive:

```bash
npx -y @yaaif/platform-mcp@1.3.5 --install --client claude --yaaif-url https://your.yaaif.host
npx -y @yaaif/platform-mcp@1.3.5 --install --client claude --profile hosted --no-login
```

The MCP process starts as:

```text
npx -y @yaaif/platform-mcp@1.3.5 --client claude
```

`--offline` pins absolute `node` + `cli.js` (useful when the IDE PATH has no `npx`). `--cli-path` is required if the running CLI lives under an `npx` cache.

The process inherits `YAAIF_*` from plugin **userConfig** (prompted when you enable the plugin) and from your environment. Confirm `npm view @yaaif/platform-mcp version` reports `1.3.5` (or newer).

### Register in Claude Code (required)

```bash
claude plugin marketplace add yaaif/claude-plugin
claude plugin install yaaif-platform@yaaif
```

Or **Customize → Plugins → Add** → GitHub `yaaif/claude-plugin` → install **`yaaif-platform`**. Do not search for `yaaif/yaaif-platform`.

Start a **new** Claude Code session after install so the MCP bridge starts. Then `/yaaif-platform:yaaif-login` and `/yaaif-platform:yaaif-doctor`.

### Local development (no marketplace)

```bash
git clone https://github.com/yaaif/claude-plugin.git
claude --plugin-dir /path/to/claude-plugin
```

You can also add the clone as a local marketplace:

```bash
claude plugin marketplace add /path/to/claude-plugin
claude plugin install yaaif-platform@yaaif
```

### Air-gap

On a machine with npm: `npm pack @yaaif/platform-mcp@1.3.5`. Copy the `.tgz` plus the plugin clone.

```bash
npm install -g ./yaaif-platform-mcp-1.3.5.tgz
yaaif-platform-mcp --install --client claude --plugin-src ./claude-plugin --offline
```

Ask your operator to enable the public Keycloak client `yaaif-claude` if login fails with an unknown-client error (`scripts/keycloak/ensure-yaaif-claude-client.sh`).

### Public directory release

After local validation (`claude plugin validate .` in the plugin repo), use the published listing in the Claude Code plugin directory. Do not install an untested directory revision over a working local checkout.

### Business sample

**Acme Finance** runs `npx @yaaif/platform-mcp@1.3.5 --install --client claude`, adds marketplace `yaaif/claude-plugin`, installs `yaaif-platform@yaaif`, and starts a new session. After one PKCE login, catalog writes go to Acme’s tenant.

---

## Getting started

1. Install `yaaif-platform` with the [npm installer](#install), then register it in Claude Code (marketplace or `--plugin-dir`).
2. In a new session, run `/yaaif-platform:yaaif-auth` (or ask Claude to call `yaaif_ensure_session` with `login_if_needed: true`).
3. Complete browser PKCE login. Select a tenant if prompted.
4. Run `/yaaif-platform:yaaif-doctor`. Continue only when it reports `ready: true`.
5. Describe the business outcome, then either:
   - **Full use case:** `/yaaif-platform:yaaif-plan-usecase` → review → approve → execute
   - **Single artifact:** `/yaaif-platform:yaaif-create-skill`, `/yaaif-platform:yaaif-create-ambient`, or `/yaaif-platform:yaaif-create-mcp`
   - **Existing Scenario:** `/yaaif-platform:yaaif-scenario` (or Admin UI **Open in Claude Code**)

Where a browser callback is not available, use `yaaif_login_device`.

### Business samples

| Business ask | What to run | What you get |
| --- | --- | --- |
| “AP analysts need chat answers on vendor payment status.” | `/yaaif-platform:yaaif-plan-usecase` (chat-only) or `/yaaif-platform:yaaif-create-skill` | Chat skill mapped to the AP agent |
| “Paste an invoice number, kick off clearance, pause for finance.” | `/yaaif-platform:yaaif-plan-usecase` (chat → ambient) | Scenario + orchestration skill + ambient graph + approval strategy |
| “Warehouse posts goods issue from a Windows worker.” | `/yaaif-platform:yaaif-plan-usecase` (desktop) | Desktop skill + worker mapping |

---

## Configure environment

Claude Code uses `~/.yaaif/claude` exclusively. It never reads or overwrites Cursor or Codex state.

| Profile | Intended use |
| --- | --- |
| `hosted` | Hosted YAA\F (`https://platform.yaaif.ai`) — default prompt from `--install` |
| custom URL | Customer host via `--yaaif-url` (OIDC `{url}/auth/realms/yaaif`) |
| `local` | OIDC and APIs on the local stack |
| `local-hybrid` | Hosted/tunnel OIDC with local APIs |

```bash
export YAAIF_PLATFORM_PROFILE=hosted
export YAAIF_OIDC_AUTHORITY=https://platform.yaaif.ai/auth/realms/yaaif
export YAAIF_API_BASE_URL=https://platform.yaaif.ai
export YAAIF_AGENT_BASE_URL=https://platform.yaaif.ai/agent-service
export YAAIF_DEFAULT_TENANT_ID=<tenant-uuid>
export YAAIF_OIDC_CLIENT_ID=yaaif-claude
```

Corporate TLS / mTLS:

```bash
export YAAIF_EXTRA_CA_FILE=/absolute/path/to/corp-ca.pem
export YAAIF_CLIENT_CERT_FILE=/absolute/path/to/client.crt
export YAAIF_CLIENT_KEY_FILE=/absolute/path/to/client.key
```

Or save a named profile with `yaaif_platform_save` and activate it with `yaaif_platform_use`.

### Business sample

A partner saves `contoso-prod` (Contoso region + `yaaif-claude`), logs in with Contoso SSO, and selects `contoso-emea`. Switching to `hosted` later is `yaaif_platform_use` — no reinstall.

---

## Skills and commands

| Skill | Slash command | Purpose |
| --- | --- | --- |
| `yaaif-auth` | `/yaaif-platform:yaaif-auth` | Profile + login + tenant |
| `yaaif-doctor` | `/yaaif-platform:yaaif-doctor` | Connectivity / TLS / auth / catalog |
| `yaaif-plan-usecase` | `/yaaif-platform:yaaif-plan-usecase` | Propose → approve → create Scenario + objects |
| `yaaif-scenario` | `/yaaif-platform:yaaif-scenario` | Create or maintain a Scenario; Admin UI handoff |
| `yaaif-sync-scenario` | `/yaaif-platform:yaaif-sync-scenario` | Preview then apply spec → objects, or adopt live drift |
| `yaaif-create-skill` | `/yaaif-platform:yaaif-create-skill` | Author + load one skill |
| `yaaif-create-ambient` | `/yaaif-platform:yaaif-create-ambient` | Ambient graphs; Admin UI handoff |
| `yaaif-create-mcp` | `/yaaif-platform:yaaif-create-mcp` | Scaffold / deploy / link MCP |
| `yaaif-platform-tools` | `/yaaif-platform:yaaif-platform-tools` | Discover built-in local tools |
| `yaaif-ops-support` | `/yaaif-platform:yaaif-ops-support` | Read-only incident triage |

Useful tools: `yaaif_catalog_overview`, `yaaif_skill_tools_check` (server wildcards such as `sap-odata:*`), `yaaif_skill_map_agents_merge`, `yaaif_list_ambient_workflows`, `yaaif_trigger_ambient_workflow`, `yaaif_plan_verify`, `yaaif_desktop_skill_mapping_set`, `yaaif_roles_list` / `yaaif_user_list` / `yaaif_user_get` / `yaaif_user_role_set` (ADMIN grant needs `confirm_admin_grant=true`), `yaaif_agent_spec_delete`.

Frontmatter `tools` must be real registered MCP names. Chat→ambient skills must include `list_ambient_workflows` and `trigger_ambient_workflow`. Prefer `yaaif_skill_map_agents_merge` over replace. Never put secrets in `SKILL.md`.

---

## Using the plugin (examples)

These prompts assume `/yaaif-platform:yaaif-auth` and `/yaaif-platform:yaaif-doctor` already succeeded.

### Example 1 — Chat skill

```text
/yaaif-platform:yaaif-create-skill
Create a chat skill that answers “Is vendor V123 blocked?” using only
registered vendor-status MCP tools. Map it to the Procurement agent.
Do not invent tool names.
```

Expected path: list tools → draft → `yaaif_skill_tools_check` → enable → merge-map → refresh. Confirm on `Skills` (`/admin/skills`).

### Example 2 — Chat → ambient plan

```text
/yaaif-platform:yaaif-plan-usecase
Controllers paste an invoice number in chat. Chat validates via MCP,
then triggers an ambient clearance workflow that pauses for a finance
approver before posting. Persist a Scenario first and bind every object
with spec_id + slot_key. Show the plan and wait for my approval.
```

Expected path: written plan → your approval → Scenario → MCP if needed → agents → approval strategy → ambient graph → orchestration skill. Catalogs: [Scenarios](./scenarios.md), [Workflows](./workflows.md).

### Example 3 — Link MCP

```text
/yaaif-platform:yaaif-create-mcp
Link the invoice MCP at http://localhost:8091/mcp (STREAMABLE_HTTP).
Test the connection, import tools, and bind the default credential
profile. Do not copy keys into SKILL.md.
```

Confirm on `MCP Registry` (`/admin/capabilities`). See [MCP](./mcp.md).

### Example 4 — Read-only ops

```text
/yaaif-platform:yaaif-ops-support
Ambient run id: <run-id>
Why is clearance paused? Do not approve, retry, or stop anything.
```

A human decides in `Approvals` (`/admin/approvals`). Full how-to: [Manage operations from an AI IDE](./operate-from-ide.md).

### Example 5 — Load the plugin from a project folder

```bash
cd ~/work/acme-yaaif-pack
claude --plugin-dir ~/src/claude-plugin
```

Then `/yaaif-platform:yaaif-auth`. Packs in the workspace load through bridge tools — you still do not need the platform monorepo.

---

## Open in Claude Code from Admin UI

After the plugin is installed, Admin UI **Open in IDE → Open in Claude Code** launches the Claude Desktop deep link `claude://code/new?q=…`. Admin UI omits `folder` because it cannot know each developer’s clone path. Terminal-only setups can use `claude-cli://open?q=…`.

| Admin surface | Slash command in the prompt | Typical ids |
| --- | --- | --- |
| `Scenarios` (`/admin/scenarios`) | `/yaaif-platform:yaaif-scenario` | `spec_id`, slug, readiness blockers |
| `Skills` (`/admin/skills`) | `/yaaif-platform:yaaif-create-skill` | `skill_id`, goal |
| `Workflows` (`/admin/workflows`) | `/yaaif-platform:yaaif-create-ambient` | `workflow_id`, ambient `agent_id` |
| `Agents` (`/admin/agents`) | agent MCP tools | `agent_id`, type |

**Worked example — continue a Scenario**

1. Open the spec on `Scenarios` (`/admin/scenarios`).
2. Choose **Open in IDE → Open in Claude Code** (Claude Desktop must handle `claude://`).
3. Stay in Claude Code. Do not reopen Admin UI URLs for the same object.
4. The session already names `/yaaif-platform:yaaif-scenario` and the `spec_id`. Ask:

```text
Fill the unmapped chat-agent slot from this spec_id and slot_key.
Then draft the orchestration skill and map it. Do not create a second Scenario.
```

5. On the Scenario, use **Apply to catalog** to push Scenario names/graphs onto bound objects. Use **Adopt live catalog** only when you want live object edits to overwrite the Scenario.

Full IDE create path (plan → MCP → credentials → agents → workflows → skills): [Create catalog objects from an AI IDE](./create-from-scenario-ide.md). Day-2 updates: [Maintain and improve Scenarios from an AI IDE](./maintain-from-ide.md).

If you want later handoffs to open inside a specific repo, run `claude` once from that project directory. Admin UI still cannot pass `folder`.

---

## Update

Refresh the profile, then start a new Claude Code session so skills and the MCP bridge load again. `--no-login` keeps the saved host. Profiles under `~/.yaaif/claude/` stay in place.

```bash
npx -y @yaaif/platform-mcp@1.3.5 --install --client claude --no-login
```

Quit Claude Code, open a new session, then run `/yaaif-platform:yaaif-doctor`.

On a yaaif-platform checkout, load the submodule working tree and start a new session:

```bash
claude --plugin-dir integrations/claude-plugin
```

Cursor’s dev-checkout installer (local `platform-mcp` build, `--plugin-src`, reload) is in [Cursor Plugin → Update](./cursor-plugin.md#update). Restart **agent-service** when the plugin calls platform routes the running process does not have yet.

For platform developers, bump the pinned submodule in the monorepo rather than copying files into `integrations/claude-plugin`. The same steps are on Admin UI `Integrations` (`/admin/integrations`) (**Update an existing install**).

---

## Troubleshooting

| Symptom | Check |
| --- | --- |
| MCP does not start | Node.js 20+, `npx` can fetch `@yaaif/platform-mcp@1.3.5` (`npm view @yaaif/platform-mcp version`), new session after install. Run `--install` from `$HOME`. |
| Slash commands missing | Plugin `yaaif-platform` is installed; invoke `/yaaif-platform:yaaif-doctor` (namespaced). |
| Browser login fails | `yaaif_configure_check`; issuer must match Keycloak `KC_HOSTNAME`. Callbacks are loopback only. |
| Device login fails | Keycloak client `yaaif-claude` exists and device authorization is enabled. |
| Local TLS failure | `yaaif_doctor`; set `YAAIF_EXTRA_CA_FILE`. Keep OIDC on the issuer hostname for `local-hybrid`. |
| Wrong tenant or profile | `yaaif_platform_list` → `yaaif_platform_use` → `yaaif_ensure_session` → `yaaif_set_tenant`. |
| Permission denied | User has the platform `DEVELOPER` role. |
| Open in Claude Code does nothing | Claude Desktop is installed and handles `claude://code/new`. Try `claude-cli://open` for CLI-only. |

Platform-side Keycloak: Keycloak authentication.
