---
title: "Integrations And Observability"
---

# Integrations And Observability

> **2.x presentation:** This deep dive retains the detailed object, API, and operational guidance. Use [Product navigation and the current Admin UI](./product-navigation.md) for the latest layout. Current sanitized screenshots replace relevant legacy captures; outdated images containing tenant data are not carried forward.

## Cursor Plugin

Use the **yaaif** Cursor plugin to sign in, author skills, deploy MCP tools, and create ambient workflows from Cursor—aimed at customer and partner builders.

Install with the shared npm CLI (Node.js ≥ 20). The same samples are on `Integrations` (`/admin/integrations`).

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

Then add `~/.cursor/plugins/local/yaaif` as a local plugin in Cursor (Windows: `%USERPROFILE%\.cursor\plugins\local\yaaif`). Claude Code and Codex samples are on their pages.

Prefer **Open in IDE** from a `Scenario` (`/admin/scenarios`) so the plugin continues from the spec rather than inventing unbound objects.

Full usage guide (with business samples): [Cursor Plugin](./cursor-plugin.md).

For platform developers wiring the public GitHub repo into this monorepo as a submodule (`integrations/cursor-plugin`): see `integrations/README.md`.

## Codex Plugin

Use the **yaaif** Codex marketplace to sign in, author skills, deploy MCP
tools, and create ambient workflows from Codex. It uses the same platform tool
contract as Cursor but has its own `yaaif-codex` OIDC client and
`~/.yaaif/codex` state directory.

macOS and Linux: `cd ~` then the command below. Windows PowerShell: `Set-Location $env:USERPROFILE` first. State directory on Windows is `%USERPROFILE%\.yaaif\codex`.

```bash
npx -y @yaaif/platform-mcp@1.3.5 --install --client codex
```

