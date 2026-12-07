---
title: "Create catalog objects from an AI IDE"
---

# Create catalog objects from an AI IDE

> **2.x presentation:** This deep dive retains the detailed object, API, and operational guidance. Use [Product navigation and the current Admin UI](./product-navigation.md) for the latest layout. Current sanitized screenshots replace relevant legacy captures; outdated images containing tenant data are not carried forward.

This is the end-user how-to for assembling the **same** business use case as [Create catalog objects from a Scenario](./create-from-scenario.md), but you drive it from an AI IDE: **Cursor**, **Codex**, or **Claude Code**. The YAA\F plugin (the IDE “harness”) talks to your tenant. You describe the use case, approve a plan, and the plugin creates a Scenario plus the bound catalog objects.

You need:

- Admin UI access to the same tenant (to store secrets, click **Apply to catalog**, and smoke-test)
- One of the three IDEs with the YAA\F plugin installed and signed in

This page is the **create walkthrough**. Day-2 updates (improve skills, MCP, graphs, sync): [Maintain and improve Scenarios from an AI IDE](./maintain-from-ide.md). Install, profiles, and troubleshooting stay on the plugin pages:

- [Cursor Plugin](./cursor-plugin.md)
- [Codex Plugin](./codex-plugin.md)
- [Claude Code Plugin](./claude-plugin.md)

Admin UI click-by-click (same objects, different hands): [Create catalog objects from a Scenario](./create-from-scenario.md).

Screenshots below are from an **example tenant**. Names on cards are sample catalog objects, not platform defaults.

**Not the same as Harness Agents.** `Harness Agents` (`/admin/harness-agents`) is a separate Admin UI catalog for long-running reusable agents. This guide is the **Cursor / Codex / Claude Code plugin**. Do not create a harness agent instead of a Scenario workflow slot.

## Who this is for

- Builders who prefer chatting a use case into existence instead of filling every Admin UI form
- Someone who clicked **Open in IDE** on a Scenario (or skill, agent, workflow) and needs to finish the slots
- Partners working in their own repo who will load artifacts through the plugin

If you only need to add one skill to an existing agent, use `/yaaif-new-skill` (or the Codex / Claude equivalent). If the work spans chat + MCP + a long-running workflow, use this page.

Why a Scenario is spec-driven, and what each catalog object is for: [Create catalog objects from a Scenario](./create-from-scenario.md) — **Why a Scenario** and **What each catalog object is for**. The plugin creates the same objects; it does not change that model.

## What you will have when you are done

Same finish line as the Admin UI guide, all **attached to one Scenario**:

1. A Scenario whose slots are mapped (coverage is not 0%).
2. An MCP server that is registered or deployed, with imported tools.
3. A credential **profile name** on that server. You still store the secret in `Credentials` (`/admin/credentials`) — never in chat.
4. Chat and/or workflow (and optional desktop) agents.
5. An ambient workflow and, if needed, a published HITL strategy.
6. Skills enabled, mapped, agent memory reloaded.
7. Scenario applied, must-evidence recorded, published, activated, then smoke-tested.

## Which IDE you are in

The three plugins share one MCP tool contract (`yaaif_*` tools). Login state is **separate** per IDE. Commands look slightly different:

| What you want | Cursor (slash) | Codex (skill name) | Claude Code (namespaced slash) |
| --- | --- | --- | --- |
| Sign in / tenant | `/yaaif-login` | `yaaif-auth` | `/yaaif-platform:yaaif-auth` |
| Health check | `/yaaif-doctor` | `yaaif-doctor` | `/yaaif-platform:yaaif-doctor` |
| Full use case (this guide) | `/yaaif-plan` | `yaaif-plan-usecase` | `/yaaif-platform:yaaif-plan-usecase` |
| Continue a Scenario | `/yaaif-scenario` | `yaaif-scenario` | `/yaaif-platform:yaaif-scenario` |
| Sync spec ↔ catalog | `/yaaif-sync-scenario` | `yaaif-sync-scenario` | `/yaaif-platform:yaaif-sync-scenario` |
| MCP register or deploy | `/yaaif-new-mcp` | `yaaif-create-mcp` | `/yaaif-platform:yaaif-create-mcp` |
| Ambient workflow | `/yaaif-new-workflow` | `yaaif-create-ambient` | `/yaaif-platform:yaaif-create-ambient` |
| One skill | `/yaaif-new-skill` | `yaaif-create-skill` | `/yaaif-platform:yaaif-create-skill` |
| Real local tool names | `/yaaif-platform-tools` | `yaaif-platform-tools` | `/yaaif-platform:yaaif-platform-tools` |
| Read-only incident | `/yaaif-ops` | `yaaif-ops-support` | `/yaaif-platform:yaaif-ops-support` |

