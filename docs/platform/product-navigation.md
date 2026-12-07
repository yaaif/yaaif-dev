---
title: "Product navigation and Admin UI guide"
---

# Product navigation and Admin UI guide

This is the current **2.x** navigation and workflow reference. It was checked against the live 2.x interface. Screenshots are full-size **1920×1080** images with account identity and customer-specific content masked. The masked regions are intentional; the surrounding navigation, filters, actions, and status controls are the current UI.

Your visible pages depend on role, tenant membership, and enabled installation plugins. A page documented here can be hidden when its plugin is disabled or when you lack its read permission. Write actions require the corresponding write permission.

## 1. Workspace orientation

### Sidebar groups

| Group | Purpose |
| --- | --- |
| **Overview** | Tenant status and platform health |
| **Operate** | Inboxes, sessions, runs, durable jobs, and live operations |
| **Build** | Scenarios, agents, skills, automation, personas, and KPIs |
| **Runtime** | Workers, MCP connectivity, models, and model training/routing |
| **Knowledge** | Libraries, memory, files, and Context Store |
| **Policies & Configuration** | Safety, approvals, routing, secrets, integrations, and tenant settings |
| **People & Access** | Users, teams, roles, and access audit |
| **Insights & Usage** | Safety reports, telemetry, credits, tokens, and budgets |

Groups can be expanded or collapsed. Runtime, Policies & Configuration, People & Access, and Insights & Usage start collapsed on a first visit. Use the sidebar’s expand-all/collapse-all controls when exploring.

### Top bar and account controls

- **Back and page identity:** retain context while opening catalog records and side panels.
- **App:** opens the end-user chat app in a new tab.
- **Search…:** opens the command menu (**⌘K** on macOS, **Ctrl+K** on Windows/Linux). Use it for page jumps and available actions; pinned destinations can appear in the sidebar.
- **Notifications:** shows unread/read platform notifications.
- **Profile and tenant controls:** inspect account and tenant membership, switch the active tenant when more than one is available, open settings, or sign out.
- **Account/footer controls:** open Documentation, About, theme settings, and hide/show the navigation sidebar.

Always confirm the active tenant before creating or editing an object. Catalog counts, telemetry, approvals, and permissions are tenant-scoped.

## 2. Navigation map

### Overview

| Page | Route | Use it for |
| --- | --- | --- |
| Control Center | `/admin/control-center` | Inventory, execution KPIs, Agent Ops, budgets, guardrails, web activity, channel/model relationships, and service liveness |

### Operate

| Page | Route | Use it for |
| --- | --- | --- |
| Approvals | `/admin/approvals` | HITL tasks, safety reviews, access and memory consent, workflow decisions, and email reply reviews |
| LLM Sessions | `/admin/llm-sessions` | Conversation inventory, request traces, and Third Eye diagnostics |
| Workflow Runs | `/admin/workflow-runs` | Ambient execution history, failures, approvals, delivery, and step diagnostics |
| Runner Jobs | `/admin/operation-jobs` | Durable extraction, document manipulation, and Python sandbox jobs |
| Desktop Runs | `/admin/desktop-runs` | Desktop queue, execution status, retries, and skill-to-worker routing |
| Email Ops | `/admin/email-ops` | Failed agent handoffs and outbound reply retries |

### Build

| Page | Route | Use it for |
| --- | --- | --- |
| Scenarios | `/admin/scenarios` | Business blueprints and their bound platform objects |
| Personas | `/admin/personas` | End-user chat layouts over agents and optional Scenarios, with placed KPIs |
| Agents | `/admin/agents` | Chat, ambient, and desktop agent definitions and runtime mappings |
| Skills | `/admin/skills` | Playbooks, runtime state, tool bindings, classification, and user access |
| Workflows | `/admin/workflows` | Ambient graph inventory, mapped agents, approvals, and Designer/Runs actions |
| Triggers | `/admin/triggers` | Schedules, events, and webhooks across automation targets |
| KPI catalog | `/admin/kpi-catalog` | Metrics refreshed by ambient workflows and placed in experiences |

Secondary Build destinations:

- **Trigger patterns** — `/admin/workflow-patterns`; opened from Workflows to see when and how workflows start.
- **Workflow Designer** — `/admin/workflow-designer`; canvas-first graph editing, opened from a workflow action or Scenario slot.
- **Advanced Skills** — `/admin/advanced-skills`; file-tree and source editing.
- **Skill Graph** — `/admin/skill-graph`; hierarchy and relationships.
- **Skill Benchmarking** — `/admin/skill-benchmark`; production quality, token, cost, and revision comparisons.

