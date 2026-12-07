---
title: "Maintain and improve Scenarios from an AI IDE"
---

# Maintain and improve Scenarios from an AI IDE

> **2.x presentation:** This deep dive retains the detailed object, API, and operational guidance. Use [Product navigation and the current Admin UI](./product-navigation.md) for the latest layout. Current sanitized screenshots replace relevant legacy captures; outdated images containing tenant data are not carried forward.

This is the end-user how-to for **day-2 work** on an **existing** Scenario from **Cursor**, **Codex**, or **Claude Code**: update skills, MCP tools, workflows, and then keep the Scenario in sync with the live catalog.

Not this page:

| You want | Use |
| --- | --- |
| First-time create of a use case | [Create catalog objects from an AI IDE](./create-from-scenario-ide.md) |
| Admin UI wizard + Apply / Publish | [Create catalog objects from a Scenario](./create-from-scenario.md) |
| Why a failed run happened (read-only) | [Manage operations from an AI IDE](./operate-from-ide.md) |

Install and login: [Cursor Plugin](./cursor-plugin.md), [Codex Plugin](./codex-plugin.md), [Claude Code Plugin](./claude-plugin.md).

Screenshots below are from an **example tenant**. Names on cards are sample catalog objects, not platform defaults.

## Who this is for

- A Scenario already exists (`spec_id` / slug). Coverage is not 0%.
- You need to **improve** a skill, **add or refresh MCP tools**, **change a graph**, or **bind a missing slot**
- Admin UI **Open in IDE** landed you in Cursor / Codex / Claude Code with a `spec_id` or `skill_id` / `workflow_id`

If there is no Scenario yet, stop and use `/yaaif-plan`. Do not create unbound skills or workflows “to try an idea.”

## Ground rules

- Every create or bind includes **`spec_id` + `slot_key`**. Do not invent a second spec for the same slug.
- Writes need the loaded **`expected_version`**. On **409**, reload and merge — do not overwrite blindly.
- Prefer **reuse** (bind an existing agent / skill / MCP / workflow) over a new object.
- **Never invent tool names.** Discover with `yaaif_mcp_tools_list` / `/yaaif-platform-tools`, then `yaaif_skill_tools_check`.
- Chat→ambient skills still need `list_ambient_workflows` and `trigger_ambient_workflow`.
- Secrets stay on the **MCP credential profile** (`Credentials` (`/admin/credentials`)). Never `credentials.yaml` in a skill pack.
- Skill-file edits are **drift** on the Scenario until you **explicitly Adopt**. Do not finish a skill tweak with `from_objects` by default.
- Live update/delete of bound agents, workflows, and MCP servers is observe-by-default (drift is recorded). Do not ask to flip the tenant to `require`.

---

## Which IDE you are in

| What you want | Cursor | Codex | Claude Code |
| --- | --- | --- | --- |
| Sign in / tenant | `/yaaif-login` | `yaaif-auth` | `/yaaif-platform:yaaif-auth` |
| Health check | `/yaaif-doctor` | `yaaif-doctor` | `/yaaif-platform:yaaif-doctor` |
| Load / edit the Scenario | `/yaaif-scenario` | `yaaif-scenario` | `/yaaif-platform:yaaif-scenario` |
| Preview then apply spec ↔ catalog | `/yaaif-sync-scenario` | `yaaif-sync-scenario` | `/yaaif-platform:yaaif-sync-scenario` |
| Improve one skill | `/yaaif-new-skill` | `yaaif-create-skill` | `/yaaif-platform:yaaif-create-skill` |
| Link, deploy, or refresh MCP | `/yaaif-new-mcp` | `yaaif-create-mcp` | `/yaaif-platform:yaaif-create-mcp` |
| Change an ambient graph | `/yaaif-new-workflow` | `yaaif-create-ambient` | `/yaaif-platform:yaaif-create-ambient` |
| Real tool names | `/yaaif-platform-tools` | `yaaif-platform-tools` | `/yaaif-platform:yaaif-platform-tools` |
| Failed run (read-only) | `/yaaif-ops` | `yaaif-ops-support` | `/yaaif-platform:yaaif-ops-support` |

The rest of this page uses **Cursor slash names**.

---

## 1) Open the existing Scenario

**From Admin UI:** `Scenarios` (`/admin/scenarios`) → open the spec → **Open in IDE**.

![Current 2.x Scenarios catalog; customer content is masked](./images/admin-ui/02-scenarios-catalog.png)

**Stay in the IDE.** Do not open `/admin/scenarios/{id}` for the same edit.

**From a chat that already knows the slug:**

