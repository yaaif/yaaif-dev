---
title: "Cursor Plugin"
---

# Cursor Plugin

> **2.x presentation:** This deep dive retains the detailed object, API, and operational guidance. Use [Product navigation and the current Admin UI](./product-navigation.md) for the latest layout. Current sanitized screenshots replace relevant legacy captures; outdated images containing tenant data are not carried forward.

The **yaaif** Cursor plugin lets customer and partner teams build on YAA\F from Cursor—without the platform monorepo.

The same MCP tool contract ships for three IDEs. Each plugin keeps its own login state:

| IDE | Product guide | State directory | OIDC client |
| --- | --- | --- | --- |
| Cursor | this page | `~/.yaaif/cursor` | `yaaif-cursor` |
| Codex | [Codex Plugin](./codex-plugin.md) | `~/.yaaif/codex` | `yaaif-codex` |
| Claude Code | [Claude Code Plugin](./claude-plugin.md) | `~/.yaaif/claude` | `yaaif-claude` |

With it you can:

1. Sign in to your YAA\F tenant (Keycloak OIDC + PKCE)
2. Author chat skills and load them into the tenant catalog
3. Deploy or link MCP tool servers
4. Create ambient workflows (with optional human approvals)
5. Triage failed sessions, ambient runs, and desktop runs (read-only)
6. List tenant users, create users, and change roles (admins; `users:write`)

**Marketplace name:** `yaaif`  
**Plugin source:** https://github.com/yaaif/cursor-plugin  
**Plugin contract:** `1.4.0` · **MCP package:** `@yaaif/platform-mcp@1.3.5`

Short commands match Claude and Codex (`/yaaif-login`, `/yaaif-plan`, `/yaaif-sync-scenario`, …). Scenario sync previews then applies (`yaaif_agent_spec_sync_preview` / `yaaif_agent_spec_sync_apply`).

Copy-paste install commands also live on Admin UI `Integrations` (`/admin/integrations`) (**Install from npm**). Prefer **Open in IDE** from a Scenario so the plugin continues from the spec.

### Platform developers (monorepo)

In **yaaif-platform**, the plugin is a git submodule of that public repo at `integrations/cursor-plugin`. After cloning the monorepo:

```bash
git submodule update --init integrations/cursor-plugin
```

How to add, update, or develop against the submodule: `integrations/README.md`. Do not copy the public repo in as a nested regular tree.

## Contents