### Runtime

| Page | Route | Use it for |
| --- | --- | --- |
| Workers | `/admin/workers` | Desktop and ambient fleet inventory, heartbeat, and controls |
| MCP Registry | `/admin/capabilities` | Installed MCP servers, tools, prompts, resources, validation, and per-tool policy |
| MCP Hosts | `/admin/mcp-hosts` | Inbound Claude, ChatGPT, and custom MCP clients, sessions, grants, and audit |
| AI models | `/admin/llm-models` | Model readiness, defaults, provider credentials, capabilities, cost, and clearance |
| AI Gateway | `/admin/ai-gateway` | Model aliases and bearer keys for downstream applications |
| Agent System One | `/admin/agent-slm` | Agent-specific System One snapshots, training, and shadow/enforce rollout |

MCP deployment management is available from the MCP Registry when the deployment plugin is enabled. Register an already-running server separately from deploying a container-backed server.

### Knowledge

| Page | Route | Use it for |
| --- | --- | --- |
| Libraries | `/admin/knowledge` | Shared document collections, platform sources, search, citations, and knowledge settings |
| Memory | `/admin/memory` | Episodic, procedural, semantic memory, context priority, and the Wiki workspace |
| Files | `/admin/files` | Registry attachments, extracted text, download, lifecycle, and grants |
| Context Store | `/admin/context-store` | Structured, graph, vector, blob, analytics, and CDC backend capabilities |
| Entity Catalog | `/admin/context-store/entities` | Persisted entity types and records |
| Entity Graph | `/admin/context-store/graph` | Interactive entity and relationship exploration |

The Context Store pages appear only when the Context Store installation plugin is active. Wiki-specific configuration and curation are covered in the [Wiki guide](./wiki-guide.md).

### Policies & Configuration

| Page | Route | Use it for |
| --- | --- | --- |
| Guardrails | `/admin/guardrails` | Runtime safety policies, chat harness defaults, and observation |
| Approval rules | `/admin/approval-strategy` | Strategies, stages, groups, delegations, runtime requests, and simulation |
| Email routing | `/admin/email-routing` | Mailbox-to-agent routes, fan-out filters, and route testing |
| Integrations | `/admin/integrations` | Teams, email channels, Lark/Slack where enabled, and IDE plugin installation |
| Credentials | `/admin/credentials` | OpenBao-backed secrets, rotation, and MCP profile bindings |
| API Keys | `/admin/api-keys` | Scoped keys for platform APIs |
| YAA\F Settings | `/admin/settings/yaaif-settings` | Tenant identity, deployment, runtime routing, connectors, and installation controls |

### People & Access

| Page | Route | Use it for |
| --- | --- | --- |
| User Management | `/admin/user-management` | User lifecycle, activation, and role assignment |
| Teams | `/admin/teams` | Hierarchical teams, membership, and assignment |
| Role Management | `/admin/role-management` | Central RBAC permission mapping |
| User Audit | `/admin/user-audit` | SOX access and control events; restricted to the built-in administrator role |

### Insights & Usage

| Page | Route | Use it for |
| --- | --- | --- |
| Guardrails Reports | `/admin/reports/guardrails` | Decision, redaction, and EU AI Act evidence rollups |
| Telemetry Ops | `/admin/telemetry` | ClickHouse inventory, retention, and archive automation |
| Credit Usage | `/admin/credit-usage` | Credit consumption, limits, and charge policy |
| Token Usage | `/admin/token-usage` | Consumption by agent, skill, tool, and user |
| Token Budgets | `/admin/token-budgets` | Root, team, and user ceilings and allocations |
| OpenCode Usage | `/admin/opencode/token-usage` | Coding activity and model consumption when OpenCode is enabled |

Documentation, About, Settings, Swag, and OpenCode are available from their respective account or integration controls rather than as primary Build/Operate destinations.

## 3. Control Center

Open `Control Center` (`/admin/control-center`) first for daily operations.

![Current Control Center; tenant execution leaders are masked](./images/admin-ui/01-control-center.png)

### Platform KPIs

