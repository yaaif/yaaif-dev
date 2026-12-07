---
title: "Email Ops"
---

# Email Ops

> **2.x presentation:** This deep dive retains the detailed object, API, and operational guidance. Use [Product navigation and the current Admin UI](./product-navigation.md) for the latest layout. Current sanitized screenshots replace relevant legacy captures; outdated images containing tenant data are not carried forward.

Route: `Email Ops` (`/admin/email-ops`). Route configuration: `Email routing` (`/admin/email-routing`). Pending email approvals: `Approvals` (`/admin/approvals`). Sessions: `LLM Sessions` (`/admin/llm-sessions`).

This is the Admin UI how-to for the **operator queue**: failed agent handoffs and outbound reply retries for inbound email. In the docs sidebar it sits under **Operate**. The page is gated by the Email plugin.

You need `email.integrations.read` to open the page. Retry and discard actions need `email.integrations.write`.

Screenshots below are from an **example tenant**. Mailboxes, subjects, and failure counts are sample traffic.

Related: [Email routing](./email-routing.md), [LLM Sessions, Third Eye, and consent](./llm-sessions-and-third-eye.md), [Approvals](./approval-strategy.md).

---

## Why Email Ops exists

Routing decides *where* mail should go. Ops decides what to do when pickup or outbound **fails**: empty body, timeout, provider error, poisoned rows. Without this queue, failed mail piles up with no owner.

Use this page when you need to:

- See pending vs failed handoffs and outbound retries
- Open the related session from a handoff row
- Retry or discard after root-cause fix (skill, mailbox, provider)
- Jump to Approvals when an email draft needs a human

Do not redesign mailbox filters here — use [Email routing](./email-routing.md).

---

## 1) Open Email Ops

Open `Email Ops` (`/admin/email-ops`). Page title: **Email Ops**. Subtitle: *Monitor failed agent handoffs and outbound reply retries for inbound email.*

### Header links

| Control | Meaning |
| --- | --- |
| Mailboxes live indicator | Channel health shortcut |
| **Approvals** | Email / HITL decision inbox |
| **Routing** | Builder catalog |
| **Mailboxes** | Mailbox config |

### KPIs

| Tile | Meaning |
| --- | --- |
| **Pending handoffs** | Waiting for agent pickup |
| **Failed handoffs** | Needs retry or discard |
| **Processed (24h)** | Successful handoffs recently |
| **Outbound pending** | Reply retries + queued sends |
| **Outbound failed** | Reply-all and API/MCP send failures |
| **Pending approvals** | Opens on Approvals |

An alert banner summarizes items that need operator attention.

### Tabs

| Tab | Sub-views | Use |
| --- | --- | --- |
| **Handoffs** | **Queue** / **History** | Inbound pickup into agent/session |
| **Outbound** | **Retries** / **History** | Reply-all and API/MCP sends |

Filters: search (mailbox, status, conversation, error), **Status**, **Mailbox**, and for outbound a **Source** filter (**All** / Reply-all / API/MCP). **Clear** / **Refresh** as labeled.

### Queue actions (operators)

Row and bulk actions may include **Retry**, **Discard**, **Retry selected**, **Discard selected**, **Discard poisoned**, and outbound **Retry send**. Use them only after you understand the error (empty body, skill failure, provider). This documentation capture does not click those buttons.

---

## 2) Scenarios

| Scenario | What to do |
| --- | --- |
| **Failed handoff, fixable skill** | Open session → fix skill/route → **Retry** |
| **Empty body / bad mail** | Confirm content; **Discard** if not actionable |
| **Poisoned pile** | Use **Discard poisoned** only when rows are known bad |
| **Outbound provider failure** | Check Integrations credentials; **Retry send** from Outbound detail |
| **Needs human on draft** | Follow **Pending approvals** → Approvals |
| **Wrong agent** | Fix [Email routing](./email-routing.md), then retry remaining queue |

---

## 3) Builder vs operator

| Concern | Surface |
| --- | --- |
| Filters, fan-out, priorities | [Email routing](./email-routing.md) |
| Retry / discard / outbound | This page |
| Approve email draft | `Approvals` (`/admin/approvals`) |
| Session transcript | `LLM Sessions` (`/admin/llm-sessions`) |

---

## If something looks wrong

| What you see | What to check |
| --- | --- |
| Page unavailable | Email plugin; `email.integrations.read` |
| Always failing same mailbox | Routing filters; mailbox live status; skill errors in session |
| Outbound failed high | Provider keys on Integrations; reply-all policy |
| Approvals pending but empty here | Open Approvals email queue — different store |

---

## Related

- [Email routing](./email-routing.md)
- [HITL and approval strategies](./approval-strategy.md)
- [LLM Sessions, Third Eye, and consent](./llm-sessions-and-third-eye.md)
- [Product Navigation](./product-navigation.md)