```text
/yaaif-scenario

Load spec_id <PASTE> (or slug <slug>).
Show name, version, expected_version, status, mapped vs drifted slots,
readiness blockers, and workflow_design.
Do not create a second spec.
```

**Open in IDE** on `Skills` (`/admin/skills`), `Agents` (`/admin/agents`), or `Workflows` (`/admin/workflows`) carries `skill_id` / `agent_id` / `workflow_id`. If that object is already bound, keep the same `spec_id`.

Doctor: `/yaaif-doctor` until `ready: true`. Skill edits need healthy **`local_tools`**.

---

## 2) Decide Apply vs Adopt before you write

| Direction | When | Tools |
| --- | --- | --- |
| **Apply** (`to_objects`) | The Scenario (names, `workflow_design`) should win | `/yaaif-sync-scenario` → preview `to_objects` → apply |
| **Adopt** (`from_objects`) | You *want* live catalog edits to overwrite the Scenario | Preview `from_objects` → apply. Explicit only |

Always **preview** and confirm the diff. Skill pack files are **not** overwritten by Apply.

```text
/yaaif-sync-scenario

Preview catalog sync to_objects for this spec_id.
Show what would change. Do not apply yet.
```

---

## 3) Improve a skill

When the prompt already has `skill_id`, maintain **that** pack. Do not create a second skill with the same id.

```text
/yaaif-new-skill

skill_id <PASTE> spec_id <PASTE> slot_key <PASTE>
Update the instructions so the agent asks for <field> before calling tools.
Use only registered MCP tool names. Run yaaif_skill_tools_check.
Merge-map if the agent mapping changed. Refresh and runtime reload.
Do not adopt the Scenario from_objects when you finish.
```

What the plugin should do:

1. `yaaif_skill_get` / file tree / read
2. Edit via `yaaif_skill_edit_section` / `yaaif_skill_update_module_files` / `yaaif_skill_develop`
3. `yaaif_skill_tools_check` then `yaaif_skill_validate_module`
4. `yaaif_skill_map_agents_merge` (never replace unless you intend to wipe mappings)
5. `yaaif_skill_refresh` then `yaaif_skill_runtime_reload`

**How you know it worked:** Tools check passed. `Skills` (`/admin/skills`) runtime is **loaded**. Next chat turn uses the new text (old Third Eye slices stay as recorded).

**If something looks wrong**

| You see | What to do |
| --- | --- |
| Tools check failed | Catalog names only — no invented aliases |
| Old instructions in chat | Runtime reload; confirm loaded on Skills |
| Other skills vanished from the agent | Mapping used replace. Re-merge the missing ids |
| Scenario shows drift after a skill edit | Expected. Adopt only if you want the spec to take those files |

---

## 4) Improve MCP (tools, deploy, refresh)

Preflight first: `yaaif_deployment_settings_status`. How-to for the Admin UI: [MCP Deployments](./mcp-deployments.md).

**Refresh an already-running server** (new tools on the same URL):

```text
/yaaif-new-mcp

Refresh MCP server <server-id or name> bound to spec_id <PASTE>
slot_key <mcp-slot>. Import tools. List the exact tool names.
Do not invent names. Do not put secrets in SKILL.md.
```

**Redeploy a managed image** (day-2):

```text
Update the deployment, then redeploy.
Poll phase until running. Show logs if it fails.
Keep spec_id <PASTE> slot_key <PASTE>.
```

Plugin tools: `yaaif_mcp_deployment_update` → `yaaif_mcp_deployment_redeploy` → `yaaif_mcp_deployment_status` / `yaaif_mcp_deployment_logs`. Then `yaaif_mcp_tools_list`.

**Add a new MCP slot** (new system): same as create — `/yaaif-new-mcp` with `spec_id` + a **new** `slot_key`. Do not reuse another use case’s slot.

If the MCP calls platform APIs, bind a tenant **API key** (`yaaif_api_key_create` + `yaaif_api_key_bind_deployment`). Never S2S, desktop connection keys, or AI-gateway keys.

After new tool names exist, update the skill `tools:` list (section 3) and any workflow `tool_call` steps (section 5).

---

## 5) Improve a workflow

When the prompt has `workflow_id`, **update that graph**. Do not create a second workflow with the same id.

```text
/yaaif-new-workflow

workflow_id <PASTE> spec_id <PASTE> slot_key <PASTE>
Add a tool_call step after <node> using only catalog tool <name>.
Keep the published HITL strategy on the Approval node.
Preview sync to_objects. Do not apply until I confirm.
Do not fire Test Trigger unless I say so.
```

Edit `workflow_design` on the Scenario, then **Apply** (`to_objects`) so the live graph matches. Drawing on the canvas in Admin UI without Apply leaves **drift** — Adopt only if live should win.

