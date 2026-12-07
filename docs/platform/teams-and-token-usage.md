---
title: "Teams, token budgets, and usage"
---

# Teams, token budgets, and usage

> **2.x presentation:** This deep dive retains the detailed object, API, and operational guidance. Use [Product navigation and the current Admin UI](./product-navigation.md) for the latest layout. Current sanitized screenshots replace relevant legacy captures; outdated images containing tenant data are not carried forward.

Routes: `Teams` (`/admin/teams`), `Token Budgets` (`/admin/token-budgets`), `Token Usage` (`/admin/token-usage`). Live burn also appears on `Control Center` (`/admin/control-center`) (**Token Budget Burn**).

This is the Admin UI how-to for **creating the org tree**, **carving a monthly token pool**, and **checking who spent it**. Create users first on `Users` (`/admin/user-management`). Per-user ceilings live on the Users row, not on Token Budgets.

Screenshots below are from an **example tenant**. Names on the tree are sample teams, not platform defaults.

## What each page is for

| Page | What you do there |
| --- | --- |
| `Teams` (`/admin/teams`) | Root teams, child teams, members (`member` / `manager`), agent/skill grants |
| `Token Budgets` (`/admin/token-budgets`) | Monthly ceiling on a **root** team, then child slices |
| `Token Usage` (`/admin/token-usage`) | What was consumed in a time window (agents, tools, skills, users) |
| `Credit Usage` (`/admin/credit-usage`) | Spend in credits beside the token rollup |
| `Control Center` (`/admin/control-center`) | Token Budget Burn — soft-limit / blocked leaves before they stall agents |

Budgets follow the **team tree**. Create (or nest) the team before you allocate a slice to it.

---

## 1) Create teams

Open `Teams` (`/admin/teams`). The left column is the **Organization tree**. The right column is the selected team.

### Create a root team

A root team is a top-level pool (for example `Demo Org` or `Finance`). Token **monthly policies** can only be set on roots.

1. Under **New root team**, type a name (placeholder: `e.g. Engineering`).
2. Select **Add root**.
3. The team appears at the top of the tree with depth `root`.

Do not create a second root for the same org unless you want a **separate** monthly pool.

### Create a child team

1. Select the parent in the tree (or use **Child** on that row).
2. Type the child name (`Child of <parent>`).
3. Select **Create**. **Cancel** discards the draft.

Children inherit agent and skill grants from the parent unless you turn inheritance off (only after the team is nested). Root teams define their own grants.

### Add members

On the selected team, **Members** tab:

1. **Select user** — users already on the team are hidden.
2. Role: **Member** or **Manager**.
3. **Add**.

You can change the role on the row or **Remove**. Users must exist on `Users` (`/admin/user-management`) first.

### Placement and access

| Control | What it does |
| --- | --- |
| Team placement | Move the team under another parent, or to **No parent** (becomes a new root) |
| Inherit agents / skills | Child receives parent grants. Disabled on roots |
| Agents & skills tab | Explicit grants for this team |
| Agent gating (page switch) | When on, users may only use agents in their **effective** team grants |
| Delete | Removes the team, memberships, and any token budget policy or allocation on it |

---

## 2) Allocate token budgets

Open `Token Budgets` (`/admin/token-budgets`) after the tree exists.

Tiles: **Configured limit** (enabled root pools), **Avg team burn**, **At risk** (soft-limit or blocked), **Allocations** (child slices).

### Set the root monthly ceiling

1. **Focus team** — pick a **root** (for example `Demo Org`).
2. **Monthly limit** — tokens for the calendar month (example: `100000000`).
3. **Soft %** — warning threshold before the hard stop (default `80`).
4. **Create** (first time) or **Update**.
5. Leave **Keep allocation pattern** on when you change the ceiling so existing child **% shares** scale with the new pool. Turn it off only if you will re-carve slices yourself.

**Disable** keeps the policy but stops enforcement. **Delete** returns the root to unlimited unless another policy applies.

Child teams do **not** get their own monthly policy. Their ceiling **is** the allocation slice.

### Redistribute children