- [Install](#install)
- [Update](#update)
- [Getting started](#getting-started)
- [Configure environment](#configure-environment)
- [Validation checklist](#validation-checklist)
- [Skills and commands](#skills-and-commands)
- [Using the plugin (examples)](#using-the-plugin-examples)
- [Open in Cursor from Admin UI](#open-in-cursor-from-admin-ui)
- [Builder workflows](#builder-workflows)
- [Platform local tools](#platform-local-tools)
- [Operations support (read-only)](#operations-support-read-only)
- [Threat model](#threat-model)
- [Security](#security)

---

## Install

You do **not** need the `yaaif-platform` monorepo. The plugin lives in the public repo [github.com/yaaif/cursor-plugin](https://github.com/yaaif/cursor-plugin). The shared Node installer is `@yaaif/platform-mcp` on npm (same CLI for Cursor, Claude Code, and Codex).

**Prerequisites:** Node.js ≥ 20 (`node -v`), Git, Cursor. Native `.pkg` / `.msi` / `.deb` packages are no longer published. Confirm `npm view @yaaif/platform-mcp version` reports `1.3.5` (or newer) before relying on `npx --install`.

Run the sample for your operating system from your **home directory**. The CLI asks you to choose hosted `https://platform.yaaif.ai` or another YAAIF URL. `--install` writes the platform profile and copies plugin files; it does **not** register the plugin in Cursor.

macOS:

```bash
cd ~
git clone https://github.com/yaaif/cursor-plugin.git
npx -y @yaaif/platform-mcp@1.3.5 --install --client cursor --plugin-src ./cursor-plugin
```

Linux:

```bash
cd ~
git clone https://github.com/yaaif/cursor-plugin.git
npx -y @yaaif/platform-mcp@1.3.5 --install --client cursor --plugin-src ./cursor-plugin
```

Windows (PowerShell):

```powershell
Set-Location $env:USERPROFILE
git clone https://github.com/yaaif/cursor-plugin.git
npx -y @yaaif/platform-mcp@1.3.5 --install --client cursor --plugin-src .\cursor-plugin
```

Non-interactive:

```bash
npx -y @yaaif/platform-mcp@1.3.5 --install --client cursor --plugin-src ./cursor-plugin --yaaif-url https://your.yaaif.host
npx -y @yaaif/platform-mcp@1.3.5 --install --client cursor --plugin-src ./cursor-plugin --profile hosted
```

`--no-login` skips the browser. `--force` overwrites a newer Cursor dest. `--cli-path` is required if the running CLI lives under an `npx` cache.

`--install` copies the plugin to `~/.cursor/plugins/local/yaaif` (Windows: `%USERPROFILE%\.cursor\plugins\local\yaaif`) and writes `mcp.json` with an absolute `node` + `cli.js` path (Cursor’s PATH often has no `npx`). Session files under `~/.yaaif/cursor/` are never deleted.

Then in Cursor:

1. **Plugins → + Add → Add local plugin** (first install only)
2. Select `~/.cursor/plugins/local/yaaif`
3. **Developer: Reload Window**
4. `/yaaif-login` then `/yaaif-doctor` until `ready: true`

Prefer a **real directory copy** (`--install` does this). A symlink can work for MCP/skills but often breaks the logo.

### Air-gap

On a machine with npm: `npm pack @yaaif/platform-mcp@1.3.5`. Copy the `.tgz` plus the plugin clone.

```bash
npm install -g ./yaaif-platform-mcp-1.3.5.tgz
yaaif-platform-mcp --install --client cursor --plugin-src ./cursor-plugin --offline
```

### Update

Cursor loads `~/.cursor/plugins/local/yaaif`. That directory is a copy. Pull or rebuild, run install again, then **Developer: Reload Window** and start a new chat. Profiles under `~/.yaaif/cursor/` stay in place. `--no-login` keeps the saved host.

**Published clone** (no monorepo):

```bash
cd ~/cursor-plugin
git pull
npx -y @yaaif/platform-mcp@1.3.5 --install --client cursor --plugin-src . --no-login
```

Windows (PowerShell), from the clone:

```powershell
git pull
npx -y @yaaif/platform-mcp@1.3.5 --install --client cursor --plugin-src . --no-login
```

**Dev checkout** of yaaif-platform. Build the local bridge first so Cursor starts `integrations/platform-mcp/dist/cli.js`. The plugin repo `mcp.json` still pins the published npm package, which does not include unreleased tools.

```bash
cd integrations/platform-mcp
npm install
npm run build
cd ../..

node integrations/platform-mcp/dist/cli.js --install --client cursor \
  --plugin-src integrations/cursor-plugin \
  --no-login \
  --force
```

Then reload Cursor. Claude Code on the same checkout: `claude --plugin-dir integrations/claude-plugin`, then a new session. Codex: add `integrations/codex-plugin` as the local marketplace named `yaaif`, then a new task. OpenCode: `OPENCODE_REBUILD=1 ./scripts/dev/run-opencode-local.sh`.

Restart **agent-service** when the plugin calls platform routes that the running process does not have yet. Reloading the IDE does not restart that process.

The same steps are on Admin UI `Integrations` (`/admin/integrations`) (**Update an existing install**).

### After install — configure

If `--install` already wrote your host, skip this. Otherwise open **Customize → Plugins → Configure** for `yaaif`, or use `yaaif_platform_use` / `yaaif_platform_save` in Agent chat.

| Variable | Hosted default | Custom host example |
|----------|----------------|---------------------|
| `YAAIF_PLATFORM_PROFILE` | `hosted` | a saved id (`beezlabs`, `acme-prod`) |
| `YAAIF_OIDC_AUTHORITY` | `https://platform.yaaif.ai/auth/realms/yaaif` | `https://your.yaaif.host/auth/realms/yaaif` |
| `YAAIF_API_BASE_URL` | `https://platform.yaaif.ai` | `https://your.yaaif.host` |
| `YAAIF_AGENT_BASE_URL` | `https://platform.yaaif.ai/agent-service` | `https://your.yaaif.host/agent-service` |
| `YAAIF_CONTROL_PLANE_BASE_URL` | `https://platform.yaaif.ai/control-plane-service` | `https://your.yaaif.host/control-plane-service` |
| `YAAIF_APPROVAL_BASE_URL` | `https://platform.yaaif.ai/approval-service` | `https://your.yaaif.host/approval-service` |
| `YAAIF_OIDC_CLIENT_ID` | `yaaif-cursor` | `yaaif-cursor` |
| `YAAIF_DEFAULT_TENANT_ID` | (optional UUID) | (optional UUID) |

Ask your YAA\F operator to enable the public Keycloak client `yaaif-cursor` if login fails with an unknown-client error.

Prefer **`yaaif_platform_use`** + **`yaaif_ensure_session`** after the installer writes `~/.yaaif/cursor/`.

### Marketplace install (when available)

When the listing is published: **Plugins → install `yaaif`**, reload, then `/yaaif-login` and `/yaaif-doctor`. Configure plugin variables only if you are not using hosted.

### Business sample

**Acme Finance** runs the npm installer from home, points `--yaaif-url` at their YAAIF host, adds `~/.cursor/plugins/local/yaaif` as a local plugin, and uses `/yaaif-login` once. After that, every skill and workflow they create lands in Acme’s catalog—ready for controllers to try in Admin UI chat.

---

## Getting started

1. Install **yaaif** via the [npm installer](#install) (or Marketplace when available).
2. In Agent chat, run `/yaaif-login` (uses `yaaif_ensure_session`). Pick the tenant if prompted.
3. Run `/yaaif-doctor` and confirm auth, catalog, and `local_tools` look healthy.
4. Describe the business outcome, then either:
   - **Full use case** (chat + ambient + approvals + desktop): `/yaaif-plan` → review → approve → execute
   - **Single artifact**: `/yaaif-new-skill`, `/yaaif-new-workflow`, or `/yaaif-new-mcp`

### Business samples

| Business ask | What to run | What you get |
|--------------|-------------|--------------|
| “AP analysts need chat answers on vendor payment status.” | `/yaaif-plan` (chat-only) or `/yaaif-new-skill` | Chat skill mapped to the AP agent; reuses existing vendor MCP tools |
| “When a user pastes an invoice number, kick off clearance and pause for finance approval.” | `/yaaif-plan` (chat → ambient) | Orchestration skill + ambient graph + approval strategy |
| “Warehouse posts goods issue in SAP GUI from a Windows worker.” | `/yaaif-plan` (desktop) | Desktop skill + worker mapping + optional chat kickoff skill |

Example prompt after login:

> Plan a use case: Controllers ask in chat to clear invoice `5100…`. Chat validates the invoice via MCP, then triggers an ambient clearance workflow that pauses for a finance approver before posting.

---

## Configure environment

### Hosted (`platform.yaaif.ai`)

`--install` defaults to asking hosted vs another URL. After install:

1. `yaaif_platform_list` — confirm `hosted` (or your saved id) is listed
2. `yaaif_platform_use` with `profile_id: hosted` (or that saved id)
3. `yaaif_ensure_session` with `login_if_needed: true` and optional `tenant` (name, slug, or UUID)

### Customer / partner deployment

When YAA\F runs in your cloud or a private region, pass the host at install time:

```bash
npx -y @yaaif/platform-mcp@1.3.5 --install --client cursor --plugin-src ./cursor-plugin --yaaif-url https://yaaif.acme.example
```

Or save a named profile once:

```
yaaif_platform_save
  id: acme-prod
  oidc_authority: https://yaaif.acme.example/auth/realms/yaaif
  api_base_url: https://yaaif.acme.example
  activate: true
```

Then `/yaaif-login` (or `yaaif_ensure_session`) uses that profile. Profiles persist under `~/.yaaif/cursor/`.

After `yaaif_platform_use`, call `yaaif_platform_export` if you need ready-to-paste Cursor plugin variables for teammates.

### Corporate TLS / mTLS

If your enterprise proxy or private CA signs the YAA\F certificates:

```bash
export YAAIF_EXTRA_CA_FILE=/path/to/corp-ca.pem
# optional client mTLS required by your security team:
export YAAIF_CLIENT_CERT_FILE=/path/to/client.crt.pem
export YAAIF_CLIENT_KEY_FILE=/path/to/client.key.pem
```

Or set `extra_ca_file` / `client_cert_file` / `client_key_file` on the profile via `yaaif_platform_save`.

### Validation

Call `yaaif_doctor` or `yaaif_ensure_session`. Expect OIDC discovery OK, issuer match, a selected tenant, and (for ops) `ops_api` / `ops_telemetry` green when your role allows metrics read.

### Business sample

**Contoso Manufacturing** runs YAA\F in its own region (`yaaif.contoso.example`). A partner saves profile `contoso-prod`, logs in with Contoso SSO, and selects tenant `contoso-emea`. The same engineer later switches to `hosted` for a demo tenant with `yaaif_platform_use`—no plugin reinstall.

---

## Validation checklist

Use this after first install or when onboarding a new tenant:

1. `/yaaif-login` → `yaaif_whoami` shows the expected user and tenant
2. `/yaaif-doctor` — auth, catalog, `local_tools` (and ops checks if you triage incidents)
3. Create or update one skill → map to an agent → refresh / runtime reload
4. If you need new systems APIs: `/yaaif-new-mcp` (deploy or link) → confirm tools in `yaaif_mcp_tools_list`
5. If you need async work: `/yaaif-new-workflow` → `yaaif_ambient_test_trigger` (or plan verify)

### Business sample

Before go-live for **month-end journal assist**, the partner runs the checklist on tenant `finance-prod`: whoami shows the builder role, doctor is green, a draft `mje-assist` skill maps to the Finance chat agent, and a dry-run ambient step for “propose MJE” completes without writing to SAP.

---

## Skills and commands

| Skill / command | Purpose | When to use |
|-----------------|--------|-------------|
| `yaaif-auth` / `/yaaif-login` | Profile + login + tenant | Start of every session |
| `yaaif-doctor` / `/yaaif-doctor` | Connectivity / auth / catalog diagnostics | Login issues, missing tools, flaky TLS |
| `yaaif-plan-usecase` / `/yaaif-plan` | Propose → approve → create a Scenario + agents/skills/workflows | Multi-step business use cases |
| `yaaif-scenario` / `/yaaif-scenario` | Create or maintain a Scenario (Agent Spec) | Admin UI **Open in Cursor** with `spec_id` |
| — / `/yaaif-sync-scenario` | Preview then apply spec → objects, or explicitly adopt live drift | After spec or catalog edits |
| `yaaif-create-skill` / `/yaaif-new-skill` | Author + load one skill | Single chat or desktop skill |
| `yaaif-create-ambient` / `/yaaif-new-workflow` | Ambient workflow graphs | Async clearance, batch, approvals |
| `yaaif-create-mcp` / `/yaaif-new-mcp` | Scaffold / deploy / link MCP | New system APIs (ERP, tickets, files) |
| `yaaif-platform-tools` / `/yaaif-platform-tools` | Discover built-in local tools | Before writing skill `tools:` lists |
| `yaaif-ops-support` / `/yaaif-ops` | Read-only incident triage | “Why did this run fail?” |

### Useful browse tools

| Tool | Business use |
|------|----------------|
| `yaaif_catalog_overview` | “What’s already in this tenant before I build?” |
| `yaaif_skill_tools_check` | Catch invented tool names before go-live. Accepts MCP server wildcards (`sap-odata:*`) and reads `allowed-prompts` / `allowed-resources` from skill frontmatter |
| `yaaif_skill_map_agents_merge` | Attach a new skill without wiping existing mappings |
| `yaaif_list_ambient_workflows` / `yaaif_trigger_ambient_workflow` | Chat skills that start background work |
| `yaaif_plan_verify` / `yaaif_plan_dry_run` | Pre-flight a multi-artifact plan |
| `yaaif_desktop_workers_list` / `yaaif_desktop_skill_mapping_set` | Bind SAP GUI / desktop skills to a plant PC |
| `yaaif_desktop_tool_package_inspect` / `yaaif_desktop_tool_package_publish` / `yaaif_desktop_tool_package_delete` | Add, update, or remove a command/stdio MCP package from a local codebase |
| `yaaif_desktop_tool_package_install` / `yaaif_desktop_tool_package_upgrade` / `yaaif_desktop_tool_package_uninstall` / `yaaif_desktop_tool_package_worker_status` | Install, upgrade, or remove that package on a desktop worker |
| `yaaif_roles_list` / `yaaif_user_list` / `yaaif_user_get` / `yaaif_user_create` / `yaaif_user_role_set` | Tenant users + create/role change (`users:write`; granting ADMIN needs `confirm_admin_grant=true`) |
| `yaaif_agent_spec_delete` | Remove an empty Scenario (no current bindings, not active, not a required release dependency) |

### Business samples by command

**`/yaaif-new-skill` — vendor FAQ**  
Prompt: *Create a chat skill that answers “Is vendor V123 blocked?” using the existing vendor-status MCP tools. Map it to the Procurement agent.*

**`/yaaif-new-workflow` — PO exception queue**  
Prompt: *Ambient workflow: ingest PO exceptions nightly, enrich from ERP MCP, pause for buyer approval when variance &gt; 5%, then post a resolution note.*

**`/yaaif-new-mcp` — plant questionnaire API**  
Prompt: *Link or deploy an MCP that exposes plant questionnaire submit/list tools, then register them for tenant use.*

**`/yaaif-new-mcp` — SAP GUI command package**  
Prompt: *Publish the local sap-gui-mcp-service codebase as a windows Package Registry archive (add or update sap-gui.mcp), then install it on the plant desktop worker.*

**`/yaaif-plan` — invoice clearance (chat → ambient)**  
Prompt: *Full plan: chat collects invoice id → MCP validate → trigger ambient clearance with finance HITL → notify on complete.*

---

## Using the plugin (examples)

These prompts assume you already ran `/yaaif-login` and `/yaaif-doctor`.

### Example 1 — Chat skill from a blank workspace

```text
Create a chat skill that answers “Is vendor V123 blocked?” using only
registered vendor-status MCP tools. Map it to the Procurement agent.
Do not invent tool names.
```

What the plugin does: lists catalog tools → drafts `SKILL.md` → `yaaif_skill_tools_check` → enable → `yaaif_skill_map_agents_merge` → reload agent memory. Confirm the skill on `Skills` (`/admin/skills`).

### Example 2 — Scenario-bound use case

```text
Plan a use case: controllers paste an invoice number in chat. Chat validates
via MCP, then triggers an ambient clearance workflow that pauses for a
finance approver before posting. Create a Scenario first and bind every
object with spec_id + slot_key.
```

What the plugin does: writes a plan → waits for your approval → creates the Scenario → MCP (if missing) → agents → approval strategy → ambient graph → orchestration skill with `list_ambient_workflows` + `trigger_ambient_workflow`. Full catalogs: [Scenarios](./scenarios.md), [Workflows](./workflows.md).

### Example 3 — Link an existing MCP server

```text
Link the invoice MCP already running at http://localhost:8091/mcp
(STREAMABLE_HTTP). Test the connection, import tools, and bind the
default credential profile. Do not put secrets in SKILL.md.
```

What the plugin does: `yaaif_mcp_link_or_create` / deploy tools → connection test → tool import. Confirm on `MCP Registry` (`/admin/capabilities`). See [MCP](./mcp.md).

### Example 4 — Triage a stuck run (read-only)

```text
/yaaif-ops
Ambient run id: <run-id>
Why is clearance paused? Do not approve, retry, or stop anything.
```

What the plugin does: `yaaif_ops_analyze` shows the HITL gate. A human decides in `Approvals` (`/admin/approvals`).

### Example 5 — Change a tenant user’s role (admin)

```text
List tenant users, then set ada@example.com to EDITOR.
Do not grant ADMIN unless I confirm.
```

What the plugin does: `yaaif_user_list` → `yaaif_user_role_set` (`users:write`). Granting **ADMIN** also requires the caller to already be ADMIN and `confirm_admin_grant=true`. Confirm the role on `Users` (`/admin/user-management`).

---

## Open in Cursor from Admin UI

After the plugin is installed, Admin UI **Open in IDE → Open in Cursor** launches `cursor://` with a prefilled prompt.

| Admin surface | Command in the prompt | Typical ids |
| --- | --- | --- |
| `Scenarios` (`/admin/scenarios`) | `/yaaif-scenario` | `spec_id`, slug, readiness blockers |
| `Skills` (`/admin/skills`) | `/yaaif-new-skill` | `skill_id`, goal |
| `Workflows` (`/admin/workflows`) | `/yaaif-new-workflow` | `workflow_id`, ambient `agent_id` |
| `Agents` (`/admin/agents`) | agent MCP tools | `agent_id`, type |

**Worked example — continue a Scenario**

1. Open the spec on `Scenarios` (`/admin/scenarios`).
2. Choose **Open in IDE → Open in Cursor**.
3. Stay in Cursor. Do not reopen Admin UI URLs for the same object.
4. The prompt already names `/yaaif-scenario` and the `spec_id`. Ask, for example:

```text
Fill the unmapped chat-agent slot. Create the agent from this spec_id
and slot_key. Then draft the orchestration skill and map it.
```

5. After the plugin writes catalog objects with `spec_id` + `slot_key`, they are already bound. Use **Apply to catalog** to push Scenario names/graphs onto those objects. Use **Adopt live catalog** only when you want live object edits to overwrite the Scenario.

---

## Builder workflows

You do **not** need the yaaif-platform monorepo. Build in your own repo and load artifacts through the plugin.

When Admin UI **Open in IDE → Open in Cursor** launched this session from a `Scenario` (`/admin/scenarios`), keep using that `spec_id` (and `slot_key` on creates) instead of inventing unbound catalog objects. IDE walkthrough: [Create catalog objects from an AI IDE](./create-from-scenario-ide.md). Day-2 updates: [Maintain and improve Scenarios from an AI IDE](./maintain-from-ide.md). Admin UI: [Create catalog objects from a Scenario](./create-from-scenario.md). Recipes: [Core Workflows](./core-workflows.md).

### Recommended order

1. `/yaaif-login` then `/yaaif-doctor`
2. For incidents: `/yaaif-ops` (read-only)
3. For new capabilities: `/yaaif-plan` (propose → approve → execute), **or** step-by-step:
   - MCP first (`/yaaif-new-mcp`) when APIs are missing
   - Ambient (`/yaaif-new-workflow`) when work must run async or with approvals
   - Discover real tool names (`/yaaif-platform-tools`) before drafting skills
   - Chat/desktop skill (`/yaaif-new-skill`) last, then `yaaif_skill_map_agents_merge`

### Suggested pack layout (partner repo)

```text
acme-yaaif-pack/
├── mcp-servers/invoice-mcp-service/    # from yaaif_mcp_scaffold / link
├── skills/invoice-clearance-chat/      # SKILL.md drafts (optional)
└── ambient-workflows/invoice-clearance.json
```

Load into YAA\F with bridge tools—do not rely on SQL seed scripts.

### Business samples

**1. Chat-only — Vendor FAQ triage**  
Outcome: buyers get instant vendor status in chat.  
Reuse existing MCP tools → one chat skill → map to Procurement agent → `yaaif_plan_verify`.

**2. Chat → ambient — Invoice clearance**  
Outcome: invoice cleared or rejected with audit trail.  
MCP invoice tools → workflow + chat agents → approval strategy (finance) → ambient graph with pause → orchestration skill that calls `list_ambient_workflows` + `trigger_ambient_workflow` → merge map → test-trigger.

**3. Desktop — SAP GUI post goods issue**  
Outcome: PGI posted from a plant Windows worker.  
SAP GUI MCP → desktop + chat agents → desktop skill (`classification: desktop`) → `yaaif_desktop_workers_list` → `yaaif_desktop_skill_mapping_set` → optional ambient “record completion” workflow.

**4. HITL — Scrap / write-off above threshold**  
Outcome: high-value scrap requires supervisor approval.  
Ambient scrap workflow with approval node → publish strategy for plant supervisors → chat skill to trigger “propose scrap” with material and quantity.

---

## Platform local tools

Agent-service exposes built-in tools for skill lifecycle, files, ambient trigger, and session helpers. The Cursor bridge surfaces them as:

- `yaaif_local_tools_list` / `yaaif_local_tool_get` / `yaaif_local_tool_call`
- `yaaif_dev_session_ensure`
- `yaaif_skill_tools_check` (MCP server wildcards such as `sap-odata:*`; also `allowed-prompts` / `allowed-resources`)
- Lifecycle helpers: `yaaif_skill_guided_draft`, `yaaif_skill_validate_module`, `yaaif_skill_update_module_files`, `yaaif_skill_edit_section`, …
- Ambient helpers: `yaaif_list_ambient_workflows`, `yaaif_trigger_ambient_workflow`

Skill: `yaaif-platform-tools` / `/yaaif-platform-tools`.

### Authoring flow

1. `/yaaif-doctor` — confirm `local_tools` is healthy
2. List real tool names (`yaaif_local_tools_list` + `yaaif_mcp_tools_list`)
3. Draft or guided-draft the skill; put only real names in frontmatter `tools:`
4. `yaaif_skill_tools_check` before enable/map
5. `yaaif_skill_map_agents_merge` → target agent → refresh

`yaaif_plan_verify` / `yaaif_plan_dry_run` can include `local_tool_names` so plans fail early on missing builtins.

### Business sample

Building **“Explain open AR for customer”**, the author lists MCP tools, finds `ar_open_items_query` (not a guessed `get_ar`), runs `yaaif_skill_tools_check`, then maps the skill to the Credit agent. Controllers never see a runtime “unknown tool” failure in chat.

---

## Operations support (read-only)

Full how-to (seed ids, doctor checks, escalation template, Admin UI hand-off): [Manage operations from an AI IDE](./operate-from-ide.md).

Use `/yaaif-ops` when a business user reports a stuck or failed run. These tools only **read** agent-service `/api/ops/*` (session, ambient, desktop, telemetry). They never pause, stop, approve, reject, retry, or trigger workflows.

| Tool | Start here when… |
|------|------------------|
| `yaaif_ops_analyze` | You have any of: session id, ambient run id, desktop run id, request id |
| `yaaif_ops_correlate` | You need the linked ID graph across channels |
| `yaaif_ops_telemetry` | You need messages, events, flow events, insights, or worker logs |
| `yaaif_ops_session_get` | Chat/LLM session metrics and failures |
| `yaaif_ops_ambient_run_get` | Ambient workflow diagnostics |
| `yaaif_ops_desktop_run_get` / `_list` | Plant desktop / SAP GUI run detail |

Prefer `summary_only` / `max_items` knobs to keep Cursor context small.

### Requirements

- Token with `ops.support.read` **or** `agent.sessions.read` **or** `agent.ambient.read`
- Downstream metrics/desktop/harness read as needed; `ops.support.raw` only for `include_raw`
- `yaaif_doctor` checks `ops_api` and `ops_telemetry`

### Business samples

**Stuck invoice clearance**  
Controller: “Clearance for invoice 510056 hung on approval.”  
`/yaaif-ops` with the ambient run id → `yaaif_ops_analyze` shows pause waiting on finance strategy → next step is a human approver in Admin UI (plugin stays read-only).

**SAP GUI PGI failed on plant PC**  
Warehouse: “Goods issue didn’t post.”  
Ops correlate desktop run → telemetry `desktop_logs` shows SAP login timeout on worker `PLANT-04` → fix is worker connectivity/credentials, not a new skill.

**Chat hallucination of tool failure**  
Analyst: “Vendor FAQ skill says tool missing.”  
`yaaif_ops_session_get` + messages show the model called `vendor_status` but catalog has `vendor_payment_status` → fix skill frontmatter and re-check with `yaaif_skill_tools_check`.

---

## Threat model

| Asset | Business risk | Mitigation |
|-------|---------------|------------|
| Access / refresh tokens | Someone uses your builder session on a shared laptop | Session file mode `0600`; logout when done; per-user OS accounts |
| Tenant APIs | Over-broad changes to prod skills/workflows | Same OIDC user + RBAC as Admin UI; use a sandbox tenant for experiments |
| MCP deploy | Wrong or untrusted image reaches a plant system | Operator registry controls; confirm image tags before deploy |
| PKCE callback | Local port abuse during login | Loopback-only redirect, random state + verifier |

Out of scope: defending a fully compromised Cursor host, or replacing YAA\F server-side authorization.

### Business sample

Partners building for **Acme prod** keep day-to-day work on tenant `acme-sandbox`, promote reviewed skills to `acme-prod`, and log out of shared demo machines so leftover tokens cannot change production agents.

---

## Security

### Supported plugin lines

| Version | Supported |
|---------|-----------|
| `1.3.x` | Yes |
| `1.2.x` / `1.1.x` / `1.0.x` | Best-effort |
| `< 1.0` | No |

### Auth model

- Keycloak OIDC authorization code + PKCE (S256) with loopback redirect
- Optional device-code login (`yaaif_login_device`) when enabled for headless/CI
- Tokens at `~/.yaaif/cursor/session.json` (mode `0600`)
- API calls send `Authorization: Bearer` + `X-Tenant-ID` only
- Does **not** use platform S2S secrets, desktop connection keys, or AI-gateway keys
- Diagnostics redact secrets; optional local telemetry counters are opt-in and never uploaded

### MCP surface

Plugin tools can create or update skills, MCP deployments, and ambient workflows for the signed-in tenant. Treat enablement like Admin UI access for that user. Cursor MCP allowlist / disable toggles still apply.

### Reporting a vulnerability

Email **security@yaaif.com** with reproduction steps. Do not open public issues for undisclosed vulnerabilities.
