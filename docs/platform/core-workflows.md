---
title: "Core Workflows"
---

# Core Workflows

> **2.x presentation:** This deep dive retains the detailed object, API, and operational guidance. Use [Product navigation and the current Admin UI](./product-navigation.md) for the latest layout. Current sanitized screenshots replace relevant legacy captures; outdated images containing tenant data are not carried forward.

## 1) Build A Use Case From A Scenario

A Scenario is the system of record for a business use case. Bound catalog objects (agents, ambient agents, workflows, MCP servers, approval strategies, skills) are created from its slots and `workflow_design` segment. Changes start on the scenario slot; the bound entity is then updated. New objects stay attached when created with `spec_id` + `slot_key`. Admin UI create path: [Create catalog objects from a Scenario](./create-from-scenario.md). Cursor / Codex / Claude Code: [Create catalog objects from an AI IDE](./create-from-scenario-ide.md). Day-2 updates: [Maintain and improve Scenarios from an AI IDE](./maintain-from-ide.md).

![Current 2.x Scenarios catalog; customer content is masked](./images/admin-ui/02-scenarios-catalog.png)
API and sync details: [Agent Specs](../reference/agent-specs.md).

Illustration (not a platform default): category managers raise a sealed RFP, score vendor PDFs, approve a finalist, and write the awarded vendor back to SAP. A downstream email/PR-to-PO workflow can consume those vendors.

1. Open `Scenarios` (`/admin/scenarios`) and create or open the spec. Full function list: [Scenarios](./scenarios.md).
2. Fill the brief and `workflow_design` segment. Coverage and skill chapters appear on the overview as the architecture fills in.
3. On the architecture tree, bind or create slots for chat agents, ambient agents, workflows, MCP servers, approval strategies, and skills. Prefer **Open in Cursor / Codex / Claude Code** so builders continue from the scenario rather than inventing objects in isolation. Map: [Architecture](./architecture.md). Build objects: [Agents](./agents.md), [Workflows](./workflows.md), [Skills](./skills.md), [MCP](./mcp.md).
4. Open the bound graph from `Workflows` (`/admin/workflows`) → **Designer**. Author steps, set **Signal rules** (dedupe / cooldown), and attach a **Schedules** trigger if the graph must start without a chat. How-to: [Workflows](./workflows.md).

5. Author skill files in `Advanced Skills` (`/admin/advanced-skills`), publish to the team library, then reload agent memory from `Skills` (`/admin/skills`). Full function list: [Skills](./skills.md).
6. Validate in `Control Center` (`/admin/control-center`) (inventory, Agent Ops, guardrail pulse) and open Third Eye from a `LLM Sessions` (`/admin/llm-sessions`) row for that use case. How-to: [LLM Sessions, Third Eye, and consent](./llm-sessions-and-third-eye.md).

## 2) Manage Users And Roles

Full how-tos: [User Management](./user-management.md), [Role Management](./role-management.md), [User Audit](./user-audit.md).

### Create A User

1. Open `Users` (`/admin/user-management`).
2. Select **Create User**.
3. Enter name, email, and role.
4. Save and confirm the user appears in the list.
5. Assign the user to a team in `Teams` (`/admin/teams`) when token budgets or skill assignment are team-scoped. How-to: [Teams, token budgets, and usage](./teams-and-token-usage.md).

### Create teams, allocate budgets, check usage

1. Create a **root** team, then children, then add members (`member` / `manager`) on `Teams` (`/admin/teams`).
2. On `Token Budgets` (`/admin/token-budgets`), set the root **Monthly limit** and **Soft %**. Redistribute children or drag **% of root** sliders, then **Apply allocations**.
3. After traffic runs, open `Token Usage` (`/admin/token-usage`) (window + team filter) and Control Center **Token Budget Burn**.

Full screenshots: [Teams, token budgets, and usage](./teams-and-token-usage.md).

### Review Guardrails

1. Open `Guardrails` (`/admin/guardrails`) and confirm a **Default** policy covers agents (explicit or fallback).
2. Runtime: start in **Shadow**, then **Blocking** after Dry Run.
3. Walk Input → Processing → Output, then **Run Dry Run** on a jailbreak and a normal prompt.

