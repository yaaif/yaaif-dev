---
title: "Role Management"
---

# Role Management

> **2.x presentation:** This deep dive retains the detailed object, API, and operational guidance. Use [Product navigation and the current Admin UI](./product-navigation.md) for the latest layout. Current sanitized screenshots replace relevant legacy captures; outdated images containing tenant data are not carried forward.

Route: `Role Management` (`/admin/role-management`). Assign roles to people on `User Management` (`/admin/user-management`). Access events: `User Audit` (`/admin/user-audit`).

This is the Admin UI how-to for **RBAC**: built-in and custom roles, permission coverage, and the side-panel matrix. In the docs sidebar it sits under **Administration**.

You need `api.rbac.read` to open the page. Editing permissions, creating or deleting custom roles needs `api.rbac.write`. Assigning a role to a user needs `api.users.write`. User Audit permission `api.audit.read` is ADMIN-only in the catalog.

Screenshots below are from an **example tenant**. Role names and coverage percentages are sample data.

Related: [User Management](./user-management.md), [User Audit](./user-audit.md), [Teams, token budgets, and usage](./teams-and-token-usage.md).

---

## Why Role Management exists

A user row only stores a **role name**. This page defines what that name can do: which Admin UI pages, which APIs, which agent/skill/MCP actions. Wrong coverage looks like “the product is broken” when it is really a missing permission.

Use this page when you need to:

- Understand built-in roles before assigning them
- Create a custom role with fewer permissions than Editor
- Compare coverage (% of the permission catalog)
- Fix a builder who cannot open Workflows, HITL, or MCP Registry

Do not grant every permission “just in case.” Prefer least privilege, then widen after a real failure.

---

## 1) Open Role Management

Open `Role Management` (`/admin/role-management`). Page title: **Role Management**. Subtitle: *Basic roles are protected. Custom roles can be created, renamed, and deleted, then mapped in the side panel.*

### Header KPIs

| Tile | Meaning |
| --- | --- |
| **Total Roles** | Built-in + custom |
| **Custom Roles** | Tenant-defined roles |
| **Unsaved** | Roles with draft permission edits not yet saved |
| **Avg Coverage** | Average share of the permission catalog granted |

**Refresh** reloads the matrix.

### Catalog controls

| Control | Meaning |
| --- | --- |
| Search | Filter by role name |
| **Table** / **Cards** | Layout toggle |
| Add custom role + **Create Role** | New custom role (name like `finance_auditor`) |

Built-in roles are fixed; you edit their permission toggles (where allowed) but you do not delete them.

### Role cards / rows

Each role shows permission count (for example `89/89`), assigned user count, **Built-in** or **Custom**, sync status, and a **Coverage** bar. Open a card to edit permissions in the side panel.

---

## 2) Built-in vs custom

Typical built-in names you will see (labels may vary slightly by tenant catalog):

| Role | Intent |
| --- | --- |
| **ADMIN** | Full tenant administration, including audit |
| **EDITOR** | Broad build/operate without full admin |
| **Developer** / **DEVELOPER** | Builder-focused subset |
| **VIEWER** | Read-heavy, limited mutate |
| **EndUser** / chat-oriented built-ins | Narrow chat / end-user surfaces |

**Custom** roles (for example `ADMINISTRATOR` in sample data) are tenant-created: rename, delete, and permission map in the side panel.

---

## 3) Side panel (read carefully)

Open a role. In the panel you can:

- Toggle individual permissions (grouped)
- **Reset** draft changes
- **Save Role** to persist
- **Rename** / **Delete Role** for custom roles only
- Assign a user to this role (needs users write)

Do not leave **Unsaved** coverage in production. Confirm after save that [User Management](./user-management.md) still shows the intended role on each person.

---

## 4) Least-privilege scenarios

| Scenario | Approach |
| --- | --- |
| **Chat-only operator** | VIEWER or EndUser-style role; no MCP deploy write |
| **Workflow builder** | Editor or custom role with ambient + skills write, without user audit |
| **Security reviewer** | Read roles + User Audit only for ADMIN accounts |
| **External auditor** | Custom role with metrics/audit read only if your catalog allows |
| **Break-glass admin** | Keep ADMIN count small; use User Audit after changes |

---

## If something looks wrong

| What you see | What to check |
| --- | --- |
| Cannot open page | `api.rbac.read` |
| Save Role disabled | `api.rbac.write`; check Unsaved KPI |
| Cannot delete a role | Built-in roles are protected |
| User still blocked after Save | Sign out/in; confirm role on User Management |
| Cannot grant audit permission | `api.audit.read` is ADMIN-only |

---

## Related

- [User Management](./user-management.md)
- [User Audit](./user-audit.md)
- [Core Workflows](./core-workflows.md)
- [Product Navigation](./product-navigation.md)
