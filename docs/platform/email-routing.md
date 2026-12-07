---
title: "Email routing"
---

# Email routing

> **2.x presentation:** This deep dive retains the detailed object, API, and operational guidance. Use [Product navigation and the current Admin UI](./product-navigation.md) for the latest layout. Current sanitized screenshots replace relevant legacy captures; outdated images containing tenant data are not carried forward.

Route: `Email routing` (`/admin/email-routing`). Operator triage: `Email Ops` (`/admin/email-ops`). Mailboxes and channel install: `Integrations` (`/admin/integrations`). Pending email approvals: `Approvals` (`/admin/approvals`).

This is the Admin UI how-to for **mailbox → agent routes**: filters, fan-out, priorities, and dry-run test routing. In the docs sidebar it sits under **Build objects**. The page is gated by the Email plugin.

You need `email.integrations.read` to open the page. Creating, editing, or deleting routes needs `email.integrations.write`.

Screenshots below are from an **example tenant**. Mailboxes, agents, and subject filters are sample traffic.

Related: [Email Ops](./email-ops.md), [Agents](./agents.md), [Skills](./skills.md), [Workflows](./workflows.md), [Integrations And Observability](./integrations-and-observability.md).

---

## Why Email routing exists

Inbound mail must land on a **chat skill** or start an **ambient workflow**. Routes say which mailbox, which filters (subject/body), which target agent, and what priority wins when several routes match. Without routes, mail either never reaches an agent or always hits the mailbox default.

Use this page when you need to:

- Map one mailbox to one or more agents (fan-out)
- Split traffic by subject prefixes (for example RFP vs CRM)
- Set timeouts and priorities per route
- Dry-run matching on **Test routing** before enabling more filters

Failed handoffs and outbound retries are **not** fixed here — use [Email Ops](./email-ops.md).

---

## 1) Open Email routing

Open `Email routing` (`/admin/email-routing`). Page title: **Email routing**. Subtitle covers mailbox routes, fan-out filters, and test routing.

### Header links

| Control | Meaning |
| --- | --- |
| **Email Ops** | Operator queue for failures |
| **Mailboxes** | Mailbox configuration under Integrations |
| **Refresh** | Reload routes |
| **Add route** | Create a mailbox → target mapping |

### KPIs

| Tile | Meaning |
| --- | --- |
| **Routes** | Mailbox → agent mappings |
| **Enabled** | Active routes |
| **Fan-out mailboxes** | Mailboxes with two or more enabled routes |
| **Mailboxes** | Configured under Integrations |

### Tabs

| Tab | Use |
| --- | --- |
| **Routes** | Catalog of mappings |
| **Test routing** | Dry-run a sample message (**Run test**) without persisting |

### Route table

| Column | Meaning |
| --- | --- |
| **Mailbox** | Address; fan-out badge; **Priority** |
| **Target** | Agent name/id, skill or workflow path, timeout |
| **Filters** | Subject/body match rules |
| **Status** | **Enabled** / disabled |
| **Actions** | **Edit** / **Delete** |

Matching enabled routes **fan out**. If none match, the mailbox **default agent** is used. Chat routes may reply-all; ambient routes trigger a workflow without a chat reply from the route itself.

---

## 2) Scenarios

| Scenario | How to configure |
| --- | --- |
| **One mailbox, one agent** | Single enabled route, no filters (or broad filters) |
| **Fan-out to chat + ambient** | Two+ enabled routes on the same mailbox; different targets |
| **Subject-based split** | Separate routes with subject filters (for example `RFP` vs `[CRM]`) and priorities |
| **Priority order** | Higher priority routes evaluated first when filters overlap |
| **Timeouts** | Set per-target timeout (for example 10m / 15m) for handoff SLA |
| **Safe change** | Use **Test routing** dry-run before saving filter edits |

---

## 3) Builder vs operator

| Role | Surface |
| --- | --- |
| Define where mail goes | This page |
| Retry / discard failed handoffs | [Email Ops](./email-ops.md) |
| Human approve of a draft reply | `Approvals` (`/admin/approvals`) email queue |
| Install email channel / mailbox | `Integrations` (`/admin/integrations`) |

---

## If something looks wrong

| What you see | What to check |
| --- | --- |
| Page unavailable | Email plugin; `email.integrations.read` |
| Mail never reaches agent | Enabled route? Filters too strict? Mailbox default set? |
| Wrong agent answers | Priority and filter overlap; use **Test routing** |
| Fan-out surprise | Multiple enabled routes on one mailbox |
| Failures after routing | Open [Email Ops](./email-ops.md) — not this catalog |

---

## Related

- [Email Ops](./email-ops.md)
- [Approvals / HITL](./approval-strategy.md)
- [Agents](./agents.md)
- [Product Navigation](./product-navigation.md)
