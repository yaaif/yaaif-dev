---
title: "User Audit"
---

# User Audit

> **2.x presentation:** This deep dive retains the detailed object, API, and operational guidance. Use [Product navigation and the current Admin UI](./product-navigation.md) for the latest layout. Current sanitized screenshots replace relevant legacy captures; outdated images containing tenant data are not carried forward.

Route: `User Audit` (`/admin/user-audit`). Identity changes often start on `User Management` (`/admin/user-management`) / `Role Management` (`/admin/role-management`). Older telemetry partitions may sit under `Telemetry Ops` (`/admin/telemetry`).

This is the Admin UI how-to for **SOX-style access and control events**: who did what, on which route or control action, with which outcome. In the docs sidebar it sits under **Administration**.

Access is **ADMIN**-only (`currentUserRole === ADMIN`; catalog permission `api.audit.read`). Non-admins will not see a useful page.

Screenshots below are from an **example tenant**. Actors, actions, and services are sample traffic.

Related: [User Management](./user-management.md), [Role Management](./role-management.md), [Telemetry Ops](./telemetry-ops.md), [Product Navigation](./product-navigation.md).

---

## Why User Audit exists

Compliance and day-2 support both need a trail: credential creates, MCP deploys, role changes, agent-spec deletes, denied HTTP calls. User Audit is that trail for the **current tenant**. It is not LLM Third Eye (session payloads) and not Telemetry Ops (ClickHouse retention).

Use this page when you need to:

- Prove who changed a credential, deployment, or role
- Filter denied or error outcomes
- Export a CSV for an external audit window
- Correlate an actor email with a request or trace id

---

## 1) Open User Audit

Open `User Audit` (`/admin/user-audit`). Page title: **User Audit**. Subtitle: *SOX access and control events for every user in this tenant.*

### Header

| Control | Meaning |
| --- | --- |
| **Export CSV** | Download matching rows (bounded export; older partitions may need Telemetry Ops local zip) |
| **Refresh** | Reload events |

### KPIs

| Tile | Meaning |
| --- | --- |
| **Matching** | Events in the current filter |
| **Success** | Successful outcomes (clickable filter) |
| **Needs attention** | Denied or error outcomes |
| **Actors** | Distinct actors in the filter |

### Filters

| Control | Options / use |
| --- | --- |
| Search | Action, route, email, or request id |
| User | User id, email, or subject |
| **Event class** | **HTTP + control**, **HTTP**, **Control** |
| **Outcome** | **All**, **Success**, **Denied**, **Error** |
| **Window** | **24h**, **7d**, **30d**, **All** |
| **More filters** | Category, actor/subject role, action, request id, trace id, source service, HTTP status |
| **Clear** | Reset filters |

### Access events table

Columns typically include **When** (relative time + source service), **Action** (category + event name), **Actor**, **Route** / HTTP status when applicable, **Outcome**, and an expand control for detail / payload.

---

## 2) Scenarios

| Scenario | How to filter |
| --- | --- |
| **Credential change** | Search `credential` or category CREDENTIAL; confirm actor |
| **MCP deploy / config** | Control events like `mcp.deploy.create`; source `deployment-service` |
| **Denied API call** | Outcome **Denied**; Event class **HTTP** |
| **Who touched agent specs** | Search `agent_spec` or related control actions |
| **One person’s day** | User filter + Window **24h** |
| **Export for auditors** | Set Window / Outcome, then **Export CSV** |

Expand a row when you need request ids, routes, or payload fields. Do not treat this as a substitute for [LLM Sessions](./llm-sessions-and-third-eye.md) Third Eye (model traffic).

---

## 3) Related surfaces

| Need | Surface |
| --- | --- |
| Change who has access | [User Management](./user-management.md) |
| Change what a role can do | [Role Management](./role-management.md) |
| Retain / archive ClickHouse evidence | [Telemetry Ops](./telemetry-ops.md) |
| Session LLM consent / Third Eye | [LLM Sessions](./llm-sessions-and-third-eye.md) |

---

## If something looks wrong

| What you see | What to check |
| --- | --- |
| Empty or forbidden | You must be ADMIN |
| Missing older events | Widen **Window**; check Telemetry Ops retention / export |
| Export feels incomplete | Export is capped; use Telemetry Ops local zip for older partitions |
| Event has no Route | Control-class events may not have an HTTP route |

---

## Related

- [User Management](./user-management.md)
- [Role Management](./role-management.md)
- [Telemetry Ops](./telemetry-ops.md)
- [Integrations And Observability](./integrations-and-observability.md)