The rest of this page uses **Cursor slash names**. In Codex, say the skill name (`Use yaaif-plan-usecase`). In Claude Code, prefix with `/yaaif-platform:`.

Triage a failed session or run from the IDE (read-only): [Manage operations from an AI IDE](./operate-from-ide.md).

## Words you will see in the IDE

| You see | What it means for you |
| --- | --- |
| **Plan file** | A markdown plan in your workspace (`yaaif-plans/<slug>-plan.md`). Scratchpad only. The live system of record is the Scenario. |
| **Approve / go ahead** | You must type this (or equivalent) before the plugin creates anything. Dry-run is allowed before that. |
| **Dry-run** | `yaaif_plan_dry_run` lists intended creates without writing. Ask for it on large or HITL plans. |
| **`spec_id`** | The Scenario’s id. Every later create must include it. |
| **`slot_key`** | The seat on that Scenario (`chat-agent`, `invoice-mcp`). Same idea as Admin UI slots. |
| **`expected_version`** | Optimistic lock. If the plugin says `409`, it reloads and asks you before overwriting. |
| **Open in IDE** | Admin UI button that opens Cursor, Codex, or Claude Code with `spec_id` already in the prompt. Stay in the IDE after that. |
| **Apply to catalog** | Still an Admin UI button (or the plugin sync tools). Pushes Scenario names/graphs onto bound objects. |
| **local_tools** | Built-in platform tools (`list_ambient_workflows`, skill lifecycle). Doctor must show them healthy before you draft chat→ambient skills. |

## Two ways to start

| Door | When to use it |
| --- | --- |
| **A. Start in the IDE** with `/yaaif-plan` | Nothing exists yet, or you want the plugin to propose the whole architecture. |
| **B. Open in IDE** from `Scenarios` (`/admin/scenarios`) | The Scenario (or some slots) already exist. You are filling unmapped seats. |

Do not mix doors in the same sitting: if Admin UI already opened a `spec_id`, keep that id. Do not ask the plugin to create a second Scenario with the same slug.

![Create from IDE — login, plan, Scenario, MCP, agents, workflows, skills, publish](./images/diagrams/ide-create-path.svg)

This is the same dependency order as the Admin UI guide. The plugin owns creates. You still store secrets and do the last Apply / Publish / Activate clicks unless you explicitly ask the plugin to sync and you confirm the preview.

## Before you start

1. Install and point the plugin at your environment. Copy the npm installer from `Integrations` (`/admin/integrations`), or follow the IDE page ([Cursor](./cursor-plugin.md), [Codex](./codex-plugin.md), [Claude Code](./claude-plugin.md)). You need the platform **DEVELOPER** role (or equivalent write permissions).

```bash
cd ~
npx -y @yaaif/platform-mcp@1.3.5 --install --client cursor|claude|codex
```

