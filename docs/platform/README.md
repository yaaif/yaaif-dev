---
title: "YAAF 2.0.7 documentation"
slug: /
---

# YAA\F 2.0.7 documentation

YAA\F helps organizations turn business processes into secure, accountable, AI-assisted work. It brings people, AI agents, enterprise knowledge, business systems, and human approvals into one workspace—so teams can move from an initial idea to reliable execution without losing control.

Use this documentation to plan, launch, operate, and improve AI-enabled business processes. Whether you are introducing your first assistant or scaling a portfolio of business capabilities, these guides connect platform features to practical outcomes: faster response times, more consistent execution, less manual effort, clear ownership, and auditable decisions.

## Who this documentation is for

| Your role | What YAA\F helps you do | Recommended starting point |
| --- | --- | --- |
| **Business and process leaders** | Identify suitable processes, define ownership, establish controls, and measure business value | [Getting started](./getting-started.md) and [Core workflows](./core-workflows.md) |
| **Process owners and solution builders** | Turn a business requirement into a reusable Scenario with the right agents, knowledge, tools, workflows, and approvals | [Create catalog objects from a Scenario](./create-from-scenario.md) |
| **End users and operational teams** | Work with role-specific assistants, share knowledge, complete tasks, and respond to approval requests | [Chat user guide](./chat-user-guide.md) |
| **Administrators and governance teams** | Manage access, policies, budgets, approvals, credentials, and audit evidence | [User Management](./user-management.md), [Guardrails](./guardrails.md), and [Approval strategies](./approval-strategy.md) |
| **Operations and support teams** | Monitor execution, investigate failures, support workers, and maintain reliable business services | [Product navigation](./product-navigation.md) and [Troubleshooting](./troubleshooting.md) |

## What you can accomplish

- **Standardize business processes.** Capture the outcome, participants, systems, rules, and evidence for a process in a reusable Scenario.
- **Give each role a focused experience.** Provide employees with a persona and chat workspace that matches their responsibilities and authority.
- **Use enterprise knowledge and systems safely.** Connect approved documents, organizational knowledge, and business tools without embedding secrets in prompts or playbooks.
- **Automate with human oversight.** Combine durable workflows with approval gates, delegated decisions, and a complete execution history.
- **Operate and improve with confidence.** Track adoption, performance, usage, policy decisions, and failures so teams can improve the process over time.

## How to use this guide

If you are new to YAA\F, begin with [Getting started](./getting-started.md), followed by the [Product navigation and Admin UI guide](./product-navigation.md). If you are delivering a business use case, continue with the Scenario walkthrough. End users can go directly to the chat guide, while administrators and operators can use the dedicated governance, operations, and troubleshooting sections below.

Screenshots reflect the current interface, with sensitive business information protected. Detailed guides combine current workflows with reference material for configuration, integrations, APIs, and ongoing operations.

## Start here

| Guide | What it covers |
| --- | --- |
| [Getting started](./getting-started.md) | Sign-in, tenant selection, Admin UI orientation, baseline checks, your first scenario, and your first chat |
| [Product navigation and Admin UI guide](./product-navigation.md) | Every current navigation group, route, important action, and end-to-end build/operate/govern flow |
| [Architecture](./architecture.md) | Platform components, chat, workflows, MCP, desktop agents, and their runtime relationships |
| [Architecture diagrams (Mermaid)](./architecture-mermaid.md) | Source-oriented Mermaid views of the platform architecture |
| [Core workflows](./core-workflows.md) | Short operational recipes for common builder and administrator tasks |
| [Troubleshooting](./troubleshooting.md) | Symptom-led diagnosis for chat, models, tools, workflows, workers, and platform services |

## Use-case walkthroughs

- [Create catalog objects from a Scenario](./create-from-scenario.md) — detailed Admin UI flow from business brief to bound agents, skills, MCP servers, workflows, and approvals.
- [Create catalog objects from an AI IDE](./create-from-scenario-ide.md) — Cursor, Codex, and Claude Code creation flow.
- [Maintain and improve Scenarios from an AI IDE](./maintain-from-ide.md) — day-2 updates to skills, MCP tools, workflows, and Scenario bindings.

## Build objects

