---
title: "Getting started with YAAF 2.x"
---

# Getting started with YAA\F 2.x

This walkthrough uses the current 2.x Admin UI and chat app. Screenshots are full-size 1920×1080 images with customer-specific content masked. Your menus and actions can differ with your role, tenant membership, and enabled installation plugins.

## What you need

- The Admin UI URL for your deployment.
- A valid organization identity (for example Microsoft Entra ID, GitHub, or an invited email login).
- Membership in at least one tenant.
- The permissions required for your task. A read-only user can inspect pages but cannot perform every action shown here.

## 1. Sign in and select the workspace

1. Open `/admin/control-center` (`/admin/control-center`).
2. Choose **Sign in**, then your organization’s identity provider or invited email login.
3. After redirect back to YAA\F, confirm that **Control Center** loads without an authentication or permissions error.
4. Open the profile menu and confirm the active tenant. If you belong to multiple tenants, use the tenant switcher before changing anything.
5. Check the role shown for the selected tenant. Permissions are evaluated again for each tenant; being an administrator in one does not make you an administrator in another.

The top bar provides **App**, page search, notifications, and your profile. **App** opens the end-user chat experience in a new tab. Use **⌘K** on macOS or **Ctrl+K** on Windows/Linux to find pages and actions.

## 2. Understand the Admin UI shell

The left navigation is grouped by job:

- **Overview** — Control Center.
- **Operate** — Approvals, LLM Sessions, Workflow Runs, Runner Jobs, Desktop Runs, and Email Ops.
- **Build** — Scenarios, Personas, Agents, Skills, Workflows, Triggers, and KPI catalog.
- **Runtime** — Workers, MCP Registry, MCP Hosts, AI models, AI Gateway, and Agent System One.
- **Knowledge** — Libraries, Memory, Files, Context Store, Entity Catalog, and Entity Graph.
- **Policies & Configuration** — Guardrails, Approval rules, Email routing, Integrations, Credentials, API Keys, and YAA\F Settings.
- **People & Access** — User Management, Teams, Role Management, and User Audit.
- **Insights & Usage** — Guardrails Reports, Telemetry Ops, Credit Usage, Token Usage, and Token Budgets.

Expand or collapse groups as needed. The account area provides Documentation, About, theme, and sidebar controls. Some groups start collapsed; a missing page can also mean its plugin is disabled or you do not have access.

For every route and secondary page, see the [Product navigation and Admin UI guide](./product-navigation.md).

## 3. Check the platform baseline

### Control Center

Open `Control Center` (`/admin/control-center`) and review:

- **Inventory:** users, active users, active agents, desktop workers, enabled skills, activated models, external MCP tools, and live services.
- **Execution:** requests, completions, failures, tool calls, and skill selections for the selected time range.
- **Operations:** use the **Agent Ops**, **Token budgets**, **Guardrails**, and **Web** tabs to inspect execution, budget, safety, and web activity.
- **Topology:** open **Channel to Model Canvas** for channel → agent → skill → capability relationships, and **Service Liveness Graph** for service and worker health.

![Control Center with current KPI, operations, and navigation layout; tenant leaders are masked](./images/admin-ui/01-control-center.png)

The range selector supports **24h**, **3d**, **7d**, **30d**, **6mo**, and **1y**. Counts are for the selected tenant and range; they are not organization-wide totals.

### AI models and credentials

1. Open **Runtime → AI models**.
2. Review **Enabled**, **Not activated**, and **Not enabled**.
3. Confirm at least one suitable model is ready and identify the tenant default.
4. Use vendor, capability, cost, classification, and search filters when the catalog is large.
5. Store provider secrets in **Policies & Configuration → Credentials**, not in an agent prompt or skill file.

![AI models catalog; tenant credentials and custom endpoints are masked](./images/admin-ui/11-ai-models.png)

An enabled model either has the credential it needs or does not require one. “Not activated” and “Not enabled” are different states; do not assume a model is usable merely because it appears in the catalog.

### People, policy, and budget

Before onboarding builders or end users:

- Review **User Management**, **Teams**, and **Role Management**.
- Review the tenant default policy in **Guardrails**, including blocking/shadow behavior and escalation settings.
- Confirm the root and child allocations in **Token Budgets**.
- Open **About** to confirm the platform and service versions match the intended 2.x release.

## 4. Build your first use case

The recommended path is **Scenario → Agent → Skills → Workflow → Persona**. Starting with a Scenario keeps the objects bound to one business blueprint instead of creating an unrelated collection of agents and tools.

### Step 1: Create a Scenario