HITL: publish the strategy first (`yaaif_approval_strategy_publish`). Point the Approval node at that strategy. Do not invent a one-off policy in the node.

**Test Trigger** / `yaaif_ambient_test_trigger` is a mutation. Ask for it only when you are ready. Watch the row on `Workflow Runs` (`/admin/workflow-runs`). How-to: [Workflow Runs and ambient diagnostics](./workflow-runs.md).

---

## 6) Agents, mappings, desktop

```text
Show agents bound to this spec_id. If a slot is unmapped, bind the
existing agent or create one with spec_id + slot_key.
Merge-map skills. Do not replace mappings.
```

Desktop skills: `yaaif_desktop_workers_list` then `yaaif_desktop_skill_mapping_set`. Confirm heartbeat on `Workers` (`/admin/workers`). Runs: [Desktop Runs, workers, and session correlation](./desktop-runs.md).

---

## 7) Finish: coverage, evidence, publish

```text
Preview sync to_objects. If I approve, apply with expected_version.
Refresh readiness and coverage. List remaining blockers.
Record passing evidence only after I confirm the smoke-test.
Publish and activate only if must evidence is present.
```

Or finish with buttons on `Scenarios` (`/admin/scenarios`): **Apply to catalog** → **Verify** → **Mark passed** → **Publish** → **Activate**.

**How you know it worked:** Coverage up, readiness “Ready to activate” or status `active`, `yaaif_plan_verify` (if you kept a plan) matches names.

---

## 8) Smoke-test, then ops if it fails

1. `yaaif_catalog_overview` — names match the spec.
2. Chat the real phrase. Confirm the **new** request in `LLM Sessions` (`/admin/llm-sessions`) Third Eye (skill, tools, credential). How-to: [LLM Sessions, Third Eye, and consent](./llm-sessions-and-third-eye.md).
3. Ambient: one test trigger → `Workflow Runs` (`/admin/workflow-runs`).
4. HITL: one decide on `Approvals` (`/admin/approvals`) **Inbox**.
5. If it failed: `/yaaif-ops` with the id — **read-only**. Fix skills/MCP/graph in a **new builder turn** (this page). Do not ask ops tools to retry or approve.

How-to: [Manage operations from an AI IDE](./operate-from-ide.md).

---

## Daily maintain loop

1. `/yaaif-login` → `/yaaif-doctor`.
2. `/yaaif-scenario` with `spec_id` — coverage, drift, blockers.
3. One change: skill **or** MCP **or** graph (not all three in one un-reviewed apply).
4. Preview sync. Apply or Adopt **on purpose**.
5. Reload skills / wait MCP `running` / confirm workflow version.
6. Smoke-test. Record evidence. Publish if you intend a release.

---

## What you still do in Admin UI

| Task | Where |
| --- | --- |
| Store / rotate secrets | `Credentials` (`/admin/credentials`) |
| Visual canvas tweak | `Workflow Designer` (`/admin/workflow-designer`) — then Adopt or re-Apply |
| HITL decide | `Approvals` (`/admin/approvals`) **Inbox** |
| Consent for transcripts | Approvals → **Consent** |
| Apply / Publish / Activate buttons | `Scenarios` (`/admin/scenarios`) |

---

## If something looks wrong

| You see | What to do |
| --- | --- |
| **409** / version conflict | Reload spec; merge; send the new `expected_version` |
| Two specs for one slug | Stop. Use the first `spec_id` |
| Plugin created a new skill/workflow | You omitted `skill_id` / `workflow_id`. Load the existing id |
| Apply did not change SKILL.md | Expected. Edit the skill pack, then reload |
| Live graph ≠ Scenario | Preview; **Apply** if spec wins, **Adopt** if live wins |
| `unknown tool` in Third Eye | Tools check + catalog names; reload skill |
| Doctor `local_tools` red | Skill validate/draft will be weak; fix doctor first |
| Tenant policy `require` 409 on live edit | Apply/Adopt through the spec; do not ask to flip policy |

---

## Related pages

- [Create catalog objects from an AI IDE](./create-from-scenario-ide.md) — first install
- [Create catalog objects from a Scenario](./create-from-scenario.md) — Admin UI
- [Scenarios](./scenarios.md) · [Skills](./skills.md) · [MCP](./mcp.md) · [MCP Deployments](./mcp-deployments.md) · [Workflows](./workflows.md)
- [Manage operations from an AI IDE](./operate-from-ide.md)
- [Cursor Plugin](./cursor-plugin.md) · [Codex Plugin](./codex-plugin.md) · [Claude Code Plugin](./claude-plugin.md)