How-to with screenshots: [Guardrails](./guardrails.md).

### Create A Custom Role

1. Open `Roles` (`/admin/role-management`).

2. Select **Create Role**.
3. Add only required permissions.
4. Assign that role to users in `Users` (`/admin/user-management`).

Example role profile:

- Role name: `PLANT_OPERATOR`
- Core permissions: user read, agent read, skill read, consent read

## 3) Create And Configure An Agent

Prefer creating the agent from a `Scenario` (`/admin/scenarios`) slot so it stays bound. Use `Agents` (`/admin/agents`) to inspect or adjust the live catalog object (chat, ambient, or desktop): model, guardrails, skill IDs, and mappings.

Full function list: [Agents](./agents.md).

## 4) Manage Skills

Skills are playbooks agents load at runtime: instructions, tool bindings, and optional ABAC. The catalog distinguishes **definition** (enabled) from **runtime** (loaded in agent memory). Publish from Advanced Skills, then **Reload agent memory**. Frontmatter `tools` must be real registered MCP names.

Full function list (catalog, Advanced, Graph, Benchmark): [Skills](./skills.md).

## 5) Register MCP Servers, Hosts, And Credentials

Outbound MCP servers (`MCP Registry` (`/admin/capabilities`)) and inbound hosts (`MCP Hosts` (`/admin/mcp-hosts`)) are different pages. Test the connection before save. Bind OpenBao profiles on the server so tools receive secrets by injection — do not copy keys into `SKILL.md`. Prefer creating the server from a Scenario MCP slot.

Activate models in `AI models` (`/admin/llm-models`) and issue downstream bearer keys in `AI Gateway` (`/admin/ai-gateway`) (not an MCP surface).

Full function list: [MCP](./mcp.md). Deploy an image: [MCP deployments](./mcp-deployments.md).

## 6) Operate Desktop Runtime (Desktop App + Control Plane + Worker)

### Provision And Register

1. Open `Workers` (`/admin/workers`).
2. Provision or rotate a desktop worker connection key.
3. Register from `desktop-app` (or daemon API) using control-plane base URL, tenant ID, and key.
4. Confirm worker appears online with fresh heartbeat.

### Enqueue And Monitor Desktop Runs

1. Open `Desktop Runs` (`/admin/desktop-runs`). How-to: [Desktop Runs, workers, and session correlation](./desktop-runs.md).
2. Enqueue a run and optionally target a worker.
3. Track lifecycle (`queued`, `running`, `completed`, `failed`).
4. Open run details to inspect events, failure reason, and routing metadata.
5. Open the related session in `LLM Sessions` (`/admin/llm-sessions`) and use Third Eye when a desktop A2A hop needs layer correlation. How-to: [LLM Sessions, Third Eye, and consent](./llm-sessions-and-third-eye.md).

### Validate Routing And Capacity

- Use `Workers` (`/admin/workers`) to verify agent-to-worker mappings.
- Use `Control Center` (`/admin/control-center`) and `About` (`/admin/about`) to confirm `control-plane-service` and worker liveness.
- Use `Token Usage` (`/admin/token-usage`), `Token Budgets` (`/admin/token-budgets`), and `Credit Usage` (`/admin/credit-usage`) for workload cost and volume trends. How-to: [Teams, token budgets, and usage](./teams-and-token-usage.md).

## 7) Validate End-To-End

After any config change:

1. Re-check `Control Center` (`/admin/control-center`) inventory, Agent Ops, Token Budget Burn, and Guardrail Policy Enforcement.
2. Re-check `About` (`/admin/about`) service/version matrix.
3. Confirm no unexpected guardrail or consent blockers in:
   - `Guardrails` (`/admin/guardrails`)
   - `Approvals` (`/admin/approvals`)
4. For a conversation or ambient run, open `LLM Sessions` (`/admin/llm-sessions`) and use Third Eye (request overlay, guardrail tiles, layer correlation) instead of a raw log dump. How-to: [LLM Sessions, Third Eye, and consent](./llm-sessions-and-third-eye.md).