1. Open **Build → Scenarios**.
2. Select **Create scenario**.
3. Describe the business outcome, actors, systems, constraints, and expected evidence.
4. Save the brief and open the Scenario’s arrow to inspect its architecture.
5. Create or bind the required agent, workflow, MCP, approval, and skill slots. Bound objects retain the Scenario relationship.

![Scenarios catalog with status, view, and search controls; customer cards are masked](./images/admin-ui/02-scenarios-catalog.png)

Use **Active**, **Implementing**, and **Draft** filters to find work by lifecycle state. Table and card views expose the same catalog; coverage and revision information help you judge whether the blueprint is complete.

### Step 2: Configure agents and skills

- In **Agents**, use **Scenario focus** to narrow the catalog, then open an agent to configure its type, model, guardrails, prompt, skill allow-list, teams, and channel behavior.
- In **Skills**, confirm the required playbooks are enabled and loaded. Check runtime state, agent mapping, classification, and linked MCP tools.
- Use **Advanced** for the file-based skill editor and **Skill Security** for security review. Publish changes before testing them in chat.

### Step 3: Add automation and an end-user view

- In **Workflows**, create or open a graph, configure its mapped agent and approval behavior, then open **Designer**. Add schedules, signals, events, or webhooks through the workflow details, **Trigger patterns**, or **Triggers**.
- In **Personas**, create an end-user view over the agent and optional Scenario. Place only the KPIs the role needs, enable the persona, and keep **Personas in chat** on when users should receive assigned layouts.

The complete sequence, with screenshots for each surface, is in the [Product navigation and Admin UI guide](./product-navigation.md#4-build-a-use-case).

## 5. Add and verify knowledge

1. Open **Knowledge → Libraries**.
2. Select **Create library**, name the collection, and add the documents that belong together.
3. Configure who can use it: people, teams, chat projects, or agents, according to the available sharing controls.
4. Use **Search** to verify that chat can find and cite the intended material.
5. Review **Platform sources** separately from your own libraries.
6. For curated organizational memory, use **Memory → Wiki** and follow the [Wiki guide](./wiki-guide.md).

![Libraries workspace; customer collection details are masked](./images/admin-ui/07-libraries.png)

Do not upload real customer secrets or personal data merely to test search. Start with a small synthetic document and verify both retrieval and access boundaries.

## 6. Start your first chat

1. Select **App** in the Admin top bar, or open `/app` (`/app`).
2. Select **New chat**.
3. Use the persona selector to choose an assigned workspace. A persona can change the agent, layout, starter prompts, and KPIs you see.
4. Choose a chat mode, model (when offered), sources, and any attachments.
5. Select a starter prompt or type your own. Press **Enter** to send; use **Shift+Enter** for a new line.

![New chat with the generic persona and navigator hidden for privacy](./images/chat/01-new-session.png)

Start with **Normal** for the agent’s configured behavior. Use **Ask** or **Plan** when you want read-only investigation, **Deep work** for a long autonomous task, and **Research** for a cited report.

![Current chat mode menu](./images/chat/02-chat-modes.png)

Read the full [Chat user guide](./chat-user-guide.md) before using approvals, connectors, scheduled tasks, or sharing.

## 7. Verify execution and governance

After a test run:

- **Approvals:** confirm pending tasks appear in the expected queue and that the intended reviewer can open them. Review the request and add a note before approving or rejecting.
- **LLM Sessions:** inspect the conversation and open Third Eye for request-level traces, tools, models, and policy decisions. Session payload access may require consent.
- **Workflow Runs / Desktop Runs:** check status, step progress, retries, and routing for automated or desktop work.
- **Runner Jobs:** inspect extraction, document, and sandbox jobs, including active, awaiting-approval, and needs-attention states.
- **Guardrails Reports:** review decision, redaction, and EU AI Act evidence rollups. These are runtime evidence, not a legal conformity declaration.
- **Token Usage / Credit Usage / Token Budgets:** compare consumption with the expected test cost and allocation.

![Approvals inbox with customer task details masked and decision controls visible](./images/admin-ui/09-approvals.png)

## Recommended first-day checklist

- Correct tenant and role confirmed.
- Platform version confirmed in About.
- At least one ready AI model and a known tenant default.
- Credentials stored in the credential manager.
- Default guardrail policy reviewed.
- Users, teams, roles, and token budgets reviewed.
- One synthetic Scenario created with bound objects.
- One small library tested for search and citations.
- One synthetic chat completed and traced.
- Approval and failure paths tested without using production customer data.

For deployment and upgrades, use the [2.0.7 deployment guide](./deployment.md). For operational rollout and chat-specific administration, use the [Chat admin guide](./chat-admin-guide.md).