- **Inventory** shows current catalog counts: users, active users, active agents, desktop workers, enabled skills, activated models, external MCP tools, and live services.
- **Execution** shows independent event counts for the selected range: requests, completions, failures, tool calls, and skill selections.
- Use **24h**, **3d**, **7d**, **30d**, **6mo**, or **1y** to change the execution window. Inventory remains a current catalog snapshot; execution is range-scoped.
- The execution snapshot timestamp tells you when the counters were calculated. Use **Refresh** before making operational decisions from stale data.

### Operations

Use the tabs to change the operations surface without leaving Control Center:

- **Agent Ops:** compare runs, tokens per run, cost, tool failures, cache, confidence, and regressions. Use minimum-sample controls before ranking low-volume agents. Export the current scorecard with **CSV**.
- **Token budgets:** inspect team allocation and burn; open Token Budgets to change ceilings.
- **Guardrails:** inspect blocks, escalations, and approval pressure; open Guardrails or Approvals for action.
- **Web:** inspect web activity available to your role.

### Relationship and health canvases

- **Channel to Model Canvas** traces channels → agents → skills → capabilities, with AI models supporting execution. Use it to understand the effective path before changing a mapping.
- **Service Liveness Graph** shows core services, ambient workers, MCP visibility, and connected desktop systems. Open the full graph when investigating down or stale components.

## 4. Build a use case

The recommended sequence is **Scenarios → Agents → Skills → Workflows → Personas**. This keeps business intent, runtime objects, and end-user presentation connected.

### 4.1 Scenarios

Open **Build → Scenarios**.

![Scenarios catalog; customer scenario content is masked](./images/admin-ui/02-scenarios-catalog.png)

1. Select **Create scenario** and define the business outcome, users, systems, constraints, and expected evidence.
2. Use **All**, **Active**, **Implementing**, and **Draft** to filter by lifecycle state.
3. Search by name, slug, or outcome; switch between **Table** and **Cards** without changing the underlying catalog.
4. Review revision, origin, update time, and completion/coverage indicators. Coverage is a blueprint completeness signal, not a runtime success rate.
5. Use the card/row arrow to open the Scenario side panel. Work from its architecture slots when creating or binding agents, ambient agents, workflows, MCP servers, approval strategies, and skills.
6. Keep bound changes associated with the Scenario and its slot. Avoid creating an unbound production agent when the object belongs to a Scenario.

Use **Open in IDE** where available to continue the Scenario in Cursor, Codex, or Claude Code. The IDE should update the same specification rather than inventing a parallel object model.

### 4.2 Agents

Open **Build → Agents**.

![Agents catalog; customer agent configuration is masked](./images/admin-ui/03-agents-catalog.png)

- Use **Scenario focus** to isolate objects belonging to the current blueprint.
- Search by name or description, group by **None**, **Scenario**, or **Team**, and switch **Table/Cards**.
- Review enabled state, runtime type, model, guardrail policy, skill count, harness inheritance, and Scenario/team badges.
- **Update models** performs the available bulk model-mapping action; review its scope before confirming.
- **Create Agent** opens the creation flow. **A2A Card** exposes the agent card; **Tests** opens its test surface.

Open an agent to configure its detail tabs:

| Tab | What to verify |
| --- | --- |
| Agent Properties | Name, description, logo, enabled state, runtime type, and channel connectors |
| Runtime Config | Fixed or skill-optimal model, guardrail inheritance/override, and ambient runtime policy |
| Prompt & Memory | Goal prompt, memory behavior, and skill-repository pin |
| Skill Mapping | Explicit skill allow-list; an empty list means no skills are allowed |
| Linked Tools | Read-only tools inherited from mapped skills; edit bindings on the skill |
| Teams | Assignment and budget scope |
| Desktop Workers | Desktop-only skill-to-worker routing |
| Scheduling | Desktop-only schedules |
| Workflows | Ambient-only associated graphs |
| Test Scenarios / Test Runs | Agent-level tests and results |

### 4.3 Skills

Open **Build → Skills**.

![Skills catalog; customer playbooks and tool bindings are masked](./images/admin-ui/06-skills.png)

- Review **Tenant Total**, **Enabled**, **User-Mapped**, and **Linked MCP Tools**.
- Filter by **Runtime** (Loaded, Not loaded, Stale), **Mapping** (Mapped, Unmapped), **Classification**, Scenario/team grouping, and search text.
- Distinguish definition state from runtime state: an enabled skill can still be stale or not loaded in agent memory.
- Open a skill to edit instructions, frontmatter, tool bindings, and access mapping. Tool names must refer to real registered MCP tools.
- Use **Skill Security** for the available security review workflow and **Bulk actions** for deliberate multi-skill operations.
- Use **Advanced** for Advanced Skills, Skill Graph, and Skill Benchmarking. After publishing skill changes, reload or synchronize the affected agent runtime before testing.