| Guide | Coverage |
| --- | --- |
| [Scenarios](./scenarios.md) | Business blueprints, architecture slots, bindings, revisions, coverage, and runtime performance |
| [Agents](./agents.md) | Chat, ambient, and desktop agents; model, guardrail, prompt, skill, team, worker, schedule, and test configuration |
| [Skills](./skills.md) | Skill lifecycle, playbooks, runtime state, tool bindings, hierarchy, access, graph, and benchmarking |
| [Workflows](./workflows.md) | Ambient graphs, designer steps, signal rules, schedules, deduplication, and triggers |
| [HITL and approval strategies](./approval-strategy.md) | Approval stages, groups, delegations, runtime requests, simulation, and inbox decisions |
| [Email routing](./email-routing.md) | Mailbox-to-agent routes, fan-out filters, and route testing |
| [Partner connections](./partner-connections.md) | Publish and call agents, connect hosted MCP tools, and troubleshoot interrupted tasks |
| [MCP](./mcp.md) | Outbound MCP Registry, inbound MCP Hosts, credentials, models, and AI Gateway boundaries |
| [MCP deployments](./mcp-deployments.md) | Container-backed MCP deployment, catalog templates, secrets, status, logs, registration, and lifecycle actions |

## Chat

- [Chat user guide](./chat-user-guide.md) — personas, new chats, Normal/Ask/Plan/Deep work/Research modes, tool and approval cards, artifacts, projects, connectors, memory, scheduled tasks, citations, sharing, versions, export, feedback, and shortcuts.
- [Chat admin guide](./chat-admin-guide.md) — harness switches, tool confirmation tiers, personal connectors, per-turn and tenant budgets, cost routing, prompt caching, dashboards, alerts, Third Eye, evaluations, starter prompts, rollout, retention, and offboarding.

## Operate

| Guide | Coverage |
| --- | --- |
| [LLM Sessions, Third Eye, and consent](./llm-sessions-and-third-eye.md) | Session filters, attributes, request traces, model/tool/policy inspection, consent, and operational diagnosis |
| [Workflow Runs and ambient diagnostics](./workflow-runs.md) | Ambient history, graph/step diagnostics, approvals, delivery, logs, outbox, and retries |
| [Desktop Runs, workers, and session correlation](./desktop-runs.md) | Desktop queue, routing, heartbeat, progress, logs, retries, and linked sessions |
| [Email Ops](./email-ops.md) | Failed agent handoffs, outbound reply retries, and email operational queues |
| [Telemetry Ops](./telemetry-ops.md) | ClickHouse storage, retention, archive automation, and operational controls |
| [Manage operations from an AI IDE](./operate-from-ide.md) | Read-only IDE triage for sessions, runs, workers, approvals, and support evidence |

For Runner Jobs, the current queue filters, durable execution states, approval handling, and needs-attention workflow, see [Product navigation → Runner Jobs](./product-navigation.md#63-runner-jobs).

## Administration

- [User Management](./user-management.md) — create/invite users, activation, role assignment, lifecycle, and offboarding.
- [Role Management](./role-management.md) — centralized RBAC permission mapping and built-in/custom role behavior.
- [User Audit](./user-audit.md) — SOX access and control events for administrator review.
- [Teams, token budgets, and usage](./teams-and-token-usage.md) — team hierarchy, membership, root/child/user allocations, redistribution, token usage, and credit controls.

## Platform and runtime

- [Desktop Runtime Stack](./desktop-runtime-stack.md) — desktop app, control plane, worker service, registration, security, and execution responsibilities.
- [Integrations and observability](./integrations-and-observability.md) — channels, integrations, telemetry, logs, metrics, tracing, and operational architecture.
- [Guardrails](./guardrails.md) — policy editor, input/processing/output controls, redaction, tool rules, dry runs, rollout modes, and EU AI Act evidence.
- [Wiki guide](./wiki-guide.md) — settings, model clearance and spend, Health, possible duplicates and merging, relations, verification, graph, overview, and chat integration.

The [current Admin UI guide](./product-navigation.md) additionally covers Personas, Libraries, Context Store, Entity Catalog and Graph, Agent System One, Guardrails Reports, Token Budgets, Credit Usage, and installation-dependent pages.

## IDE plugins

- [Cursor Plugin](./cursor-plugin.md)
- [Codex Plugin](./codex-plugin.md)
- [Claude Code Plugin](./claude-plugin.md)

These guides cover installation, authentication, Scenario creation and maintenance, tool checks, and operational triage from the IDE.

## Deployment

- [Deployment and upgrade guide](./deployment.md) — release preparation and publication, production Docker Compose, vanilla Kubernetes, Argo CD, acceptance, backup, restore, and rollback constraints.

For older product documentation, use the version selector in **Documentation** or the repository's `versions.json` manifest.
