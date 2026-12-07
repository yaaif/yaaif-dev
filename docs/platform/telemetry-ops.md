---
title: "Telemetry Ops"
---

# Telemetry Ops

> **2.x presentation:** This deep dive retains the detailed object, API, and operational guidance. Use [Product navigation and the current Admin UI](./product-navigation.md) for the latest layout. Current sanitized screenshots replace relevant legacy captures; outdated images containing tenant data are not carried forward.

Route: `Telemetry Ops` (`/admin/telemetry`). Session drill-down stays on `LLM Sessions` (`/admin/llm-sessions`). Access events: `User Audit` (`/admin/user-audit`). Usage rollups: `Token Usage` (`/admin/token-usage`) / `Credit Usage` (`/admin/credit-usage`).

This is the Admin UI how-to for **ClickHouse telemetry storage**: inventory, retention, archive/export, and rebuild jobs. In the docs sidebar it sits under **Operate**. The page is gated by the Telemetry Ops plugin.

You need `api.metrics.read` or `api.telemetry.ops` to open the page. Retention save, export, drop, and recalc **Run** need `api.telemetry.ops`.

Screenshots below are from an **example tenant**. Table sizes and job dates are sample data.

**Warning:** Retention **Save policy**, **Run export now**, **Run local zip now**, **Apply drop**, and rebuild **Run** / **Run again** change production evidence or cost tables. Treat them as destructive ops — preview first, and do not click them while only reading docs.

Related: [LLM Sessions, Third Eye, and consent](./llm-sessions-and-third-eye.md), [User Audit](./user-audit.md), [Teams, token budgets, and usage](./teams-and-token-usage.md), [Integrations And Observability](./integrations-and-observability.md).

---

## Why Telemetry Ops exists

LLM Sessions and Third Eye read from telemetry stores. Without retention and archive discipline, disks fill up or evidence disappears. This page is the **storage and policy** console — not the session inbox.

Use this page when you need to:

- Confirm ClickHouse is reachable and see table disk / hot-cold split
- Review unexported partitions before a drop window
- Understand export / drop schedule status
- Rebuild token cost or usage rollups after catalog or team changes

Do not look for chat transcripts here — open [LLM Sessions](./llm-sessions-and-third-eye.md).

---

## 1) Open Telemetry Ops

Open `Telemetry Ops` (`/admin/telemetry`). Page title: **Telemetry Ops**. Subtitle: *Storage inventory, retention policy, and archive automation for ClickHouse telemetry. Session drill-down stays in LLM Sessions.*

### Header

| Control | Meaning |
| --- | --- |
| Online / connection banner | ClickHouse reachability |
| **LLM Sessions** | Jump to session ops |
| **Refresh** | Reload inventory and jobs |

### KPIs

| Tile | Meaning |
| --- | --- |
| **Storage** | Total disk and table count; unexported partition hint |
| **Ingest** | Whether new rows are landing |
| **Export** | On/Off and schedule |
| **Drop** | On/Off, age gate, whether export gate is required |

### Rebuild jobs

| Job | Purpose |
| --- | --- |
| **Token cost recalculation** | Rebuild model/team cost KPI tables from usage history |
| **Token usage recalculation** | Rebuild day rollups for users, agents, skills, models, teams |

Each job shows status, date range, and **Run** / **Run again**. Only run when you intend to rebuild KPIs.

### Tabs

| Tab | Contents |
| --- | --- |
| **Storage** | Per-table rows, disk, hot/cold, partitions, unexported badges |
| **Retention** | Policy editor: save, reset, preview export / local zip / drop, **Apply drop** (danger) |
| **Activity** | Export / drop / failed job history |

Storage columns typically: **Table**, **Rows**, **Disk**, **Hot / Cold**, **Partitions**, **Unexported**.

---

## 2) Scenarios

| Scenario | Approach |
| --- | --- |
| **Disk growing** | Storage tab → largest tables; Retention → export before drop |
| **Third Eye gaps** | Confirm ingest Active; check drop did not remove needed partitions |
| **User Audit needs older zip** | Retention / local zip previews; coordinate with audit export caps |
| **Token Usage looks wrong after team rename** | Token usage recalculation **Run** (ops permission) |
| **Cost KPIs stale** | Token cost recalculation **Run** |
| **Safe inspection** | Stay on Storage / Activity; avoid Save policy and Apply drop |

---

## 3) Related surfaces

| Need | Surface |
| --- | --- |
| Read a session / Third Eye | [LLM Sessions](./llm-sessions-and-third-eye.md) |
| SOX access events | [User Audit](./user-audit.md) |
| Live burn / budgets | [Token Budgets](./teams-and-token-usage.md), Control Center |
| Plugin / observability overview | [Integrations And Observability](./integrations-and-observability.md) |

---

## If something looks wrong

| What you see | What to check |
| --- | --- |
| Page unavailable | Telemetry Ops plugin; `api.metrics.read` or `api.telemetry.ops` |
| ClickHouse unreachable | Infra / connection banner; do not Apply drop |
| Export Off but Drop On | Dangerous — export gate should protect drops |
| Unexported partitions | Run or schedule export before aging out |
| Recalc buttons disabled | Need `api.telemetry.ops` |

---

## Related

- [LLM Sessions, Third Eye, and consent](./llm-sessions-and-third-eye.md)
- [User Audit](./user-audit.md)
- [Teams, token budgets, and usage](./teams-and-token-usage.md)
- [Integrations And Observability](./integrations-and-observability.md)
- [Product Navigation](./product-navigation.md)
