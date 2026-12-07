---
title: "Agent Specs"
---

# Agent Specs

An **Agent Spec** (shown in Admin UI as a **Scenario**) is the tenant-scoped
system of record for an AI requirement.
It is not a single `agent_definitions` row, and it does not replace existing
plan concepts:

- Cursor local `~/.yaaif/cursor/plan-executions/` — resume checklist only
- `harness_plan_versions` / `planner_runs` — runtime execution plans
- Workspace `yaaif-plans/<slug>-plan.md` — authoring scratchpad

The markdown plan stays the scratchpad. The platform spec stores segments,
architecture slots, and live entity bindings.

## Segments

Every spec is created with identity, problem/outcome, actors, triggers,
workflow design, requirements, constraints, systems, architecture,
acceptance, benefits, risks, and traceability. Unused segments stay `n_a`.

`workflow_design` stores bound ambient workflow graphs (`payload.workflows[].workflow_graph`).
It is the canvas source when a new workflow is created for the spec or a bound
ambient agent (empty `workflow_graph` on create). Apply those graphs onto live
workflows with **Apply to catalog** (`to_objects`). Capture a live graph into
the spec only with an explicit **Adopt live catalog** (`from_objects`) or
`POST /api/agent-specs/:id/workflow-design/sync`.

`catalog_objects` stores snapshots of every bound catalog entity (name,
summary, and kind-specific details). Apply refreshes snapshots without changing
Scenario-owned names or graphs. Live edits of bound objects become drift until
you adopt them. Tenant policy (`observe` default, `warn`, `require`) also
gates live **update/delete** of bound agents, ambient agents, workflows, and
MCP servers via `CheckBoundMutation`. `observe` still allows the write and
records drift. `warn` allows it and sets `X-YAAIF-Scenario-Warning`.
`require` returns 409 so operators change the Scenario and apply
`to_objects` instead. Unbound objects and skill pack files stay writable.
Do not flip a tenant to `require` until Apply/Adopt is in regular use.

Spec-first write path (preview, then apply):

- **Apply** — `POST /api/agent-specs/:id/sync-to-objects` (preview) then
  `POST /api/agent-specs/:id/sync-apply` with `direction=to_objects`.
  Writes `workflow_design` graphs onto ambient workflows and slot
  `expected_name` onto agents / ambient agents / MCP servers. Skill pack files
  are not overwritten.
- **Adopt** — `POST /api/agent-specs/:id/sync-from-objects` (preview) then
  `sync-apply` with `direction=from_objects`. Explicit live catalog → spec
  (slot names, `catalog_objects`, `workflow_design`, architecture,
  traceability). Not a day-2 refresh.

Cursor: `yaaif_agent_spec_sync_to_objects` (apply) /
`yaaif_agent_spec_sync_from_objects` (adopt), or `/yaaif-sync-scenario`.

Architecture **slots** are first-class rows (`agent`, `skill`, `workflow`,
`mcp_server`, and related kinds). The Cursor plugin binds `slot_key → entity_id`
by passing `spec_id` + `slot_key` on create tools, or via `yaaif_agent_spec_bind`.
Those create paths store binding source `agent_spec` so the spec remains the
origin and maintenance handle.

`POST /api/agent-specs/:id/adopt-created` marks existing bindings as created
from the spec, verifies mapped slots, and rewrites architecture/traceability
as the spec-driven inventory.

`DELETE /api/agent-specs/:id?expected_version=N` removes an **empty** Scenario
(no current catalog bindings, not `active`, and not a required release
dependency of another Scenario). Bound catalog objects are never deleted.
Cursor: `yaaif_agent_spec_delete`.

## Metrics

`agent-spec-lifecycle` Kafka events register specs and bindings in ClickHouse
(`spec_registry`, `spec_binding_events`, `spec_entity_current`), including
`spec.deleted` when an empty Scenario is removed. Daily KPIs
land in shared `spec_metric_daily` (not a table per spec) from `token_usage`,
`flow_events`, and bound ambient runs.

To initialize KPIs from records that already exist before Kafka catch-up:

```bash
./scripts/telemetry/migrate.sh backfill-spec-kpis \
  --tenant-id c841f8a8-bd5c-4fef-812b-be529c35e6b0
```

Admin UI: **Build → Scenarios** (`/admin/scenarios`). **Open in IDE** offers
**Open in Cursor** (`cursor://…/prompt`), **Open in Codex**
(`codex://threads/new?prompt=…`), or **Open in Claude Code**
(`claude://code/new?q=…`) with the current scenario context (`/yaaif-scenario`,
`yaaif-scenario`, or `/yaaif-platform:yaaif-scenario` skill + `spec_id`) without
navigating away. Create and maintain via `yaaif_agent_spec_*`
(`update_segment`, `sync_to_objects` apply, `sync_from_objects` adopt,
`sync_workflow_design`, `adopt`, `publish`, `processing`, `delete`).

Chat commands (mapped to the default platform agent):

- `/spec-status`
- `/spec-performance slug=…`
- `/spec-benefits slug=…`
- `/spec-processing slug=…`