Then add the [yaaif/codex-plugin](https://github.com/yaaif/codex-plugin) clone as marketplace **`yaaif`** and install **YAAIF**.

Admin UI **Open in IDE → Open in Codex** from a Scenario (or skill, agent, workflow) passes `spec_id` and related ids. Stay in Codex for that handoff.

Full usage guide (install + examples): [Codex Plugin](./codex-plugin.md). Platform developers pin
the public repository as `integrations/codex-plugin`; see
`integrations/README.md`.

## Claude Code Plugin

Use the **yaaif** Claude Code plugin to sign in, author skills, deploy MCP
tools, and create ambient workflows from Claude Code. It uses the same platform
tool contract as Cursor and Codex but has its own `yaaif-claude` OIDC client and
`~/.yaaif/claude` state directory. Skills are namespaced as `/yaaif-platform:…`.

macOS and Linux: `cd ~` then the commands below. Windows PowerShell: `Set-Location $env:USERPROFILE` first. State directory on Windows is `%USERPROFILE%\.yaaif\claude`.

```bash
npx -y @yaaif/platform-mcp@1.3.5 --install --client claude
claude plugin marketplace add yaaif/claude-plugin
claude plugin install yaaif-platform@yaaif
```

Admin UI **Open in IDE → Open in Claude Code** launches `claude://code/new?q=…`. Stay in Claude Code for that handoff.

Full usage guide (install + examples): [Claude Code Plugin](./claude-plugin.md). Platform developers pin
the public repository as `integrations/claude-plugin`; see
`integrations/README.md`.

## Teams Integration

Use `Integrations` (`/admin/integrations`) to map Teams app IDs to agents.

Basic flow:

1. Create or identify the target agent in `Agents` (`/admin/agents`) (prefer a bound Scenario slot).
2. Open `Integrations` (`/admin/integrations`).
3. Add mapping:
   - `teamsAppID`
   - `agentID`
   - Enabled status
4. Save and send a test message from Teams.

## Control Center Pulse

`Control Center` (`/admin/control-center`) is the live operations landing page, not only a service topology map.

- Inventory plus a rolling execution window (top agent, user, skill, and tool).
- **Agent Ops**: compare agents on run volume, tokens per run, spend, tool-fail rate, cache, and confidence. Use the sample-size filter so low-volume agents do not dominate.
- **Token Budget Burn**: team tree of monthly burn vs the root ceiling. A soft-limit on one leaf is visible before it becomes a hard stop. Change allocations in `Token Budgets` (`/admin/token-budgets`). How-to: [Teams, token budgets, and usage](./teams-and-token-usage.md).
- **Guardrail Policy Enforcement**: blocks, escalations, HITL queue depth, and pipeline-stage decisions, with EU AI Act article tiles. This is runtime evidence, not a legal conformity assessment.

![Current 2.x Control Center; tenant execution leaders are masked](./images/admin-ui/01-control-center.png)
## LLM Sessions And Third Eye

How-to (catalog, Third Eye, and **user consent**): [LLM Sessions, Third Eye, and consent](./llm-sessions-and-third-eye.md).

`LLM Sessions` (`/admin/llm-sessions`) is the operations inbox. Filter to **Needs Attention**, open the row, then switch to **YAA\F Thrid Eye**. LLM payloads stay hidden until the **session owner** grants consent on `Approvals` (`/admin/approvals`) → **Consent**. That is not HITL Inbox and not MCP OAuth.

## Desktop Runtime Observability

Desktop runtime telemetry now flows through `control-plane-service`.

Flow:

1. `desktop-worker-service` executes a run and emits telemetry.
2. `control-plane-service` receives telemetry on internal desktop endpoints.
3. Events are relayed to Kafka topics.
4. Admin UI analytics surfaces (for example `Token Usage` (`/admin/token-usage`) and Control Center Agent Ops) consume persisted outcomes.

Recommended checks:

- Verify desktop worker heartbeat in `Workers` (`/admin/workers`).
- Verify control-plane and worker liveness in `Control Center` (`/admin/control-center`) and `About` (`/admin/about`).
- Verify run-level outcomes in `Desktop Runs` (`/admin/desktop-runs`). How-to: [Desktop Runs, workers, and session correlation](./desktop-runs.md).
- Open the related session in `LLM Sessions` (`/admin/llm-sessions`) and use Third Eye layer correlation for A2A hops.

## Consent Approvals

HITL / HOTL stay on `Approvals` (`/admin/approvals`) **Inbox**. Session LLM consent and memory-admin consent are the **Consent** tab — the **session owner** decides. How-to: [LLM Sessions, Third Eye, and consent](./llm-sessions-and-third-eye.md).

Do not use **Approve MCP connection?** for transcript visibility.

## Guardrails

Use `Guardrails` (`/admin/guardrails`) to control runtime safety behavior. Overview shows how many agents inherit the tenant default, EU AI Act posture, runtime mode (blocking vs shadow), and the three-stage pipeline (input, processing/HITL, output). How-to: [Guardrails](./guardrails.md).

Typical actions:

- Review live pressure on Control Center **Guardrail Policy Enforcement**.
- Update escalation conditions and article mapping in the policy editor.
- Dry-run before save; validate rollout state before enabling stricter rules globally.
- Confirm the same request in Third Eye guardrail tiles after a change.

## Token Budgets, Token Usage, And Credits

Use:

- `Token Budgets` (`/admin/token-budgets`) to set the root monthly ceiling, soft-limit percentage, and child-team slices (equal, greedy, by usage, keep ratios, idle-to-reserve). This is the administrative counterpart of Control Center Token Budget Burn. How-to: [Teams, token budgets, and usage](./teams-and-token-usage.md).
- `Token Usage` (`/admin/token-usage`) for model/token consumption trends by agent, skill, tool, and user. How-to: [Teams, token budgets, and usage](./teams-and-token-usage.md).
- `Credit Usage` (`/admin/credit-usage`) for credit policy impact and limit/blocked status.

Look for:

- soft-limits on a team leaf before they become a hard stop
- sudden spikes by agent, skill, or tool
- repeated failures with high token input
- desktop run activity that correlates with credit pressure

## Service Health And Version Visibility

Use:

- `Control Center` (`/admin/control-center`) for inventory, execution KPIs, Agent Ops, budget burn, and guardrail pulse
- `Telemetry Ops` (`/admin/telemetry`) for ClickHouse storage, retention, and archive ([how-to](./telemetry-ops.md))
- `About` (`/admin/about`) for service/platform version matrix

## Example: Incident Review Loop

1. Alert appears in service health or Control Center (failed execution leader, Agent Ops tool-fail, budget soft-limit, or guardrail pulse).
2. Validate impacted service in `About` (`/admin/about`).
3. Open `LLM Sessions` (`/admin/llm-sessions`), filter to Needs Attention, and run Third Eye (request overlay, layer correlation, guardrail tiles). Request session consent if payloads are hidden. How-to: [LLM Sessions, Third Eye, and consent](./llm-sessions-and-third-eye.md). For desktop, also use `Desktop Runs` (`/admin/desktop-runs`) ([how-to](./desktop-runs.md)). For ambient graphs, `Workflow Runs` (`/admin/workflow-runs`) ([how-to](./workflow-runs.md)).
4. Review usage impact in `Token Budgets` (`/admin/token-budgets`), `Token Usage` (`/admin/token-usage`), and `Credit Usage` (`/admin/credit-usage`).
5. If tool-related, test and isolate in `MCP Registry` (`/admin/capabilities`) or `MCP Hosts` (`/admin/mcp-hosts`).
6. If policy risk exists, review `Approvals` (`/admin/approvals`) and `Guardrails` (`/admin/guardrails`).
