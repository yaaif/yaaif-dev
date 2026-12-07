---
title: "Skills"
---

# Skills

> **2.x presentation:** This deep dive retains the detailed object, API, and operational guidance. Use [Product navigation and the current Admin UI](./product-navigation.md) for the latest layout. Current sanitized screenshots replace relevant legacy captures; outdated images containing tenant data are not carried forward.

Routes: `Skills` (`/admin/skills`), `Advanced Skills` (`/admin/advanced-skills`), `Skill Graph` (`/admin/skill-graph`), `Skill Benchmarking` (`/admin/skill-benchmark`).

Skills are playbooks agents load at runtime: instructions, tool bindings, and optional ABAC. The catalog distinguishes **definition** (enabled in the tenant) from **runtime** (loaded in agent memory). Frontmatter `tools` / `allowed-tools` must use real registered MCP tool names only. Prefer creating or editing a skill from a [Scenario](./scenarios.md) slot so the chapter stays on the spec.

Related: [Agents](./agents.md) (mapping), [MCP](./mcp.md) (tool hosts and credential profiles). Day-2 from an IDE: [Maintain and improve Scenarios from an AI IDE](./maintain-from-ide.md).

## Catalog (`/admin/skills`)

![Current 2.x Skills catalog; customer playbooks are masked](./images/admin-ui/06-skills.png)
Header: Refresh catalog, **Validate all**, strict validation toggle, sync/reset from folder, **Create Skill** (AI generator). Links to Advanced, Graph, and Benchmark.

Runtime banner: **Reload agent memory** — tenant-wide refresh so in-memory agents match the published library. Use this after publish.

URL-backed filters: search (`skill_q`), runtime (all / loaded / not loaded / stale), mapping (all / mapped / unmapped), pagination.

| Row or card action | What it does |
| --- | --- |
| Open | Skill side panel |
| Enable / disable | Toggle definition in the tenant |
| Benchmark | Run or open per-skill benchmark |
| Fullscreen editor | Jump to Advanced Skills for that pack |
| Jump links | Open linked agent, user, or MCP tool |

## Skill side panel (`/admin/skills/{id}`)

| Tab | Actions |
| --- | --- |
| Skill Properties | Metadata, description, model, hierarchy, enable/disable, delete |
| Skill instructions | Markdown body and live preview |
| Tools | Bind local and external MCP tool names (registered names only) |
| Credentials | Named MCP credential **profile** refs — not raw secrets. Profiles live on the server; see [MCP](./mcp.md) |
| Commands | Slash-command aliases |
| Agents | Map or unmap chat agents |
| Users | ABAC — restrict the skill to selected users |
| Teams | Team-scoped access |
| Scheduling | Skill tolerations and scheduling rules |

Also: validation results, AI skill generator side panel.

Do not author skill-pack `credentials.yaml`. Bind secrets on the MCP server credential profile (field map + arg injection).

## Advanced Skills (`/admin/advanced-skills`)

File-tree editor over the skill pack (Monaco). Authors edit `SKILL.md` and siblings on a branch, then publish to the team library.

| Action | What it does |
| --- | --- |
| Save | Write files on the current branch |
| Publish | Push pending files with an optional note |
| Branch picker | Switch sandbox / branch; reload branch memory |
| Git status / refresh | See dirty files and remotes |
| Promote / compare | Branch admin: promote or compare sandbox branches |
| Create skill | Scaffold a pack in the tree |
| AI assistant | Optional guided edits |

After publish, return to `Skills` (`/admin/skills`) and **Reload agent memory**.

## Skill Graph (`/admin/skill-graph`)

Hierarchical map of the same catalog: domain clusters, `depends_on` edges, related-skill edges, usage heatmap.

- Search nodes. Time-window presets for heat.
- Stats: nodes, edges, domains, linked/active usage.
- Node size is connection count; heat is selection in the window.
- Node popup → **Open skill panel**.

## Skill Benchmarking (`/admin/skill-benchmark`)

Production telemetry for prompt tuning — not a lab-only eval.

| Action | What it does |
| --- | --- |
| Time window / refresh | Reload catalog + metrics |
| Scorecard | Sort, baseline, min-runs filter so low volume does not dominate |
| Revision A/B | Compare revisionA vs revisionB; add/remove compare skills |
| Detail | Open LLM Sessions, skill panel, or editor; copy share link; jump to regressions |

Revision regressions call out a disk-hash change that moved tokens or fail rate so a prompt edit can be rolled back against live traffic.

## When to use which surface

- Day-to-day enable, map, reload: Skills catalog.
- Edit `SKILL.md` and publish: Advanced Skills.
- See unused clusters or dependency edges: Skill Graph.
- Decide whether a prompt revision hurt fail rate: Skill Benchmarking.