Cursor also needs `--plugin-src ./cursor-plugin` after cloning [yaaif/cursor-plugin](https://github.com/yaaif/cursor-plugin). Claude and Codex still need a marketplace / local plugin register step after `--install`.

2. Confirm the **active profile** is the tenant you intend (hosted vs local). Profiles live under `~/.yaaif/cursor`, `~/.yaaif/codex`, or `~/.yaaif/claude`.
3. Open a **new** Agent / Codex / Claude session after install so the MCP bridge starts.
4. Run login, then doctor. Do not skip doctor.

**Cursor**

```text
/yaaif-login
```

Then:

```text
/yaaif-doctor
```

5. Read the doctor result. Continue only when it is healthy (`ready: true` on Claude). You want:
   - Signed-in user you recognize
   - **Tenant** you recognize (ask to switch if not)
   - Catalog reachable
   - `local_tools` healthy if you will write chat→ambient skills
6. Ask: *Who am I and which tenant is active?* The plugin should call `yaaif_whoami`. If the tenant is wrong, say *Set tenant to &lt;name or uuid&gt;* before any create.
7. Prefer reuse: ask *Show a catalog overview. Do not create anything.* The plugin should call `yaaif_catalog_overview` and list overlapping agents, skills, MCP tools, and workflows.

If doctor fails (OIDC, TLS, wrong API URL), stop and use the plugin troubleshooting section. Creating objects against the wrong profile is the most expensive mistake.

## Ground rules (read once)

- **Propose, then stop.** `/yaaif-plan` writes a plan and waits. Type `approve`, `go ahead`, or ask for `dry-run` first. Do not say “just do it” if you have not read the component list.
- **One Scenario.** Creates pass `spec_id` + `slot_key`. If the plugin forgets, tell it to bind. Do not accept a pile of unbound agents.
- **Real tool names only.** Discover with `/yaaif-platform-tools` and `yaaif_mcp_tools_list`. Invented names fail at check or at runtime.
- **No secrets in chat.** Do not paste OpenBao values, S2S, desktop `connection_key`, or AI Gateway keys. Store secrets in `Credentials` (`/admin/credentials`). Skills get a profile **name**.
- **MCP before skills.** Same reason as Admin UI: `tools:` must list names that already exist.
- **Merge maps.** Prefer `yaaif_skill_map_agents_merge`. Replacing the full agent list can unmap other skills.
- **Stay in the IDE** after **Open in IDE**. Do not bounce back to Admin UI URLs for the same object until the plugin says the create is done.
- **Ops is read-only.** `/yaaif-ops` never approve, retry, or stop a run. Humans decide in `Approvals` (`/admin/approvals`).

## Worked example used below

Same illustration as the Admin UI guide (not a platform default).

**Outcome:** A controller pastes an invoice number in chat. Chat validates through an MCP tool, then starts an ambient clearance workflow. The graph pauses for a finance approver.

**Suggested slots** (the plan should look like this):

| Slot key | Kind | Expected name |
| --- | --- | --- |
| `chat-agent` | agent | Invoice chat |
| `workflow-agent` | agent | Invoice clearance host |
| `clearance-workflow` | workflow | Invoice clearance |
| `invoice-mcp` | mcp_server | Invoice MCP |
| `finance-approval` | approval | Finance clearance approval |
| `chat-orchestrator` | skill | invoice-clearance-chat |

---

## Path A — New use case with `/yaaif-plan`

Use this when the Scenario does not exist yet.

### A1. Describe the use case

In a new chat, after login + doctor:

```text
/yaaif-plan

Controllers paste an invoice number in chat. Chat validates via MCP,
then triggers an ambient clearance workflow that pauses for a finance
approver before posting. Create a Scenario first and bind every object
with spec_id + slot_key. Prefer reuse if something already exists.
Do not invent MCP tool names. Do not put secrets in SKILL.md.
```

If your request is vague, the plugin **interviews** you (one short list): outcome, triggers, HITL, systems, desktop, whether chat starts the long-running work. Answer those, then it continues.

### A2. Read the plan and stop

The plugin writes `yaaif-plans/<slug>-plan.md` in **your** workspace (for example `invoice-clearance-plan.md`) and summarizes in chat:

- Components: MCP, agents (types), approval strategy, workflow, skills
- Install order
- What will be reused vs created

**You stop here.** Check:

- Agent types are right (`skills` vs `workflow` vs `desktop`)
- HITL is present only if a human must decide
- MCP is “link existing” vs “deploy image,” and the image/URL is one you trust
- Skill `tools:` will be discovered, not guessed
- Slug is unique (ask it to search Scenarios first)

Ask for changes (“reuse the existing Invoice MCP; do not deploy a second one”). It revises the plan and stops again.

### A3. Optional dry-run

```text
Dry-run this plan. Do not create anything. Show me the intended tool
calls and any missing catalog names.
```

Read `yaaif_plan_dry_run`. Fix gaps (missing tools, wrong names), then approve.

### A4. Approve execute

```text
approve
```

What should happen next (you watch the chat; you do not run APIs yourself):

1. Create the Scenario (`yaaif_agent_spec_create`) with slug, segments, and slots. The plugin stores `spec_id`.
2. Save an execution checklist (`yaaif_plan_execution_save`). If the session drops, say *Resume the plan execution* — it continues from the next pending step and must not recreate finished objects.
3. Execute in order: MCP → API key bind (only if the MCP calls platform APIs) → agents → approval strategy → ambient workflow → skills → map (merge) → desktop mappings → refresh/reload.
4. Every create includes `spec_id` + `slot_key`.

If a step fails, the plugin should update the step as failed and wait. Do not tell it to “create the agent again” until you know the first one did not land.

### A5. What you say if it skips the Scenario

```text
Stop creating unbound objects. Create or reuse the Scenario first.
Every create must pass this spec_id and the slot_key from the plan.
```

---

## Path B — Continue from Admin UI **Open in IDE**

Use this when the Scenario already exists (you or a teammate ran the Admin UI wizard).

1. Open the spec on `Scenarios` (`/admin/scenarios`).
2. Select **Open in IDE** → **Open in Cursor** / **Open in Codex** / **Open in Claude Code**.

3. The IDE opens with a prefilled prompt: `/yaaif-scenario` (or Codex `yaaif-scenario` / Claude `/yaaif-platform:yaaif-scenario`) plus `spec_id`, slug, and often readiness blockers.
4. **Stay in the IDE.** Do not open `/admin/scenarios/{id}` in the browser for the same edit.
5. The plugin loads the spec (`yaaif_agent_spec_get`), readiness, and coverage. It should tell you: name, version, status, which slots are mapped vs drifted, and blockers.
6. Then you give a **narrow** instruction (examples below). Do not say “build everything” if three slots are already mapped — say which unmapped slots to fill.

**Open in IDE** also exists on `Agents` (`/admin/agents`), `Skills` (`/admin/skills`), and `Workflows` (`/admin/workflows`). Those prompts carry `agent_id` / `skill_id` / `workflow_id`. If that object is already bound, keep the same `spec_id`.

---

## Fill the slots (same order as Admin UI)

Whether you came from Path A (plan execute) or Path B (existing spec), the work is the same. If you are stepping manually instead of one approved plan, use these prompts **in this order**.

### 1) Scenario and slots

**If Path A:** the plan already created the spec. Ask:

```text
Show the Scenario: slug, spec_id, version, slots, mapped vs unmapped,
and readiness blockers. Do not create a second spec for this slug.
```

**If you need a spec without a full plan:**

```text
/yaaif-scenario

Create a Scenario slug invoice-exception-reviewer, name Invoice
exception reviewer. Outcome: controllers validate an invoice in chat
and finance approves ambient clearance. Add slots: chat-agent (agent,
Invoice chat), workflow-agent (agent, Invoice clearance host),
clearance-workflow (workflow), invoice-mcp (mcp_server, Invoice MCP),
finance-approval (approval), chat-orchestrator (skill).
Then stop and show spec_id.
```

**How you know it worked:** The plugin prints `spec_id` and a slot list. In Admin UI the row exists with coverage 0% and Unmapped seats. That is expected.

**If something looks wrong:** Duplicate slug → open the existing spec. Plugin created two specs → stop and use the first `spec_id`; do not keep creating.

### 2) MCP: link or deploy

Ask the plugin to **preflight** deployment settings before deploy. The same Admin UI screens: [MCP deployments](./mcp-deployments.md).

**Link an existing server**

```text
/yaaif-new-mcp

Link the invoice MCP already running at https://tools.example.com/mcp
(STREAMABLE_HTTP). Test the connection, import tools, bind it to
spec_id <PASTE> slot_key invoice-mcp. Do not put secrets in SKILL.md.
```

**Deploy an image**

```text
/yaaif-new-mcp

Preflight yaaif_deployment_settings_status. Deploy image
<registry/image:tag> with auto_register and auto_import_tools.
Use the tenant default method unless I specify docker_compose or
kubernetes_gitops. Bind spec_id <PASTE> slot_key invoice-mcp.
Wait until phase is running. Show generated endpoint and imported
tool names. Do not invent tools.
```

If the MCP will call YAA\F platform APIs (context-store, approvals read, ambient HTTP):

```text
Create a scoped API key with the least scopes this MCP needs and
bind it to the deployment. Do not use S2S, desktop connection_key,
or AI Gateway keys.
```

**How you know it worked:** Chat lists imported **tool names**. Admin UI `MCP Registry` (`/admin/capabilities`) shows the server enabled. Scenario MCP slot is mapped.

**If something looks wrong**

| You see | What to do |
| --- | --- |
| Doctor or preflight unhealthy | Fix profile / deployment-service. Do not deploy. |
| Connection test failed | Endpoint must be reachable from the **platform**, not only your laptop. |
| Phase not `running` | Ask for `yaaif_mcp_deployment_status` and logs. Do not import from a failed row. |
| Plugin invented tool names | Reject the skill draft. Ask `yaaif_mcp_tools_list` and start over. |

### 3) Credentials (IDE + Admin UI)

The plugin **must not** receive plaintext secrets. You do this split:

**You in Admin UI**

1. Create a **Shared (tenant)** credential on `Credentials` (`/admin/credentials`) (see the Admin UI guide, step 3).
2. Open the MCP server → **Credential profiles**. Create `default` (or another lowercase slug), set it as default, map field + arg injection.

**You in the IDE** (after the profile exists)

```text
Use the server default credential profile named default for Invoice MCP.
Skills may only store that profile name. Do not write credentials.yaml.
Do not ask me to paste secret values.
```

If you already have a profile and the plugin tries to put keys in `SKILL.md`, stop it.

Ambient graphs need a Shared (tenant) fallback on the default profile. Say so explicitly if the plugin suggests a personal-only default.

**How you know it worked:** Profile readiness is ready on the server. Skill Credentials tab (later) shows the **name** only.

### 4) Agents

```text
Fill unmapped agent slots on spec_id <PASTE>:
- slot_key chat-agent, type skills, name Invoice chat
- slot_key workflow-agent, type workflow, name Invoice clearance host
Use the tenant default model and guardrail. Enable them.
Do not map skills yet. Type is immutable — do not guess desktop.
```

**How you know it worked:** Plugin returns agent ids. Admin UI `Agents` (`/admin/agents`) shows Chat and Ambient badges. Slots are mapped.

**If something looks wrong:** Wrong type → create a new agent on a corrected slot; do not try to change type. Unmapped slot after create → *Bind this agent_id to slot_key … with yaaif_agent_spec_bind.*

### 5) Workflows and HITL

```text
If no published approval strategy fits finance clearance, create one
for approver <finance-email@example.com>, object_type WORKFLOW_PAUSE,
publish it, slot_key finance-approval, spec_id <PASTE>.

Then create the ambient workflow on slot_key clearance-workflow
mapped to the workflow agent. Include an Approval node that uses
that strategy. Chat agent Invoice chat must be allowed to trigger it.
Bind spec_id + slot_key. Prefer workflow_design on the Scenario.
Do not invent MCP tool names inside step configs.
```

Then:

```text
Preview Apply to catalog for workflow_design (to_objects). Show the
diff. Do not apply until I say apply.
```

**How you know it worked:** Workflow exists on `Workflows` (`/admin/workflows`). Designer shows the Approval node. A trigger-test (ask for `yaaif_ambient_test_trigger` only when you are ready) creates a `Workflow Runs` (`/admin/workflow-runs`) row. How-to: [Workflow Runs and ambient diagnostics](./workflow-runs.md).

**If something looks wrong:** No workflow agent → go back to step 4. Approval never pauses → strategy not published or node not pointing at it. Plugin edited the live graph and the Scenario disagrees → preview sync; **Apply** if the spec should win, **Adopt** only if live should win.

### 6) Skills, map, reload

Discover names first:

```text
/yaaif-platform-tools

List local tools and MCP tools I may use for invoice validation and
triggering ambient workflows. I need the exact names for
list_ambient_workflows and trigger_ambient_workflow.
```

Then:

```text
/yaaif-new-skill

Create skill invoice-clearance-chat on spec_id <PASTE>
slot_key chat-orchestrator. Chat validates an invoice number with
ONLY these MCP tools: <paste real names>. It must include
list_ambient_workflows and trigger_ambient_workflow.
Store credential profile name default. No secrets.
Run yaaif_skill_tools_check and validate before enable.
Enable, map to Invoice chat with yaaif_skill_map_agents_merge,
then refresh and runtime reload.
```

Desktop extra (only if the plan has a desktop slot):

```text
List desktop workers, then map this desktop skill to worker ids
<…> with yaaif_desktop_skill_mapping_set.
```

**How you know it worked:** `yaaif_skill_tools_check` passed. Skill enabled and mapped. Admin UI runtime is **loaded** (not stale). Agent **Linked Tools** shows the imported names.

**If something looks wrong**

| You see | What to do |
| --- | --- |
| Tools check failed | Use catalog names; do not “fix” by inventing aliases. |
| Chat cannot trigger the graph | Missing list/trigger tools, or chat agent not an allowed caller. |
| Old instructions in chat | Ask the plugin to `yaaif_skill_runtime_reload`; confirm on `Skills` (`/admin/skills`). |
| Other skills disappeared from the agent | Mapping used replace instead of merge. Re-merge the missing ids. |

### 7) Apply, evidence, publish, activate

The plugin can preview and apply sync. You still confirm the diff.

```text
Preview catalog sync to_objects for this spec_id. Show what would
change. Do not apply yet.
```

If the diff is what you want:

```text
Apply sync to_objects with the current expected_version.
Do not adopt from_objects.
```

Then either stay in the IDE:

```text
Record passing evidence for every must requirement after I confirm
the smoke-test. Refresh readiness. If blockers are clear, publish
and transition to active. Stop if evidence is missing.
```

or finish in Admin UI (often clearer): **Apply to catalog** → **Verify** → **Mark passed** → **Publish** → **Activate**. Full button notes: [Create catalog objects from a Scenario](./create-from-scenario.md) §7 and [Scenarios](./scenarios.md).

**Adopt** (`from_objects`) only when you *want* live edits to overwrite the Scenario. Never as the default “we just created things” finish.

**How you know it worked:** Readiness “Ready to activate” or status `active`. Coverage is no longer 0%. `yaaif_plan_verify` (if you used a plan) matches expected names.

---

## What you still do in Admin UI

The IDE does not replace these operator actions:

| Task | Where |
| --- | --- |
| Store and rotate secrets | `Credentials` (`/admin/credentials`) |
| Draw or tweak the canvas visually | `Workflow Designer` (`/admin/workflow-designer`) |
| Decide a paused HITL task | `Approvals` (`/admin/approvals`) — not `/yaaif-ops` |
| Watch a conversation | `LLM Sessions` (`/admin/llm-sessions`) → Third Eye — [how-to](./llm-sessions-and-third-eye.md) |
| Confirm inventory | `Control Center` (`/admin/control-center`) |
| Click Apply / Publish / Activate if you prefer buttons | `Scenarios` (`/admin/scenarios`) |

## Smoke-test

1. Ask the plugin: *Catalog overview. Confirm agents, skill, MCP tools, and workflow names from the plan.*
2. Optional: *`yaaif_plan_verify` with the expected names from the plan.*
3. Chat as a user to **Invoice chat** with a real invoice number.
4. If ambient is in scope: trigger-test or `yaaif_ambient_test_trigger`, then `Workflow Runs` (`/admin/workflow-runs`). How-to: [Workflow Runs and ambient diagnostics](./workflow-runs.md).
5. Complete one approval in `Approvals` (`/admin/approvals`) if the graph pauses.
6. Open Third Eye on `LLM Sessions` (`/admin/llm-sessions`). You want the skill, real tool names, and credential profile — not `unknown tool` or `profile_not_ready`. How-to: [LLM Sessions, Third Eye, and consent](./llm-sessions-and-third-eye.md).

If something failed, `/yaaif-ops` with the session or run id is **read-only**. Fix skills/MCP in a new builder turn; do not ask ops tools to approve or retry.

## Interrupted sessions

If Cursor / Codex / Claude stopped mid-plan:

```text
Resume the plan execution. Use collected ids. Do not recreate
objects that already succeeded. Show next_step and blockers.
```

The plugin should call `yaaif_plan_execution_resume`. If you lost the `spec_id`, ask it to `yaaif_agent_spec_list` with the slug.

## End-to-end checklist

**Prep**

- [ ] Plugin installed; new session; correct profile
- [ ] `/yaaif-login` (or IDE equivalent) and `/yaaif-doctor` healthy
- [ ] `yaaif_whoami` shows the right user and tenant
- [ ] Catalog overview checked for reuse

**Plan or Open in IDE**

- [ ] Path A: plan file reviewed, optional dry-run, then explicit **approve**
- [ ] Path B: opened from the Scenario; same `spec_id` kept
- [ ] One Scenario; no duplicate slug

**Creates (all with `spec_id` + `slot_key`)**

- [ ] MCP linked or deploy `running`; tool names listed
- [ ] Secret stored in Admin UI; profile name only in the skill
- [ ] API key bound only if the MCP calls platform APIs
- [ ] Chat / workflow / desktop agents correct **type**
- [ ] HITL strategy published; workflow Approval node uses it
- [ ] Chat agent allowed to trigger the graph
- [ ] Skill tools check passed; list + trigger tools if chat starts ambient
- [ ] Map merge; runtime reload

**Finish**

- [ ] Sync preview `to_objects`, then apply (not adopt)
- [ ] Must evidence passed; published; activated
- [ ] Smoke-test chat and/or workflow; Third Eye clean

## Common mistakes

| What went wrong | What you will notice | What to do instead |
| --- | --- | --- |
| Created objects before approving the plan | Surprise agents in the tenant | Stop; attach to a Scenario or disable extras |
| Second Scenario for the same slug | Two specs, split slots | Reuse the first `spec_id` |
| Forgot `spec_id` + `slot_key` | Architecture stays Unmapped | Bind or recreate from the slot |
| Invented tool names | Tools check / runtime failure | List catalog names first |
| Pasted secrets into chat | Keys in the transcript | Rotate; put values in Credentials only |
| Skills before MCP | Empty or fake `tools:` | MCP import, then skill |
| Replace instead of merge | Other skills fall off the agent | `yaaif_skill_map_agents_merge` |
| Adopt after create | Spec overwritten by half-built live objects | Apply `to_objects` |
| Used `/yaaif-ops` to “approve it” | Plugin refuses or you look for a button that is not there | `Approvals` (`/admin/approvals`) |
| Wrong IDE profile / tenant | Objects in the sandbox you did not mean | Doctor + whoami before every session |
| Built a Harness Agent | Wrong catalog | Scenario workflow slot + ambient graph |
| Bounced to Admin UI mid-handoff | Two people editing one spec, `409` | Stay in the IDE until the create finishes |

## Copy-paste prompt pack

Replace `<PASTE>` with the `spec_id` from the plugin.

**Full plan**

```text
/yaaif-plan
Controllers paste an invoice number in chat. Chat validates via MCP,
then triggers ambient clearance with a finance approver. Scenario first.
Bind every object. Prefer reuse. No invented tools. No secrets in skills.
```

**Continue a spec**

```text
/yaaif-scenario
This spec_id is <PASTE>. Show coverage and unmapped slots.
Fill only unmapped slots in dependency order: MCP, agents, workflow, skill.
Stop after each object and wait for me.
```

**Sync**

```text
Preview to_objects for spec_id <PASTE>, then apply only if I approve the diff.
Do not from_objects / adopt.
```

## Related pages

- [Maintain and improve Scenarios from an AI IDE](./maintain-from-ide.md) — day-2 skill / MCP / workflow updates
- [Create catalog objects from a Scenario](./create-from-scenario.md) — Admin UI walkthrough
- [MCP deployments](./mcp-deployments.md) — Deploy MCP Server in Admin UI
- [Getting Started](./getting-started.md) — first-day tenant checklist
- [Scenarios](./scenarios.md) — slots, Apply, Publish
- [Manage operations from an AI IDE](./operate-from-ide.md) — read-only run / session triage
- [Cursor Plugin](./cursor-plugin.md) / [Codex Plugin](./codex-plugin.md) / [Claude Code Plugin](./claude-plugin.md) — install and doctor
- [Core Workflows](./core-workflows.md) — short recipes
- [Troubleshooting](./troubleshooting.md) — platform connectivity