Under **Redistribute children**, preview a method, then **Confirm redistribute**. **Cancel** drops the preview. Nested slices under those children rescale to fit.

| Method | What it does |
| --- | --- |
| **Equal** | Split the parent pool evenly across direct children |
| **Greedy** | About 2× current burn to active teams; idle keep a small floor |
| **By usage %** | Fill the pool proportional to rolled usage |
| **Keep ratios** | Keep current allocation share ratios under the new pool |
| **Idle→reserve** | Shrink idle teams to a floor; keep active slices |

**Fill parent pool** (on by default) uses the whole parent pool. Turn it off to leave unallocated headroom.

### Fine-tune sliders, then Apply

Each child row is **% of root**, not % of the immediate parent. Drag the slider or type the percent. **Split equal** on a parent divides that parent’s pool among its children. **Apply allocations** writes the draft. **Reset** drops unsaved slider changes.

Unallocated rows show `0%` until you move a slider or Confirm a redistributor.

When Control Center flags a soft-limit, come back here and raise the root ceiling or move unused slice from an idle child.

---

## 3) Check token usage

Open `Token Usage` (`/admin/token-usage`). This is consumption, not the monthly ceiling. Compare it to Token Budgets and Control Center burn.

### Set the window

Presets: `1h` … `24h`, `2d` … `30d`, `6months`, `1year`. Or **Custom** hours/days and **Apply**. Filter **Team** (or **All teams**) to one node on the tree.

Tiles for the window:

| Tile | Meaning |
| --- | --- |
| Total Tokens | All tokens in the window |
| Agent Tokens / Tool Tokens | Split of that total |
| Estimated Cost | USD from model pricing |
| Requests | LLM requests |
| Active Agents / Tools / Skills / Users | Distinct ids with usage |

### Trends

**Hourly Trend** (or Usage Trend on longer windows): Total / Agent / Tool over time. **Agent Comparison** ranks top agents in the same window.

### Breakdown

Switch to **Breakdown**. Tabs: sources, tools, skills, models, credentials, users, channels. Filter the table by name or id.

Use this when a team’s burn is high: pick the team filter, open Breakdown → **users** or **models**, then open the related `LLM Sessions` (`/admin/llm-sessions`) row.

### Related views

- `Control Center` (`/admin/control-center`) **Token Budget Burn** — monthly used / pool and leaf health (`api.token_budgets.read`).
- `Credit Usage` (`/admin/credit-usage`) — credit spend beside tokens.
- `LLM Sessions` (`/admin/llm-sessions`) — per-conversation token split and cost. How-to: [LLM Sessions, Third Eye, and consent](./llm-sessions-and-third-eye.md).

---

## Suggested order

1. Create users on `Users` (`/admin/user-management`).
2. Create the root team, then children, then add members (`Teams` (`/admin/teams`)).
3. Set the root **Monthly limit** and **Soft %**, then redistribute or drag sliders (`Token Budgets` (`/admin/token-budgets`)).
4. After traffic runs, check `Token Usage` (`/admin/token-usage`) and Control Center burn.

## If something looks wrong

| You see | What to do |
| --- | --- |
| Add root disabled | Name is empty |
| Monthly policy fields missing | Focus team is a **child**. Policies are root-only |
| Root budget below allocated children | Enable **Keep allocation pattern** and Update & rescale, or raise the ceiling |
| Apply allocations disabled | Draft is in sync, or a child is over its parent pool |
| Soft-limit on Control Center | Raise the slice or the root ceiling before the hard stop |
| Token Usage empty | Widen the window or clear the team filter. Budgets are monthly; usage is the selected range |
| User not in Select user | Create them on `Users` (`/admin/user-management`), or they are already a member |

## Related pages

- [Getting Started](./getting-started.md) — first-day users, teams, and root ceiling
- [Core Workflows](./core-workflows.md) — create user, then assign a team
- [Product Navigation](./product-navigation.md) — Admin UI map
- [Integrations and Observability](./integrations-and-observability.md) — Token Budget Burn
- [Guardrails](./guardrails.md) — policies, pipeline, and dry run
- [Troubleshooting](./troubleshooting.md)
