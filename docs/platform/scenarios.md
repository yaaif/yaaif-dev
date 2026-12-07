---
title: "Scenarios"
---

# Scenarios

> **2.x presentation:** This deep dive retains the detailed object, API, and operational guidance. Use [Product navigation and the current Admin UI](./product-navigation.md) for the latest layout. Current sanitized screenshots replace relevant legacy captures; outdated images containing tenant data are not carried forward.

Route: `Scenarios` (`/admin/scenarios`) (`/admin/specs` is a legacy alias). Permissions: `agent.specs.read` / `agent.specs.write`.

A Scenario (Agent Spec) is the tenant-scoped system of record for a business use case. Bound catalog objects — agents, ambient agents, workflows, MCP servers, approval strategies, and skills — attach to its architecture **slots**. Prefer creating those objects with `spec_id` + `slot_key` (Admin UI **Open in IDE**, or Cursor/Codex tools) so they stay attached. Do not invent unbound agents or workflows when a Scenario already owns the use case.

API, Kafka KPIs, and `sync-to-objects`: [Agent Specs](../reference/agent-specs.md).

Short path: [Create catalog objects from a Scenario](./create-from-scenario.md) (Admin UI) or [Create catalog objects from an AI IDE](./create-from-scenario-ide.md) (Cursor / Codex / Claude Code). Day-2 updates: [Maintain and improve Scenarios from an AI IDE](./maintain-from-ide.md). Recipes: [Core Workflows](./core-workflows.md). Related catalogs: [Agents](./agents.md), [Skills](./skills.md), [MCP](./mcp.md), [MCP deployments](./mcp-deployments.md), [Workflows](./workflows.md).

## Object model

- **Identity:** name, slug, outcome, lifecycle status (draft, implementing, active), revision and published version.
- **Segments:** brief, requirements, `workflow_design` (bound ambient graphs), architecture, skill chapters, acceptance, and others. Unused segments stay `n_a`.
- **Slots:** kind + `slot_key` + expected name + optional binding (`entity_id`). Coverage is mapped slots / total slots.
- **Sync:** Admin UI **Apply to catalog** writes the Scenario onto bound objects (`to_objects`). **Adopt live catalog** is the explicit reverse (`from_objects`) when you want live drift to overwrite Scenario-owned names or graphs. There is no Bind button on the architecture tree. Live update/delete of bound agents, ambient agents, workflows, and MCP servers follows tenant policy (`observe` default allows and records drift; `warn` adds a header; `require` returns 409). Do not flip a tenant to `require` until Apply/Adopt is in regular use. Skill pack files stay writable.

## Catalog (`/admin/scenarios`)

![Current 2.x Scenarios catalog; customer content is masked](./images/admin-ui/02-scenarios-catalog.png)
Metric tiles: Tenant Total, Active, In progress (draft + implementing), Slot coverage %.

| Action | What it does |
| --- | --- |
| Search | Filter by name, slug, or outcome |
| Clear | Reset search |
| Refresh | Reload the page from the API |
| Table / Cards | Switch catalog layout |
| Pagination | Page size, previous, next |
| Create scenario | Opens the four-step wizard |
| Open row or card | Opens `/admin/scenarios/{specID}` detail |

Each row shows name, slug, outcome, coverage bar, lifecycle status, and updated time.

## Create scenario wizard

Four steps: **Intent → Requirements → Architecture → Review**. Footer: Cancel, Back, Continue / Create scenario.

1. **Intent** — Name, slug (auto from name), outcome.
2. **Requirements** — REQ key, title, acceptance criteria; **Add requirement**.
3. **Architecture** — Slot key, kind (agent, ambient agent, workflow, skill, MCP server, approval strategy, and related kinds), expected name; **Add slot**.
4. **Review** — Summary, then **Create scenario**.

After create, open the spec and continue from slots or **Open in IDE** rather than creating catalog objects in isolation.

## Detail side panel

Header badges: status, revision, version, slug, source, Scenario-driven. **Open in IDE** offers Cursor, Codex, or Claude Code with the current `spec_id`.

Readiness strip (write):

| Action | What it does |
| --- | --- |
| Apply to catalog | Spec → catalog (`to_objects`). Review the diff, then **Apply reviewed changes**. |
| Adopt live catalog | Catalog → spec (`from_objects`). Overwrites Scenario-owned names and graphs. Use only to take live drift. |
| Publish | Publish a version (see History for channel and bump). |
| Activate | Move the spec to the active lifecycle when blockers are clear. |
| Delete scenario | Footer action for empty scenarios only (no current bindings, not active). Confirms, then removes the Scenario and planned slots. Does not delete catalog objects. |

Summary tiles: Slots, Mapped, Coverage (plus drift), Skills. A blocker list appears when publish or activate cannot proceed.

### Overview

- Scenario brief and story (journey map, storyboard, flow and architecture diagrams).
- **Edit brief** / **Done**, **Save draft**.
- Search skill chapters.

### Requirements

- REQ editors: title, statement, acceptance criteria.
- **Save requirement**.

### Architecture

Slots grouped by kind (Agent, Ambient agent, Workflow, Skill, MCP server, approval strategy, and others). Kind filter chips and search.

| Action | What it does |
| --- | --- |
| Edit expected name / notes | Change the slot handle without rewriting the live entity |
| Save slot | Persist slot metadata |
| Open bound entity | Jump to the live catalog object when mapped |
| Unmapped | Slot has no `entity_id` yet — create from IDE with this `slot_key`, or leave until adopt |

There is no dedicated **Bind** control. Bindings appear after create/update tools pass `spec_id` + `slot_key`, or after **Adopt mapped** on History.

### Verify

Conflict cards and must-requirement evidence.

| Action | What it does |
| --- | --- |
| Keep Scenario | Keep the spec-side value when live catalog drifted |
| Accept live | Accept the catalog value onto the spec |
| Merge | Combine when both sides changed |
| Mark passed | Record verification success |
| Record failure | Record verification failure with notes |

### Runtime

Read-only KPIs: sessions, tokens, ambient runs, tool quality, lifecycle stepper. Use this to see whether bound objects are carrying load; it is not a legal conformity view.

### History

Immutable releases, revision diff, semantic publish, catalog adoption, and every segment (including `workflow_design`).

| Action | What it does |
| --- | --- |
| Promote (RC) | Promote a release candidate |
| Restore draft | Restore a prior draft |
| Compare | Diff two revisions |
| Publish v / RC | Patch, minor, or major on Stable or Release candidate |
| Adopt mapped | Mark existing bindings as created from the spec and refresh architecture/traceability |
| Save section | Persist one segment (including `workflow_design`) |

## When to use a Scenario

- New multi-object use case (chat + ambient + MCP + HITL): create the Scenario first.
- Change an existing use case: edit the slot, then the bound entity.
- Isolated lab agent with no architecture: Agents catalog is enough; still prefer a Scenario if you will add workflows later.
