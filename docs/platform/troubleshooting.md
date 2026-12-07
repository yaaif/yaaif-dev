---
title: "Troubleshooting"
---

# Troubleshooting

> **2.x presentation:** This deep dive retains the detailed object, API, and operational guidance. Use [Product navigation and the current Admin UI](./product-navigation.md) for the latest layout. Current sanitized screenshots replace relevant legacy captures; outdated images containing tenant data are not carried forward.

## Sign-In Issues

Symptoms:

- Login page loops back to sign-in
- Permissions appear missing after login

Checks:

1. Confirm auth env is configured for Admin UI (`VITE_AZURE_*`).
2. Confirm account has the expected role in `Users` (`/admin/user-management`).

3. Confirm role permissions in `Roles` (`/admin/role-management`). Admins can change a user’s role from the Users table or with the plugin tool `yaaif_user_role_set`.

## Empty Lists In Admin UI

Symptoms:

- No users/agents/skills shown
- API calls return empty responses

Checks:

1. Confirm tenant context in top bar is correct.
2. Confirm role includes read permissions.
3. Re-check backend health in `Control Center` (`/admin/control-center`).

![Current 2.x Control Center; tenant execution leaders are masked](./images/admin-ui/01-control-center.png)
## Desktop Worker Offline Or Missing

Symptoms:

- Worker not visible in `Workers` (`/admin/workers`)
- Worker stuck as `offline`

Checks:

1. Confirm `control-plane-service` is healthy in `About` (`/admin/about`).

2. Confirm worker registration used the correct tenant ID and control-plane base URL.
3. Confirm worker `connection_key` is current (re-provision or rotate if needed).
4. Re-register from desktop runtime and verify heartbeat recency in `Workers` (`/admin/workers`).

## Desktop Run Stuck Or Failing

Symptoms:

- Run stays in queued/running in `Desktop Runs` (`/admin/desktop-runs`)
- Run fails quickly with worker or tool errors

How-to: [Desktop Runs, workers, and session correlation](./desktop-runs.md). Ambient graphs: [Workflow Runs and ambient diagnostics](./workflow-runs.md). From Cursor / Codex / Claude Code (read-only): [Manage operations from an AI IDE](./operate-from-ide.md).

Checks:

1. Verify an eligible online worker is available in `Workers` (`/admin/workers`).
2. Review run details for worker assignment and failure reason in `Desktop Runs` (`/admin/desktop-runs`).
3. Confirm required MCP tools are enabled/validated in `MCP Registry` (`/admin/capabilities`).
4. Confirm mapped desktop agent/skills are valid in `Agents` (`/admin/agents`) and `Skills` (`/admin/skills`).

## MCP Tool Test Fails

Symptoms:

- Connection test error in `MCP Registry` (`/admin/capabilities`)

Checks:

1. Verify endpoint/command and transport type match.
2. Check required headers and environment values.
3. Increase timeout for slow upstream tools.
4. Re-test before saving.

## Service Version Drift

Symptoms:

- Service versions in `About` (`/admin/about`) do not match expected release

Checks:

1. Verify `/VERSION` in repo.
2. Run `./scripts/version/check.sh`.
3. Re-deploy services with synced env values.

## Consent Or Guardrail Blocking Expected Behavior

Symptoms:

- User workflow blocked by policy
- Third Eye I/O hidden until the session owner grants consent
- Output withheld due to HITL or guardrail

Checks:

1. Split the gate: **session LLM consent** vs **HITL Inbox** vs **guardrail**. How-to: [LLM Sessions, Third Eye, and consent](./llm-sessions-and-third-eye.md).
2. Consent: operator uses **Request session approval** on Third Eye; the **owner** decides on `Approvals` (`/admin/approvals`) → **Consent**. Do not use **Approve MCP connection?**.
3. HITL: `Approvals` (`/admin/approvals`) **Inbox**.
4. Guardrail: open the session in `LLM Sessions` (`/admin/llm-sessions`) and confirm Third Eye guardrail tiles. Then `Guardrails` (`/admin/guardrails`). How-to: [Guardrails](./guardrails.md). Check Shadow vs Blocking, Dry Run the failing prompt, and confirm tiles on a new request.
5. Confirm requester role has `agent.sessions.read` / `api.consent.read` in `Roles` (`/admin/role-management`).

## MCP deployment failed or never registered

Symptoms:

- `MCP Deployments` (`/admin/capabilities/deployments`) shows `failed` or `Retries exhausted`
- MCP Registry has no tools after **Save & Deploy**

Checks:

1. Confirm deployment-service in `About` (`/admin/about`).
2. Open **View deployment status** and **View container logs** on the row. Do not import tools until phase is `running`.
3. Confirm image tag and, for private registries, a **container-registry** credential.
4. Confirm endpoint mode matches how agent-service runs (Docker DNS vs localhost). A laptop `localhost` is not reachable from a cluster.
5. After `running`, open `MCP Registry` (`/admin/capabilities`) → **Test**, then Discover/refresh if auto-import did not run.

Full field list: [MCP deployments](./mcp-deployments.md).

## Team budget or token usage looks wrong

Symptoms:

- `Token Budgets` (`/admin/token-budgets`) has no monthly policy fields
- Control Center **Token Budget Burn** shows a soft-limit or blocked leaf
- `Token Usage` (`/admin/token-usage`) is empty while budgets show burn

Checks:

1. Monthly policy is **root-only**. Select the root team, not a child.
2. Create the team tree on `Teams` (`/admin/teams`) before allocating slices. Deleting a team also removes its policy/allocation.
3. Widen the Token Usage window or clear the team filter. Budgets are monthly; usage is the selected range.
4. Raise the root ceiling or move unused slice from an idle child before the hard stop.

How-to: [Teams, token budgets, and usage](./teams-and-token-usage.md).

## IDE plugin MCP does not start

Symptoms:

- Cursor / Claude Code / Codex cannot list `yaaif_*` tools
- `npx` fails with `command not found` or `limit must be between 1 and 200`

Checks:

1. Node.js 20+ on the same OS as the IDE (`node -v`). Run the macOS, Linux, or Windows sample from your home directory.
2. Pin `@yaaif/platform-mcp@1.3.5` (`npm view @yaaif/platform-mcp version`). Re-run `--install --client cursor|claude|codex`.
3. Cursor dest is `~/.cursor/plugins/local/yaaif` and was added as a **local plugin**. Claude installs `yaaif-platform@yaaif`. Codex uses marketplace `yaaif`.
4. Start a **new** Agent / Claude / Codex session after install.
5. `/yaaif-doctor` (or the Claude/Codex equivalent) until `ready: true`.

Full install: [Cursor Plugin](./cursor-plugin.md), [Codex Plugin](./codex-plugin.md), [Claude Code Plugin](./claude-plugin.md).

## Escalation Checklist

When opening an internal incident, include:

- impacted page URL (for example, `/admin/desktop-runs`)
- tenant ID
- user email
- timestamp/timezone
- error message text
- screenshot of affected panel