### 4.4 Workflows

Open **Build → Workflows**.

![Workflows catalog; customer workflow and mapped-agent details are masked](./images/admin-ui/05-workflows.png)

1. Use **Create workflow** or enter from a Scenario workflow slot.
2. Search by workflow, ambient agent, or mapped agent; filter status, sort results, and group by Scenario.
3. Select a row for **Overview**, **Signal rules**, and **Schedules** details.
4. Use **Designer** to edit the graph and **Runs** to inspect its execution history.
5. Review approval mode (**Auto-run** or **Required**), enabled state, and trigger/rule counts before activation.
6. Open **Trigger patterns** for a cross-tenant view of schedules, signals, events, webhooks, and workflow-to-workflow starts. Use **Triggers** for tenant-wide trigger management.

Test failure, approval, deduplication, and retry behavior with synthetic inputs. A workflow that is enabled with no trigger can still require a manual run or an upstream call.

### 4.5 Personas

Open **Build → Personas**.

![Personas catalog; customer persona details are masked](./images/admin-ui/04-personas.png)

- **New persona** creates an end-user view over an agent and optional Scenario.
- Configure the workspace identity, assigned agent, layout, and KPI placement. Give each role only the actions and metrics it needs.
- **Live/Off** filters and counters show whether the persona is enabled for end users.
- **Personas in chat** controls whether users receive assigned persona layouts. Turning a persona off is different from disabling the global persona experience.
- In chat, the persona selector shows the workspaces assigned to the signed-in user. Selecting one can change the agent, starter prompts, layout, and KPI panel.

Validate separation of duties with a non-administrator account. A read-only auditor persona should not inherit preparer or approver actions from the underlying agent.

## 5. Knowledge and model setup

### 5.1 Libraries

Open **Knowledge → Libraries**.

![Libraries workspace; customer collection details are masked](./images/admin-ui/07-libraries.png)

- **Your libraries:** create and manage collections, upload related documents, and configure access for people, teams, projects, and agents.
- **Platform sources:** inspect sources supplied by the platform separately from tenant-created collections.
- **Search:** test retrieval and citations before asking users to rely on the library in chat.
- **Settings:** manage available indexing, extraction, model, and knowledge behavior for the installation.

Start with a small synthetic document. Verify both positive access and a negative case where a user without a grant cannot retrieve or cite the content.

### 5.2 AI models

Open **Runtime → AI models**.

![AI models catalog; credential counts and custom endpoints are masked](./images/admin-ui/11-ai-models.png)

- **Enabled:** models with the credential they need, or models that need no credential.
- **Not activated:** enabled definitions that are not fully activated because required setup is incomplete.
- **Not enabled:** models not enabled for the tenant.
- Filter by vendor, capability, cost, classification, and search text. The default model remains at the top when sorting.
- **Add model** registers a provider/model configuration. Keep provider secrets in Credentials and verify the model’s data clearance before routing tenant content to it.

After changing the default, test both a simple chat and a tool-using turn. Model selection affects quality, cost, clearance, and which chat modes are practical.

## 6. Govern and operate

### 6.1 Guardrails

Open **Policies & Configuration → Guardrails**.

![Guardrails catalog with Policies, Harness, and Observe tabs; customer policy details are masked](./images/admin-ui/08-guardrails.png)

- **Policies:** inspect and edit policy words, review behavior, redaction, tools, and reply handling. Check enabled/default status, coverage, and explicit versus fallback agent mappings.
- **Harness:** configure tenant and agent chat assistant behavior, including available chat features and retention controls.
- **Observe:** inspect policy observation and decision-oriented surfaces available in this release.
- The header exposes rollout state such as **Blocking Mode** and the configured escalation threshold. Confirm these before testing; shadow and blocking behavior are not interchangeable.

Use a dry run before saving a policy change. Test allowed, escalated, blocked, redacted, and tool-confirmation cases. EU AI Act labels and reports are runtime evidence, not a declaration of legal conformity.

### 6.2 Approvals

Open **Operate → Approvals**.

![Approvals inbox; customer task details are masked](./images/admin-ui/09-approvals.png)

