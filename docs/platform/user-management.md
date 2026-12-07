---
title: "User Management"
---

# User Management

> **2.x presentation:** This deep dive retains the detailed object, API, and operational guidance. Use [Product navigation and the current Admin UI](./product-navigation.md) for the latest layout. Current sanitized screenshots replace relevant legacy captures; outdated images containing tenant data are not carried forward.

Route: `User Management` (`/admin/user-management`). Roles live on `Role Management` (`/admin/role-management`). Team membership and shared budgets are on `Teams` (`/admin/teams`) / `Token Budgets` (`/admin/token-budgets`). Access events are on `User Audit` (`/admin/user-audit`).

This is the Admin UI how-to for **tenant identity**: create or invite users, assign roles, activate or deactivate accounts, and set optional per-user monthly token ceilings. In the docs sidebar it sits under **Administration**.

You need `api.users.read` to open the page. Create, invite, role change, and activation need `api.users.write`. Skill mapping on a user (when shown) needs `agent.skills.write`.

Screenshots below are from an **example tenant**. Names and emails are sample accounts, not platform defaults.

Related: [Role Management](./role-management.md), [User Audit](./user-audit.md), [Teams, token budgets, and usage](./teams-and-token-usage.md), [Getting Started](./getting-started.md).

---

## Why User Management exists

OIDC signs people in. This page is where the **tenant** decides who may use Admin UI and chat, which **role** they get, and whether the account is **Active**. Without an admin here, nobody can fix permissions when builders hit empty catalogs.

Use this page when you need to:

- Add a colleague or external collaborator to the tenant
- Change someone’s role (for example Viewer → Editor)
- Deactivate a leaver without deleting audit history elsewhere
- Cap one heavy user’s monthly tokens separately from team pools

Do not use this page to invent permissions — that is [Role Management](./role-management.md). Do not use it for SOX investigation — that is [User Audit](./user-audit.md).

---

## 1) Open the catalog

Open `User Management` (`/admin/user-management`). Page title: **User Management** (hero may show **Users**). Subtitle: *Manage identity, role assignment, account activation, and per-user monthly token budgets.*

### Header KPIs

| Tile | Meaning |
| --- | --- |
| **Tenant Total** | Users in the tenant (pagination scope) |
| **Active** | Accounts that can use assigned capabilities |
| **Admins** | Users with an admin role |
| **Inactive** | Deactivated accounts |

**Refresh** reloads the catalog.

### User token budgets

Optional section above the catalog: pick a user, set **Monthly limit** and **Soft limit %**, then **Create policy**. Team pools stay under `Token Budgets` (`/admin/token-budgets`). Leave this empty if team ceilings are enough.

### User Catalog

| Control | Meaning |
| --- | --- |
| Search | Filter by name, email, or role |
| **Invite External User** | Invite someone outside the usual create flow |
| **Create User** | Add a user with name, email, and role |
| Role dropdown (row) | Change role for that user |
| Lifecycle | Created / Updated timestamps |

Typical columns: **Name**, **Email**, **Role**, **Status**, **Lifecycle**.

---

## 2) Common scenarios

| Scenario | What to do |
| --- | --- |
| **New internal user** | **Create User** → name, email, role → confirm they appear as **Active** |
| **External collaborator** | **Invite External User** → complete invite; assign a least-privilege role |
| **Promote a builder** | Change role on the row (or Manage panel) to **Editor** / **Developer** as needed |
| **Least privilege chat-only** | Assign a narrow built-in or custom role (see [Role Management](./role-management.md)) |
| **Leaver** | Deactivate (inactive) rather than inventing a second account |
| **Heavy token user** | Create a user token budget here; keep team budgets on Token Budgets |
| **No tenant admin** | **Claim Admin** may appear when the tenant has no admin — use only when that is intentional |

After create or role change, add the user to a `Teams` (`/admin/teams`) tree when skills or token budgets are team-scoped.

---

## 3) Permissions vs Teams vs Audit

| Concern | Where |
| --- | --- |
| Which API/UI permissions the role has | [Role Management](./role-management.md) |
| Who is on which team / budget pool | [Teams](./teams-and-token-usage.md) |
| Who changed roles or credentials | [User Audit](./user-audit.md) |
| Account list and activation | This page |

---

## If something looks wrong

| What you see | What to check |
| --- | --- |
| Empty catalog / forbidden | Need `api.users.read`; sign in as admin |
| Create / Invite disabled | Need `api.users.write` |
| User can sign in but sees empty Build | Role coverage too narrow — open Role Management |
| Token budget Create policy disabled | Select a user and fill monthly / soft % |
| Wrong person has Admin | Change role here; confirm on User Audit |

---

## Related

- [Role Management](./role-management.md)
- [User Audit](./user-audit.md)
- [Teams, token budgets, and usage](./teams-and-token-usage.md)
- [Core Workflows](./core-workflows.md) (short create-user recipe)
- [Product Navigation](./product-navigation.md)
