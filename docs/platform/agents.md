---
title: "Agents"
---

# Agents

> **2.x presentation:** This deep dive retains the detailed object, API, and operational guidance. Use [Product navigation and the current Admin UI](./product-navigation.md) for the latest layout. Current sanitized screenshots replace relevant legacy captures; outdated images containing tenant data are not carried forward.

Route: `Agents` (`/admin/agents`). Related: `Harness Agents` (`/admin/harness-agents`), `Workers` (`/admin/workers`), `Desktop Runs` (`/admin/desktop-runs`), `Workflows` (`/admin/workflows`).

How chat, workflow, and desktop agents sit in the platform: [Architecture](./architecture.md).

Goal-driven workers that orchestrate skills and tools. Prefer creating an agent from a [Scenario](./scenarios.md) slot (`spec_id` + `slot_key`) so it stays on the architecture tree. Use this catalog to inspect and adjust the live object.

![Current 2.x Agents catalog; customer configuration is masked](./images/admin-ui/03-agents-catalog.png)
Full function list for skills and graphs: [Skills](./skills.md). Ambient graphs: [Workflows](./workflows.md).

## Object model

Three runtime types on this page (set on **Agent Properties**):

| Type | Badge | Typical work |
| --- | --- | --- |
| Skills (chat) | Chat agent | Conversational workers; skill mapping and goal prompt |
| Workflow (ambient) | Ambient | Long-running graphs; **Workflows** tab + `Workflow Designer` (`/admin/workflow-designer`) |
| Desktop | Desktop-agent | Skill-to-worker routing; **Desktop Workers** and **Scheduling** tabs |

Harness agents are a **separate** catalog (`/admin/harness-agents`), not a fourth type on this list.

Each agent has a model mapping, a guardrail policy (tenant default or explicit), and a skill allow-list (including “no skills allowed”). Optional skill-repo branch/commit pin freezes the pack revision the agent loads.

## Catalog (`/admin/agents`)

Tiles: enabled count, model-mapped, guardrail-mapped.

| Action | What it does |
| --- | --- |
| Search / paginate | `agents_q`, `agents_limit`, `agents_offset` |
| Table / Cards | Switch layout |
| Create Agent | Opens the create side panel (or `/admin/agents/{id}` after save) |
| Open row | Agent actions panel; optional jump to **Test Scenarios** |
| Filter by name | Isolate a Scenario’s workers from the rest of the tenant |

## Header actions (detail)

| Action | What it does |
| --- | --- |
| Save | Persist property and mapping edits |
| Refresh | Reload the agent from the API |
| Enable / disable | Toggle runtime availability |
| Delete | Remove the definition (permission gated) |
| Open in IDE / Create in IDE | Hand the agent (and `spec_id` when bound) to Cursor, Codex, or Claude Code |

## Detail tabs

### Agent Properties

Name, description, logo, enabled. **Agent type:** skills / workflow / desktop. Channel connectors (Teams, email, and others configured for the tenant).

### Runtime Config

- Model: fixed mapping or skill-optimal selection; LLM model picker from `AI models` (`/admin/llm-models`).
- Guardrail: inherit tenant default or map a named policy from `Guardrails` (`/admin/guardrails`). How-to: [Guardrails](./guardrails.md).
- Ambient runtime policy (workflow agents only).

### Prompt & Memory

Goal prompt. Skill-repo pin (branch and/or commit). Harness-style governance fields appear only when relevant.

### Skill Mapping

Search and filter the skill catalog. Link or unlink allowed skill IDs. An empty allow-list means no skills may run.

### Linked Tools

Read-only list of tools inherited from mapped skills. Search/filter. Change tool bindings on the skill, not here. See [MCP](./mcp.md).

### Teams

Assign the agent to hierarchical teams (edit mode). Team scope affects budgets and assignment. How-to: [Teams, token budgets, and usage](./teams-and-token-usage.md).

### Desktop Workers

Desktop agents only. Map skills to `Workers` (`/admin/workers`) and set routing. Operate executions on `Desktop Runs` (`/admin/desktop-runs`). How-to: [Desktop Runs, workers, and session correlation](./desktop-runs.md).

### Scheduling

Desktop agents only. Cron and schedule entries that enqueue desktop work.

### Workflows

Workflow (ambient) agents only. List associated ambient graphs; open Designer or the `Workflows` (`/admin/workflows`) catalog.

### Test Scenarios / Test Runs

Define test scenarios, run them, and inspect results (permission gated). This is agent-level test harness, not the Build → Scenarios catalog.

## Harness Agents (`/admin/harness-agents`)

Long-running reusable agents with goals, triggers, approvals, and learning memory.

- Create / edit / delete.
- Tabs: **Properties** (goal template, approval mode plan vs plan_step), **Triggers**, **Memory**.
- Export/import JSON. **Open in Harness Agent Designer** (`/admin/harness-agent-designer?agent_id=…`).
- Executions: `Harness Runs` (`/admin/harness-runs`).

Do not use a harness agent as a substitute for an ambient workflow graph when the Scenario slot kind is `workflow`.

## When to use this catalog

- Inspect model, guardrails, and skill counts for workers already bound to a Scenario.
- Change type only when the use case changed (chat vs ambient vs desktop); update the Scenario slot to match.
- Create unbound only for throwaway labs. Production use cases start on [Scenarios](./scenarios.md).