- Summary cards distinguish **My tasks**, **Still open**, **For your info**, **Access pending**, **Memory access**, **Workflows waiting**, and **Email replies**.
- Queue tabs separate **My tasks**, **Safety reviews**, **Access requests**, **Memory access**, **Workflows**, and **Email replies**.
- Assignment views are **Assigned**, **Delegated**, **Group**, and **Claimed**. Status scope is **All**, **Open**, or **History**.
- Open a task to inspect its request, evidence, reference IDs, and runtime context. Add a note when the decision needs an audit explanation, then choose **Approve** or **Reject**.
- **For your info** items are read-only notices. Do not treat them as tasks requiring a decision.

Always inspect the actual task in your tenant; the masked screenshot is only a layout reference. Never approve from a count or title alone.

### 6.3 Runner Jobs

Open **Operate → Runner Jobs**.

![Runner Jobs queue; customer job IDs and summaries are masked](./images/admin-ui/10-runner-jobs.png)

Runner Jobs tracks durable file extraction, document manipulation, and Python sandbox work. Progress survives controller restarts and reconnects.

- Review **Total**, **Active**, **Awaiting approval**, and **Needs attention**.
- Filter by free text, status, operation, execution type, language, and scope.
- Open a row for lifecycle, attempts, outputs, and error details. Use retry only when the failed job is eligible and the underlying cause is understood.
- **Needs attention** includes failed, expired, reconciliation, and withheld-result states; it does not necessarily mean the whole platform is down.

### 6.4 Other operational destinations

- **LLM Sessions:** find the conversation, inspect session attributes, and open Third Eye for model, skill, tool, guardrail, and request-flow diagnostics. Payload access can require session-owner consent.
- **Workflow Runs:** inspect graph/step state, approval waits, output delivery, logs, and retry-safe diagnostics.
- **Desktop Runs:** confirm the selected worker, routing, heartbeat, progress, and final status before retrying.
- **Guardrails Reports:** review aggregate decision and redaction evidence after testing policy changes.
- **Token Usage / Credit Usage / Token Budgets:** reconcile consumption with the executing agent, user, team, and model.

## 7. Common end-to-end flows

### Publish a new Scenario

1. Create the Scenario and complete its architecture slots.
2. Configure agent model, guardrails, prompt, and skill allow-list.
3. Publish and synchronize skills; validate MCP connectivity and credentials.
4. Configure workflow triggers and approval rules if automation is required.
5. Create and enable a Persona for the intended end-user role.
6. Test chat, approval, workflow, and trace paths with synthetic data.
7. Review usage, guardrail evidence, and service health before rollout.

### Investigate a failed execution

1. Start in Control Center and select the appropriate execution range.
2. Open the relevant Workflow Run, Desktop Run, or Runner Job.
3. Inspect the failing step, attempt, mapped agent/worker, and output state.
4. Open the related LLM Session/Third Eye trace when model or tool reasoning is involved.
5. Check Guardrails and Approvals for a block or pending decision before retrying.
6. Correct the cause, then use the surface’s eligible retry/retrigger action. Do not repeatedly retry a deterministic failure.

### Change a safety policy safely

1. Record current default/fallback coverage and rollout mode.
2. Edit a copy or the intended policy in a test scope.
3. Dry-run allowed, blocked, escalated, redacted, and tool-confirmation cases.
4. Review agent mappings and approval behavior.
5. Save and test with synthetic chat and workflow inputs.
6. Inspect Guardrails Reports, Approvals, and Third Eye; roll back or return to shadow mode if the evidence shows unintended behavior.

## 8. Direct URL patterns

Use these patterns for bookmarks and support links:

- `/admin/scenarios/{specID}`
- `/admin/agents/{agentID}`
- `/admin/skills/{skillUUIDOrToken}`
- `/admin/capabilities/{toolID}`
- `/admin/credentials/{credentialID}`
- `/admin/user-management/{userID}`
- `/admin/role-management/{ROLE_NAME}`
- `/admin/workflow-designer?wf_id={workflowID}&wf_agent={agentID}`
- `/admin/llm-sessions?sp=session&sp_id={sessionID}`
- `/admin/llm-sessions?sp=session&sp_id={sessionID}&sp_tab=stack`
- `/app/t/{tenantID}` for tenant-scoped chat
- `/app/t/{tenantID}/approvals` for the chat Approvals inbox

Side-panel URLs preserve the selected record and, where supported, the active tab. Share links only with people who have the same tenant and object permissions; a URL does not grant access by itself.
