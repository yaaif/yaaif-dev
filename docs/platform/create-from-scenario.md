---
title: "Create catalog objects from a Scenario"
---

# Create catalog objects from a Scenario

> **2.x presentation:** This deep dive retains the detailed object, API, and operational guidance. Use [Product navigation and the current Admin UI](./product-navigation.md) for the latest layout. Current sanitized screenshots replace relevant legacy captures; outdated images containing tenant data are not carried forward.

This is the end-user how-to for assembling a business use case in the Admin UI. You start with a **Scenario**, then create and connect every live object the use case needs: an MCP tool server, credential profiles, agents, workflows, and skills. When you finish, a person can chat (or a trigger can fire), tools run with secrets injected, and optional human approval sits in the graph.

You need Admin UI access and, optionally, Cursor, Codex, or Claude Code with the YAA\F plugin. Same create path from the IDE: [Create catalog objects from an AI IDE](./create-from-scenario-ide.md). After go-live, update skills / MCP / workflows from the IDE: [Maintain and improve Scenarios from an AI IDE](./maintain-from-ide.md).

Screenshots below are from an **example tenant**. Names on cards are sample catalog objects, not platform defaults.

Catalog pages are reference lists of buttons and tabs. Use this page to **do the work**, then open a catalog page when you need every control on that screen:

- [Scenarios](./scenarios.md) — wizard, slots, Apply / Adopt / Publish
- [Agents](./agents.md) — chat, ambient, and desktop workers
- [Workflows](./workflows.md) — why graphs exist, designer, signal rules, schedules
- [Skills](./skills.md) — playbooks, publish, reload
- [MCP](./mcp.md) — servers, hosts
- [MCP deployments](./mcp-deployments.md) — Deploy MCP Server, status, logs
- [Architecture](./architecture.md) — platform, MCP to ERP, desktop agents

## Who this is for

- Tenant admins who own a use case and will click through Admin UI
- Builders who continue the same Scenario from **Open in IDE**
- Someone who has used [Getting Started](./getting-started.md) (signed in, tenant selected, at least one model ready)

If you only need to add one extra skill to an existing live agent, you can stay on `Skills` (`/admin/skills`). If the work spans chat + tools + a long-running workflow, start here.

## Why a Scenario (spec-driven)

A Scenario is **spec-driven development** for one business use case. You write the **spec** first (outcome, must-requirements, planned seats), then create **live catalog objects** into those seats. The spec stays the system of record. The catalog objects are what actually run.

In APIs this object is an Agent Spec. In Admin UI it is `Scenarios` (`/admin/scenarios`). Same thing.

### Why start from a spec instead of creating objects first

Without a Scenario, people usually open Agents, Skills, and MCP Registry and create whatever they need. That works for a one-off skill. It fails as soon as a use case has more than one moving part.

| What the spec gives you | Why that matters |
| --- | --- |
| **One folder for the use case** | Chat agent, workflow, MCP, skills, and approvals are listed together. You can see what is missing (coverage %, unmapped slots) instead of hunting five catalogs. |
| **Plan before you build** | Slots are seats: “we will have a chat agent named Invoice chat.” You can review the architecture with a colleague before anything is live. |
| **Objects stay attached** | Create with the Scenario id and a slot key (Admin UI **Open in IDE**, or the plugin). Later Apply / Adopt / Publish act on the bound set, not random twins. |
| **Spec wins or live wins — you choose** | **Apply to catalog** pushes names and graphs from the spec onto bound objects. **Adopt live catalog** pulls live drift back onto the spec. You never have two silent sources of truth. |
| **Requirements are testable** | Must-requirements plus evidence on **Verify** are what **Activate** looks at. “It feels done” is not the gate. |
| **Same spec from two hands** | Admin UI and Cursor / Codex / Claude Code edit one Scenario. You do not rebuild the use case in the IDE as a second copy. |
| **Safer change** | History, publish, and readiness sit on the Scenario. Deleting an empty Scenario removes planned seats only — it does not wipe live agents or skills. |
| **Reuse without clones** | Search other catalogs first, then bind or reuse. The spec makes “already exists” obvious. |

Create an unbound agent “to try it” and you will own an orphan: it will not show on coverage, Apply will not update it, and the next builder will create a second one.

Harness agents on `Harness Agents` (`/admin/harness-agents`) are a **different** catalog for long-running reusable agents. They are not a Scenario and not a substitute for a workflow slot.

### What “done” means on a Scenario

The spec is not finished when you click **Create scenario**. It is finished when slots are mapped, must-requirements have evidence, you have **Applied** (or knowingly **Adopted**), then **Published** and **Activated**. Until then the use case is a plan, even if some live objects already exist.

## What each catalog object is for

Each object below has one job. Do not merge jobs (for example, do not put passwords in a skill, and do not use a chat agent as the ambient workflow host).

### Scenario

**Purpose:** The spec for one use case — outcome, requirements, architecture slots, and (later) workflow design.

**Why it exists:** So the use case has a name, a coverage bar, and a place to Apply / Adopt / Publish / Activate. Without it you have a pile of catalog rows and no system of record.

**You skip it when:** You are adding one extra skill to an agent that already belongs to a live Scenario. Otherwise start here.

### Slot

**Purpose:** A planned seat on the Scenario (`slot_key` + kind + expected name). **Mapped** means a live object sits in that seat. **Unmapped** means the seat is empty.

**Why it exists:** So you can design the architecture before the objects exist, and so the IDE can create into the right seat instead of inventing a twin.

### Agent

**Purpose:** The worker that actually runs. Type is set once and cannot change.

| Type | Job | Why it is separate |
| --- | --- | --- |
| **Chat** (`skills`) | People talk to it. It loads skills and calls tools. | Conversation needs a model, guardrails, and a skill allow-list. |
| **Workflow** (`workflow`) | Host for ambient graphs. `Workflows` (`/admin/workflows`) will not let you **Create workflow** until this exists. | A long-running graph is not a chat thread. It needs its own host. |
| **Desktop** (`desktop`) | Routes desktop skills to a machine on `Workers` (`/admin/workers`). | Local GUI / CDP / WinUI work cannot run in the cloud agent process. |

**Why agents are not skills:** The agent is who is working (model, policy, mappings). The skill is the playbook that worker loads. One agent usually maps several skills.

### Skill

**Purpose:** The playbook: when to use it, what to say, which **real** tool names it may call, and which credential **profile name** to use. Enable it, map it to the agent, then **Reload agent memory**.

**Why it exists:** Instructions change more often than the agent. You publish a new playbook without recreating the worker. Runtime (loaded / stale) is separate from definition (enabled) so you can see when memory is behind the library.

**Do not** put secrets in `SKILL.md` or `credentials.yaml`. List only tool names you can see on `MCP Registry` (`/admin/capabilities`) → **MCP Tools**.

### MCP server and tools

**Purpose:** The tool host. Agents never call SAP, mail, or your API directly. They call **registered tool names** on an MCP server. You **register** an existing URL or **deploy** an image.

**Why it exists:** Tools are shared across skills and agents. Connection test, import, and health live on the server, not copied into every playbook. Skills that invent tool names fail; the catalog is the allow-list.

**MCP Hosts** (`MCP Hosts` (`/admin/mcp-hosts`)) is the other direction (Claude / ChatGPT connecting *into* YAA\F). Do not use that page to add the tools this use case calls.

### Credentials and credential profile

**Purpose:** The secret lives in `Credentials` (`/admin/credentials`) (OpenBao). The **credential profile** on the MCP server is the recipe: which secret, which fields, which tool arguments get injected. The skill stores only the profile **name**.

**Why three pieces:** So the model never sees the password, ambient runs can use a **shared (tenant)** secret, and you can rotate the secret without editing every skill. **Personal (user)** secrets stay with one person — they are not the ambient default.

### Workflow (ambient graph)

**Purpose:** The long-running path (validate → wait → continue) on `Workflows` (`/admin/workflows`) and `Workflow Designer` (`/admin/workflow-designer`). It belongs to the workflow agent.

**Why it exists:** Multi-step work that must survive a closed chat, a wait, or a human gate is a graph, not a longer prompt. Designer, runs, and triggers attach to this object.

### HITL approval strategy

**Purpose:** Who must decide, and what happens on approve / reject. Published on `Approval rules` (`/admin/approval-strategy`). Inbox is `Approvals` (`/admin/approvals`).

**Why it is not the workflow:** The graph says *where* to pause. The strategy says *who* and *how*. Reuse one published strategy on several graphs when the same people approve.

Full how-to (stages, scenarios, simulator, inbox): [HITL and approval strategies](./approval-strategy.md).

### Triggers

**Purpose:** What starts a workflow when nobody is chatting — schedule, webhook, or event on `Triggers` (`/admin/triggers`).

**Why they are not the graph:** The graph is *what runs*. The trigger is *when it starts*. Chat→ambient skills start a run with `trigger_ambient_workflow` instead of a schedule.

### Workers (desktop only)

**Purpose:** The leased machine that runs desktop skills. Map them on `Workers` (`/admin/workers`) after you have a desktop agent.

**Why they are not the desktop agent:** The agent is the router in the catalog. The worker is the live device. One agent can map to different machines over time.

## What you will have when you are done

A typical chat-plus-workflow use case ends with all of the following, **attached to one Scenario**:

1. A Scenario in `Scenarios` (`/admin/scenarios`) whose architecture slots are mapped (coverage is not 0%).
2. An MCP server on `MCP Registry` (`/admin/capabilities`) that is enabled, connection-tested, and has imported tools.
3. A named **credential profile** on that server. Secrets sit in `Credentials` (`/admin/credentials`). The skill stores only the profile **name**.
4. One or more **agents** on `Agents` (`/admin/agents`): usually a chat agent, plus a workflow (ambient) agent if work runs in the background.
5. An ambient **workflow** on `Workflows` (`/admin/workflows`), opened in `Workflow Designer` (`/admin/workflow-designer`), optionally with a published HITL strategy.
6. One or more **skills** enabled, mapped to the matching agents, with **Reload agent memory** already run.
7. The Scenario **published** and **activated** after **Apply to catalog** and must-requirement evidence.

## Words you will see

These labels appear in the product. They are not developer jargon you have to invent.

| You see | What it means for you |
| --- | --- |
| **Scenario** | The folder for one business use case. Also called an Agent Spec in APIs. Route: `/admin/scenarios`. |
| **Slot** | A planned seat on that Scenario: “we will have a chat agent named X.” Until something is created into that seat, the slot shows **Unmapped**. |
| **Slot key** | A short id you type once (`chat-agent`, `invoice-mcp`). The IDE uses it so new objects land on the right seat. Use lowercase letters, numbers, and hyphens. |
| **Expected name** | The display name you want the live object to have (for example `Invoice chat`). |
| **Bound / mapped** | The slot has a live catalog object. You can open that object from the slot. |
| **Unmapped** | The seat is empty. Create the object from **Open in IDE** (preferred) or create it in the catalog and attach it later. There is no Bind button on the architecture tree. |
| **MCP server** | A tool host. Agents do not call SAP or your API directly; they call tools on this server. |
| **Tool name** | The registered name in the catalog (for example `get_invoice`). Skills may only list names that already exist. |
| **Credential profile** | A named recipe on the MCP server: “use this secret, inject these fields into these tool arguments.” |
| **Shared (tenant)** | A secret the whole tenant can use (chat, ambient, shared desktop). Required for ambient-safe defaults. |
| **Personal (user)** | A secret that belongs to one person. Only personal skills or personal workers may use it. |
| **Chat agent** | Agent type `skills`. Conversational worker. |
| **Workflow agent** | Agent type `workflow`. Host for ambient graphs. The Workflows catalog needs this before **Create workflow**. |
| **Desktop agent** | Agent type `desktop`. Routes desktop skills to `Workers` (`/admin/workers`). |
| **Apply to catalog** | Push Scenario names and workflow graphs onto already-bound objects (spec → live). |
| **Adopt live catalog** | Pull live names/graphs back onto the Scenario. Use only when the live side should win. |
| **Reload agent memory** | After you publish a skill, running agents still have the old playbook until you reload. |

Harness agents on `Harness Agents` (`/admin/harness-agents`) are a **different** catalog. Do not use one instead of a Scenario workflow slot.

## How the pieces connect

![How Scenario pieces connect — chat, skill, MCP, secrets, ambient, HITL](./images/diagrams/scenario-pieces.svg)

Plain sequence:

1. A person talks to the **chat agent**, or a schedule/webhook starts the **workflow**.
2. The agent loads a **skill** (instructions + allowed tool names).
3. When the model calls a tool, the **MCP server** runs it. The **credential profile** injects secrets so the model never sees the password.
4. If the skill is a chat→ambient orchestrator, it lists workflows and **triggers** the ambient graph. The graph runs on the **workflow agent**. An **Approval** node can pause for a human on `Approvals` (`/admin/approvals`).

## Worked example used below

Not a platform default — only a running example so field values are concrete.

**Outcome:** A controller pastes an invoice number in chat. Chat validates the invoice through an MCP tool, then starts an ambient clearance workflow. The graph pauses for a finance approver, then continues.

**Suggested names** (change them to your domain):

| Slot key | Kind you type | Expected name |
| --- | --- | --- |
| `chat-agent` | `agent` | Invoice chat |
| `workflow-agent` | `agent` | Invoice clearance host |
| `clearance-workflow` | `workflow` | Invoice clearance |
| `invoice-mcp` | `mcp_server` | Invoice MCP |
| `finance-approval` | `approval` | Finance clearance approval |
| `chat-orchestrator` | `skill` | invoice-clearance-chat |

You can add a desktop agent/skill later if a local GUI is required. Skip HITL slots if nobody needs to approve.

## Before you start

Work through this list in order. If a row fails, fix it before creating objects.

1. Open `Control Center` (`/admin/control-center`) and sign in. The top bar shows the **active tenant**. If the name is wrong, switch tenant before you create anything — objects are tenant-scoped.
2. Open `About` (`/admin/about`) and confirm services you need are up (api-server, agent-service, and deployment-service if you will **Deploy** an image).
3. Open `AI models` (`/admin/llm-models`). At least one model should be ready (not waiting on a missing provider key). You will pick this model on each agent.
4. Open `Credentials` (`/admin/credentials`). The page should load. If OpenBao is down, you can still draft a Scenario, but you cannot store secrets or finish credential mapping.
5. Open `Guardrails` (`/admin/guardrails`) and note whether agents inherit the tenant default. You rarely need a custom policy on day one. How-to: [Guardrails](./guardrails.md).
6. Confirm you can write. You need `agent.specs.write` plus write access to agents, skills, MCP, workflows, and credentials. If **Create scenario** is missing or buttons stay disabled, ask an admin for those permissions.
7. Search before you create:
   - `Scenarios` (`/admin/scenarios`) — is this use case already a spec?
   - `MCP Registry` (`/admin/capabilities`) — does the MCP server already exist?
   - `Agents` (`/admin/agents`) / `Skills` (`/admin/skills`) / `Workflows` (`/admin/workflows`) — can you reuse instead of duplicate?
8. Decide **register vs deploy** for MCP:
   - **Register** — the server is already running (another team’s URL, or a local process you can reach).
   - **Deploy** — YAA\F should start the container/image via deployment-service.

## Recommended order

Fill slots in this order. You may create **empty agent shells** early. Do not write skills until tools exist and you can copy their **real** names.

| Step | Do this | Why this order |
| --- | --- | --- |
| 1 | Create the Scenario and slots | Every later object should sit on a seat. |
| 2 | Register or deploy MCP and import tools | Skills may only name tools that already exist. |
| 3 | Store secrets and create the server credential profile | Tools fail closed without a ready profile. |
| 4 | Create agents from slots | Workflows need a workflow-type agent. Skills need somewhere to map. |
| 5 | Create the workflow and HITL strategy | Designer and **Create workflow** require the ambient host. |
| 6 | Author skills, map them, reload memory | Last, because tools and agents must already exist. |
| 7 | Apply, record evidence, publish, activate, smoke-test | Makes the Scenario the live system of record. |

Two tracks on every step:

- **Admin UI** — click-by-click.
- **Open in IDE** — same outcome from Cursor / Codex / Claude Code. Install: `npx -y @yaaif/platform-mcp@1.3.5 --install --client cursor|claude|codex` ([Cursor](./cursor-plugin.md), [Codex](./codex-plugin.md), [Claude Code](./claude-plugin.md)).

If the use case is large (several agents, HITL, new MCP), prefer **Open in IDE** and `/yaaif-plan`: the plugin writes a plan, waits for your approval, then creates objects with the Scenario id attached.

---

## 1) Create the Scenario

**Where:** `Scenarios` (`/admin/scenarios`) (`/admin/specs` is an old alias for the same page).

**What this step is for:** You are not creating the chat bot yet. You are creating the **use-case record** and the empty seats (slots) that later objects will fill.

### What you should see

The catalog has metric tiles (Tenant Total, Active, In progress, Slot coverage %) and a table or card list. Each row shows name, slug, outcome, a coverage bar, lifecycle status (`draft`, `implementing`, `active`), and updated time.

![Current 2.x Scenarios catalog; customer content is masked](./images/admin-ui/02-scenarios-catalog.png)
### Admin UI — create wizard

1. Select **Create scenario**. A side panel opens titled **Create scenario**. The subtitle is the current step: **Intent → Requirements → Architecture → Review**. Footer buttons: **Cancel**, **Back**, **Continue** / **Create scenario**.
2. **Intent**
   - **Name** (required). Example: `Invoice exception reviewer`.
   - **Slug** (required). The UI fills this from the name (`invoice-exception-reviewer`) until you edit it. Use lowercase letters, numbers, and hyphens only. The slug must be unique in the tenant. You will search and talk about the Scenario by this slug later.
   - **Outcome**. What should be true in production when this use case works. Example: `Controllers validate an invoice in chat and a finance approver clears posting in an ambient workflow.`
   - **Continue** stays disabled until Name and Slug are filled.

3. **Requirements**
   - Helper text: add the **must** requirements that prove the Scenario is complete. You can refine them later.
   - **REQ key** — example `REQ-1`. Keys are stored uppercase and must be unique.
   - **Title** — example `Chat can validate an invoice number`.
   - **Acceptance criteria** — one criterion per line. Example:
     - `Controller pastes an invoice number and gets a validation result.`
     - `Ambient run pauses for the finance approver.`
   - Select **Add requirement**. The requirement appears as a card (mono key + title). Add at least one must requirement if you intend to activate later — activation wants evidence on musts.
   - You may **Continue** with zero requirements, but you will block on Verify later.
4. **Architecture**
   - Helper text: plan only the catalog objects this Scenario needs. Bind them after creation.
   - **Slot key** — example `chat-agent` (placeholder in the UI looks like `agent.intake`). Lowercased for you.
   - **Kind** — type one of: `agent`, `ambient_agent`, `workflow`, `skill`, `mcp_server`, `approval`. Default is `agent`.
   - **Expected object name** — example `Invoice chat`.
   - Select **Add slot**. Repeat for every row in the worked-example table (or your own set). Slot keys must be unique.
   - You can add more slots later on the Architecture tab. It is better to add the ones you know now so coverage is honest.
5. **Review**
   - You see a count: *N requirement(s), M planned slot(s)*. Publishing and activation stay gated by readiness.
   - Select **Create scenario**. The button shows **Creating…** then the panel closes.
6. Open the new row. You land on `/admin/scenarios/{id}`.

### After create — the detail page

Header badges: status (`draft`), revision, version, slug, source, Scenario-driven.

**Readiness** strip (top of the panel):

- Text such as `N blocker(s) to resolve` with bullet messages, or `Ready to activate` when everything is done.
- Actions you will use at the end, not now: **Apply to catalog**, **Adopt live catalog**, **Publish**, **Activate**.
- **Open in IDE** — Cursor, Codex, or Claude Code, with this Scenario already selected.
- **Delete scenario** appears only when nothing is bound and the spec is not active. Delete removes the Scenario and planned slots. It does **not** delete catalog objects.

Summary tiles: Slots, Mapped, Coverage, Skills. After create, Mapped is `0` and Coverage is `0%`. That is expected.

Tabs you will use:

| Tab | What you do there |
| --- | --- |
| **Overview** | Edit name/outcome (**Edit brief** / **Save draft**). Story and skill chapters fill in as architecture grows. |
| **Requirements** | Edit REQ title, statement, acceptance. **Save requirement**. |
| **Architecture** | Slots grouped by kind. Filter chips and search. **Unmapped** until an object is created into the slot. **Save slot** after editing expected name. When mapped, **Open bound entity** jumps to the live object. |
| **Verify** | Conflict cards and must-requirement evidence (**Mark passed** / **Record failure**). |
| **Runtime** | Later: sessions, tokens, ambient runs. Not a legal conformity view. |
| **History** | Publishes, diffs, **Adopt mapped**. |

**Do not** leave this Scenario and create a random agent on `Agents` (`/admin/agents`) “to try it.” That agent will not sit on a slot unless you attach it later.

### How you know step 1 worked

- The Scenario appears in the catalog search by name or slug.
- Architecture lists every slot you added, each **Unmapped**.
- Readiness shows blockers (unmapped slots, missing evidence). That is normal.

### If something looks wrong

| You see | What to do |
| --- | --- |
| `Use a lowercase slug with letters, numbers, and hyphens.` | Fix the slug. No spaces or underscores. |
| `Failed to create scenario` / duplicate slug | Search the catalog; open the existing spec or pick a new slug. |
| **Create scenario** missing | You lack `agent.specs.write`. |
| You created the wrong slots | Add or edit slots on **Architecture** (**Save slot**). Empty extra slots can stay planned. |

### Open in IDE

1. On the spec header, select **Open in IDE** and choose Cursor, Codex, or Claude Code.

2. Stay in the IDE. The prompt already includes `/yaaif-scenario` and the Scenario id. Do not paste Admin UI URLs back into the chat for the same object.
3. For a net-new multi-object use case, say you want `/yaaif-plan`. Approve the written plan before the plugin creates objects.

---

## 2) MCP: register or deploy

**Where:** `MCP Registry` (`/admin/capabilities`). Deployments: [MCP deployments](./mcp-deployments.md) (`/admin/capabilities/deployments`).

**What this step is for:** Skills cannot guess tool names. The server must exist, the connection must succeed, and tools must be **imported** into the tenant catalog.

Prefer filling the Scenario slot `invoice-mcp` (kind `mcp_server`) so the server stays on the architecture tree.

### Choose a path

| Situation | Path |
| --- | --- |
| Server already has a URL you can reach | **Register** (**Add MCP Server**) |
| You have a container image and deployment-service is healthy | **Deploy MCP Server** |
| Server already exists in this tenant | Reuse it. Bind it to the slot from the IDE (`spec_id` + `slot_key`) instead of creating a second server |

### Register an existing endpoint

1. Open `MCP Registry` (`/admin/capabilities`). You should see **MCP Servers** and **MCP Tools**.

2. Select **Add MCP Server**. A side panel opens.
3. Fill:
   - **Server name** — example `Invoice MCP` (match the slot expected name when you can).
   - **Transport** — `STREAMABLE_HTTP` (usual) or `SSE`. Do not pick raw `HTTP`. Use `COMMAND` only for a local process the platform is allowed to spawn.
   - **Endpoint** — full MCP URL (for HTTP/SSE). Example `https://tools.example.com/mcp`.
4. **Test** the connection. Wait for success. The UI blocks save if you have not tested (`Test the MCP connection before saving this server.`).
5. **Discover** tools. Tick the tools this use case needs. You must select at least one if you are importing on add (`Select at least one MCP tool to import.`).
6. Save / add the server. Prefer a mode that registers the server **and** imports the selected tools.
7. Back on the registry, confirm:
   - The server is enabled.
   - Validation is not a red error (broken localhost, stale URL).
   - The tools appear under **MCP Tools** with the **exact names** you will put in the skill.

On an existing server: open it → **Remote tools** → **Discover/refresh** → select missing tools → import. Use **Cleanse** on **Linked tools** only to remove orphans, not to delete tools you still need.

### Deploy a new server

1. Confirm deployment-service in `About` (`/admin/about`). If it is down, register an already-running endpoint instead.
2. On `MCP Registry` (`/admin/capabilities`), select **Deploy MCP Server**. You go to `/admin/capabilities/deployments?create_deployment=1`. Screenshots and every field: [MCP deployments](./mcp-deployments.md).

3. Fill:
   - Image (and tag) the environment can pull.
   - Registry credential if the image is private (a `Credentials` (`/admin/credentials`) entry of kind container-registry, not a chat secret).
   - Env / header secret maps — point at OpenBao-backed credentials; do not paste passwords into the form.
   - Deployment method: `docker_compose` or Kubernetes. Leave blank to use the tenant default.
   - Turn **auto-register** and **auto-import tools** on.
4. Select **Save & Deploy**. On Kubernetes the same action is labeled **Save & Start Flow**.
5. Watch phase: `draft` → `deploying` (or `sync_pending` on GitOps) → `running`. While deploying, Deploy stays disabled and you may see `Retrying N/M`.
6. Do **not** import tools from `failed` or still-`deploying` rows. Open logs from the deployment row if it fails (image pull, health, registry auth).
7. When `running`, open `MCP Registry` (`/admin/capabilities`) and confirm the generated endpoint and imported tools.

### If this MCP calls YAA\F platform APIs

Some tools call context-store, approvals, ambient HTTP, or local-tools. Those calls are **not** the user’s login.

1. Open `API Keys` (`/admin/api-keys`).
2. Create a key with the **least** scopes the tool needs.
3. Bind the key to **this** deployment.
4. Copy the plaintext **once** and finish the bind immediately. Do not paste it into `SKILL.md`, chat, or a ticket.

Never put these in MCP environment variables:

- Platform S2S client secrets
- Desktop worker `connection_key`
- AI Gateway bearer keys (`AI Gateway` (`/admin/ai-gateway`) is for downstream apps, not MCP pods)

### How you know step 2 worked

- Scenario MCP slot is mapped, or you are ready to attach the server from the IDE.
- **Test** succeeded.
- `MCP Registry` (`/admin/capabilities`) → **MCP Tools** lists the names you expect.
- You can open a tool and, if offered, **Test** it (live).

### If something looks wrong

| You see | What to do |
| --- | --- |
| Connection test fails | Endpoint, TLS, network path from the platform to the server. Localhost on your laptop is not reachable from a cluster. |
| Server saved, zero tools | Discover/refresh and import. Auto-import only runs when the deploy finished `running`. |
| Validation error on the card | Fix the stale URL; do not ignore it and hope the workflow works. |
| Deploy stuck on `deploying` | Logs on the deployment row. Registry credential, image name, health. |
| Duplicate server | Reuse and bind. Do not register the same URL twice. |

### Open in IDE

From the Scenario: fill the MCP slot (`/yaaif-new-mcp` or the approved plan). The plugin should pass the Scenario id and `invoice-mcp` (or your slot key). Ask it to preflight deployment settings before deploy.

---

## 3) Map credentials

**Where:** `Credentials` (`/admin/credentials`) for the secret; MCP server **Credential profiles** for the recipe; skill **Credentials** tab later for the **name** only.

**What this step is for:** The model must never see passwords. You store the secret once, attach it to a **named profile** on the MCP server, and tell tools which arguments receive injected values.

Do **not** create a `credentials.yaml` file in a skill pack. Do **not** paste API keys into `SKILL.md`.

Policy detail: [MCP credential profiles](../reference/mcp-credential-profiles.md).

### 3a. Store the secret

1. Open `Credentials` (`/admin/credentials`).
2. Create a credential (create action on the catalog). The panel title describes **Create credential metadata and initial OpenBao secret values.**
3. Choose **Scope**:
   - **Shared (tenant)** — default for this guide. Chat, ambient, and shared desktop can use it. Required for `static_only` profile bindings and for ambient-safe defaults.
   - **Personal (user)** — only for a personal skill or a personal desktop worker. Ambient graphs that run without that user will fail closed.
4. Pick the **kind** that matches the system (for example `sap`, `oauth2`, `bearer`, `basic`, `mcp-http`). Fill the fields the kind asks for. The UI shows secret inputs on create; it will not show those values again later.
5. Save. Confirm the row shows version and status, badge **Shared (tenant)** or **Personal (user)**.
6. To change values later, **rotate** — do not create a second credential unless you mean to.

### 3b. Create the profile on the MCP server

1. Open `MCP Registry` (`/admin/capabilities`), open **Invoice MCP** (your server).
2. Open the **Credential profiles** tab.
3. Create a profile. Name it a lowercase slug, for example `default` or `finance-shared`. Names are canonical lowercase slugs; renaming later creates a new name and reassigns references.
4. Set this profile as the **server default** if chat and ambient should use it without a special skill override.
5. Add **bindings**:
   - Which credential (the Shared one from 3a).
   - Selection policy: `static_only` (always that tenant credential) is the simplest for shared chat/ambient. `user_skill_static` allows a personal preference, then skill fill, then static fallback.
   - **Field map** — which logical fields come from the credential.
   - **Arg injection** — which exact tool argument names receive those values. The platform rejects constants and “just put it in the prompt.”
6. Some screens offer autofill suggestions for field map / inject map from the tool schema. Review them; do not accept a mapping you do not understand.
7. Save. Readiness on the profile should move toward **ready**. **blocked** / `profile_not_ready` means a binding is incomplete.

### Ambient-safe default

If step 5 will run an ambient workflow, the **default** profile must have a **Shared (tenant)** fallback. A personal-only default fails on ambient runs (`ambient_default_lacks_tenant_wide_fallback` and similar notes). Shared chat can use the same default.

### 3c. Point the skill at the profile (after step 6)

You cannot finish this until the skill exists. When it does:

1. Open the skill → **Credentials**.
2. For the linked MCP server, set the **profile name** (`default` or `finance-shared`). Optional fills apply only to `user_skill_static` slots.
3. Confirm you still do not see secret values on this tab.

User-level pin preferences (if your tenant uses personal skills) live on a separate preferences card — not in the skill pack.

### What belongs where

| Surface | What you put there | What you never put there |
| --- | --- | --- |
| `Credentials` (`/admin/credentials`) | The secret, scope, rotation | Skill instructions |
| Server **Credential profiles** | Profile name, default flag, field map, injection | Passwords in the profile JSON as plaintext |
| Skill **Credentials** | Profile **name**, optional fills | `credentials.yaml`, API keys, tokens |
| `API Keys` (`/admin/api-keys`) | Scoped key if the MCP calls platform APIs | S2S / desktop / AI Gateway keys |

### How you know step 3 worked

- Credential row exists; scope is what you intended.
- Server profile exists, is default if needed, readiness is not blocked.
- A tool test that needs auth succeeds (or fails with a clear `credential_*` / `profile_not_ready` code you can fix — not a silent empty password).

### If something looks wrong

| You see | What to do |
| --- | --- |
| `credential_not_found` | Profile points at a deleted or wrong credential. |
| `credential_ambiguous` | More than one eligible personal credential and no preference. Pick one preference or reduce to a single shared credential. |
| `profile_not_ready` | Finish bindings; Shared credential required for `static_only`. |
| Ambient run cannot resolve credentials | Default profile needs a Shared (tenant) fallback. |
| Skill still has a `credentials.yaml` | Remove it. Move injection onto the server profile. |

### Open in IDE

Ask the plugin to attach the server default profile after deploy. Do not paste the secret into the chat. If you create an API key, bind it in the same sitting.

---

## 4) Create agents from slots

**Where:** `Agents` (`/admin/agents`). Prefer starting from the Scenario **Architecture** slot so the new agent is mapped.

![Current 2.x Agents catalog; customer configuration is masked](./images/admin-ui/03-agents-catalog.png)
**What this step is for:** Agents are the workers people talk to (chat), the host for graphs (workflow), or the router to desktop machines (desktop). **Type is set once and cannot change.**

### Which types you need

| Type you pick | Badge | Create it when |
| --- | --- | --- |
| `skills` | Chat agent | People will converse and run skills |
| `workflow` | Ambient | You will have an ambient graph |
| `desktop` | Desktop-agent | A skill must run on a worker machine |

For the invoice example: create **Invoice chat** (`skills`) and **Invoice clearance host** (`workflow`). Skip desktop unless you have a GUI step.

### Admin UI

**Preferred:** On the Scenario **Architecture** tab, open the unmapped `chat-agent` slot and use **Open in IDE** / **Create in IDE** so the plugin passes the slot key.

**If you create from the Agents catalog:**

1. Select **Create Agent**. The side panel opens (header **Create in IDE** is also offered).
2. **Agent Properties**
   - **Name** — `Invoice chat` (match the slot expected name).
   - **Description**, optional logo.
   - **Enabled** — you can save enabled.
   - **Agent type** — `skills` / `workflow` / `desktop`. Choose carefully.
   - Channel connectors (Teams, email) only if this tenant already configured them.
3. **Runtime Config**
   - Model: pick the ready model from `AI models` (`/admin/llm-models`), or skill-optimal selection if you use that pattern.
   - Guardrail: inherit tenant default unless this use case needs a named policy from `Guardrails` (`/admin/guardrails`).
   - Workflow agents also show ambient runtime policy (inherit is fine to start).
4. **Prompt & Memory**
   - **Goal prompt** — one short paragraph: what this worker is for. Example: `Help controllers validate invoice numbers and start clearance. Do not post without a triggered workflow.`
   - Leave skill-repo pin empty unless you must freeze a git revision.
5. **Skill Mapping** — leave empty until step 6. An empty allow-list means **no skills may run**. That is OK for a shell.
6. **Save**. Repeat for the workflow agent with type `workflow`.
7. Attach the new agent to the Scenario slot from the IDE, or later **Adopt mapped** on History. Isolated lab agents are the only unbound exception.

Desktop agent extras (only if you created type `desktop`):

- **Desktop Workers** — map skills to `Workers` (`/admin/workers`) **after** the desktop skill exists.
- **Scheduling** — cron that enqueues desktop work. Optional.

### How you know step 4 worked

- Both agents appear on `Agents` (`/admin/agents`), enabled, with the correct type badge.
- Scenario slots `chat-agent` and `workflow-agent` show mapped (or you have a follow-up to bind).
- You can open the agent and see the model and guardrail.

### If something looks wrong

| You see | What to do |
| --- | --- |
| Wrong type after save | Type is immutable. Create a new agent with the right type; update the slot expected name; do not keep using the wrong one. |
| Agent exists but slot still Unmapped | Create/bind via IDE with `spec_id` + `slot_key`, or **Adopt mapped** after the object exists. |
| Create Agent disabled | Missing agent write permission. |

### Open in IDE

Ask: *Fill the unmapped `chat-agent` slot, then the `workflow-agent` slot, using this Scenario id and each slot key.* Do not create a second chat agent with a similar name.

---

## 5) Workflows and HITL

**Where:** `Approval rules` (`/admin/approval-strategy`), `Workflows` (`/admin/workflows`), `Workflow Designer` (`/admin/workflow-designer`), `Triggers` (`/admin/triggers`).

![Current 2.x Workflows catalog; customer mappings are masked](./images/admin-ui/05-workflows.png)
**What this step is for:** Long-running work (validate → wait for finance → continue) is a **graph**, not a long chat. The graph must belong to the workflow agent from step 4.

**Create workflow** on the catalog is disabled until a workflow-type agent exists and you map the graph to it.

### 5a. Approval strategy (if a human must decide)

1. Search `Approval rules` (`/admin/approval-strategy`) for an existing published strategy (reuse when the same people approve).
2. Otherwise **create**:
   - Name — `Finance clearance approval`.
   - Approver identity your tenant uses (email).
   - Object type for a graph pause is `WORKFLOW_PAUSE` when the form asks.
   - **Publish** (and do not leave it as a draft the node cannot use).
3. Attach it to Scenario slot `finance-approval` from the IDE.

Designer **Approval** / **HOTL** nodes are **not** the same object as this strategy. The node **selects** the published strategy. `Approvals` (`/admin/approvals`) is the inbox where humans decide.

### 5b. Create the graph

1. Prefer the Scenario workflow slot, or `Workflows` (`/admin/workflows`) → create.
2. Map **Ambient-agent mapping** to **Invoice clearance host**.
3. Set:
   - **Enablement** — on when you are ready to test.
   - **Async** — inherit from agent unless you must force async/sync.
   - **Execution** — `dry-run` for the first test, `active` when you mean it.
   - **Approval / ingest policy** — `required` if a human must admit the run, `auto-run` for tests, or inherit.
4. Save. Row actions: **Designer**, **Runs**.

### 5c. Draw the canvas

1. Open `Workflow Designer` (`/admin/workflow-designer`) from the row or the Scenario slot.
2. **Save** often. **Undo / redo** and **Reload from saved** are in the header. **Canvas / JSON** toggles the raw graph if you need it.
3. Drag from the palette:

   | Group | Use for |
   | --- | --- |
   | Logic | IF, Switch, Merge, Wait, Try, Catch |
   | Actions | Skill, Set Context, Tool Call, Trigger Workflow, Desktop Task, Context Store, File Artifact, For Each |
   | Messages | Email, Teams, Notify, Webhook |
   | Human | **Approval** (pause and decide), **HOTL** (inform only) |
   | Terminal | Error, Do nothing |

   The engine strip (Admit, Policy, Persist) is platform machinery. You do not author those as business steps.

4. For the invoice example: Tool Call or Skill to validate → **Approval** (finance strategy) → on approved, continue posting / notify; on rejected, terminate.
5. On the Approval node, select the **published** strategy from 5a. Do not type a one-off email policy into the node when the Scenario already has a strategy.
6. Header extras you may need:
   - **Ingest approval policy**
   - **Child-workflow allowlist** if this graph triggers another
   - **Webhook host allowlist** for outbound webhooks
   - **Max for-each** so fan-out cannot explode
7. Designer **Test** fires a test ingest without leaving the designer. Use this before you invite real users.
8. **Save**.

### 5d. How the graph starts in production

| Start | Where you configure it |
| --- | --- |
| Chat skill calls `trigger_ambient_workflow` | Step 6 |
| Cron / event / webhook / manual | `Triggers` (`/admin/triggers`) or the workflow **Schedules** tab |
| Designer **Test** | Tests only |

On the workflow **Overview** tab, **Trigger Authorization** lists which chat agents may start this graph via `trigger_ambient_workflow`. Include the Scenario chat agent. Dedupe and cooldown live on **Signal rules**. How-to: [Workflows](./workflows.md).

### How you know step 5 worked

- Workflow row exists, mapped to the workflow agent, enablement as you intended.
- Designer canvas saves and reloads.
- Designer **Test** creates a row on `Workflow Runs` (`/admin/workflow-runs`). How-to: [Workflow Runs and ambient diagnostics](./workflow-runs.md).
- If HITL is in the graph, a pause appears on `Approvals` (`/admin/approvals`) and a decision continues or stops the run.

### If something looks wrong

| You see | What to do |
| --- | --- |
| Cannot create workflow | Create the workflow-type agent first (step 4). |
| Approval node does nothing | Strategy not published, or node not pointing at it. |
| Run never starts | Enablement off, ingest policy `required` with nobody admitting, or caller agent not allowed. |
| You edited the live graph and the Scenario looks old | That is drift. **Apply to catalog** overwrites live with Scenario `workflow_design`. **Adopt** does the reverse. |

### Open in IDE

`/yaaif-new-workflow` (or plan execute) can create the ambient agent if needed, then the graph, with the Scenario id and `clearance-workflow` slot key. Prefer editing `workflow_design` on the Scenario, then **Apply to catalog**, rather than maintaining two different graphs.

---

## 6) Skills, map, and reload

**Where:** `Skills` (`/admin/skills`), `Advanced Skills` (`/admin/advanced-skills`).

![Current 2.x Skills catalog; customer playbooks are masked](./images/admin-ui/06-skills.png)
**What this step is for:** A skill is the playbook the agent loads: when to use it, which **real** tool names it may call, and which credential **profile name** to use. Until you **Reload agent memory**, conversations can still use the old playbook.

### Author the playbook

1. Create from the Scenario `chat-orchestrator` slot, or `Advanced Skills` (`/admin/advanced-skills`) → **Create skill**, or `Skills` (`/admin/skills`) → **Create Skill**.
2. In Advanced Skills you get a file tree. The main file is `SKILL.md`.
3. Frontmatter `tools` / `allowed-tools` must be names you can see today on `MCP Registry` (`/admin/capabilities`) → **MCP Tools**, plus platform local tools when needed.
4. For chat that **starts** the ambient graph, the skill **must** include both:
   - `list_ambient_workflows`
   - `trigger_ambient_workflow`
   Copy those exact local-tool names from the platform catalog. Do not invent aliases.
5. Write instructions a new teammate could follow: when to validate, when to trigger clearance, what to tell the user while the workflow is paused.
6. **Tools** tab on the skill panel: bind only those registered names.
7. **Credentials** tab: profile name from step 3 (`default`). No secret values.
8. **Save** on the branch, then **Publish** (optional note). Publishing updates the team library; it does not by itself refresh running agents.

### Enable and map

1. Open `Skills` (`/admin/skills`). Find the skill. **Enable** it (definition on). Filters: search, runtime (loaded / not loaded / stale), mapping (mapped / unmapped).
2. Open the skill → **Agents**. Map **Invoice chat**.  
   Or open the agent → **Skill Mapping** and link the skill id.  
   Chat skills → chat agents. Desktop skills → desktop agents. Do not map a desktop skill only to a chat agent and expect a worker to run it.
3. Prefer **adding** to the existing allow-list (merge). Replacing the full list can unmap unrelated skills.
4. If you have a desktop skill: on the desktop agent **Desktop Workers** tab (or `Workers` (`/admin/workers`)), attach the worker ids that may run it. Heartbeats must be fresh.
5. Optional: **Users** / **Teams** tabs restrict who may use the skill (ABAC). Leave open unless you need a lock-down.

### Reload

On `Skills` (`/admin/skills`), select **Reload agent memory**. Wait until the banner finishes. Runtime should show the skill **loaded**, not **stale**.

Stale means: the file on disk/library is newer than what agents have in memory. Reload again.

### How you know step 6 worked

- Skill enabled, mapped to the correct agent, runtime **loaded**.
- Agent **Linked Tools** (read-only) lists tools inherited from the skill.
- Scenario skill slot mapped; coverage went up.

### If something looks wrong

| You see | What to do |
| --- | --- |
| Validation errors on unknown tools | Import the tool (step 2) or fix the name. Never invent a name to “make validation pass.” |
| Agent ignores the new instructions | You published but did not reload. |
| Chat cannot start the workflow | Missing `list_ambient_workflows` / `trigger_ambient_workflow`, or the chat agent is not an allowed caller (step 5d). |
| Empty skill allow-list on the agent | No skills run. Map at least the orchestrator. |

### Open in IDE

`/yaaif-new-skill` with the Scenario id and `chat-orchestrator`. Ask the plugin to check tools against the catalog before create, map with merge, then refresh / reload.

---

## 7) Apply, publish, activate, and prove it

**Where:** the same Scenario detail you opened in step 1.

**What this step is for:** Bound objects exist. Now make the Scenario the source of names and graphs, prove must requirements, and turn the use case on.

### Apply (spec → live)

1. Select **Apply to catalog**. A preview/diff opens (names, `workflow_design` graphs).
2. Read the diff. Skill pack files are **not** overwritten by Apply.
3. Confirm with **Apply reviewed changes**.
4. Architecture coverage should stay mapped; drift on names/graphs should clear if the spec was ahead.

Use **Adopt live catalog** (it may show a drifted count) **only** when someone edited the live agent/workflow and you want that to become the Scenario truth. Do not Adopt as the default “I’m done creating” click.

### Verify musts

1. Open **Verify**.
2. For each must requirement, run the real check (chat phrase, trigger-test, approval).
3. **Mark passed** when it worked. **Record failure** with notes if it did not — do not activate over a failed must.
4. Conflict cards (if live and spec disagree): **Keep Scenario**, **Accept live**, or **Merge**.

### Publish and activate

1. Readiness bullets should shrink. **Publish** stays disabled until `can_publish`.
2. Select **Publish**. History keeps the version (patch / minor / major, Stable or release candidate — follow your tenant’s practice).
3. **Activate** stays disabled until `can_activate` (blockers gone, evidence recorded). Then select **Activate**. Status badge becomes `active`.

Do not switch the tenant Scenario policy to `require` until your team uses Apply/Adopt every week. `require` blocks live edits of bound agents/workflows/MCP with HTTP 409.

### Smoke-test like a user

1. `Control Center` (`/admin/control-center`) — inventory shows the new agents, skills, and MCP tools.
2. **Chat:** send the real phrase to **Invoice chat** (for the example: an invoice number). Confirm the skill runs and the tool is called.
3. **Ambient:** Designer **Test** or `Workflow Runs` (`/admin/workflow-runs`). Confirm status (`queued` / `running` / paused / `completed` / `failed`). How-to: [Workflow Runs and ambient diagnostics](./workflow-runs.md).
4. **HITL:** open `Approvals` (`/admin/approvals`), claim/decide once, confirm the graph continues or stops.
5. Open the conversation on `LLM Sessions` (`/admin/llm-sessions`). Use **Third Eye** (request overlay: skill, tools, model, credential). Do not start from a raw log file. How-to: [LLM Sessions, Third Eye, and consent](./llm-sessions-and-third-eye.md).
6. If desktop is in scope: `Desktop Runs` (`/admin/desktop-runs`) plus worker heartbeat on `Workers` (`/admin/workers`). How-to: [Desktop Runs, workers, and session correlation](./desktop-runs.md).

### How you know you are done

- Scenario status `active`, coverage high, readiness “Ready to activate” (or already activated).
- One successful chat path and, if in scope, one workflow path with HITL.
- Third Eye shows the skill, tool, and credential profile you configured — not a missing-profile error.

---

## End-to-end checklist

Print or copy this. Tick as you go.

**Prep**

- [ ] Correct tenant in the top bar
- [ ] Model ready; Credentials page loads; you have write permissions
- [ ] Searched existing Scenarios / MCP / agents / skills

**Scenario**

- [ ] Created with a unique slug and a clear outcome
- [ ] Must requirements with acceptance lines
- [ ] Slots for every object you will create (keys unique)

**MCP and secrets**

- [ ] Server registered or deploy phase `running`
- [ ] Connection test passed; tools imported; names copied
- [ ] Shared (tenant) credential stored
- [ ] Server credential profile named, default if needed, injection mapped, readiness ready
- [ ] API key bound to the deployment only if the MCP calls platform APIs

**Agents and workflow**

- [ ] Chat agent type `skills`, enabled, correct model
- [ ] Workflow agent type `workflow` if you have a graph
- [ ] Slots mapped (not left Unmapped)
- [ ] HITL strategy published and selected on Approval nodes (if needed)
- [ ] Workflow mapped to the workflow agent; caller allow-list includes the chat agent
- [ ] Designer **Test** or a **Schedules** trigger in place

**Skills**

- [ ] Real tool names only; chat→ambient has list + trigger tools
- [ ] Profile **name** on the skill Credentials tab
- [ ] Published, enabled, mapped to the matching agent
- [ ] Desktop worker mapping if desktop
- [ ] **Reload agent memory**; runtime loaded

**Finish**

- [ ] Apply to catalog (not Adopt) after create
- [ ] Must evidence marked passed
- [ ] Published and activated
- [ ] Smoke-test chat and/or workflow; Third Eye looks clean

---

## Common mistakes

| What went wrong | What you will notice | What to do instead |
| --- | --- | --- |
| Created agents or workflows with no Scenario | Architecture still Unmapped; two “Invoice chat” objects | Create from the slot or attach with Scenario id + slot key |
| Invented tool names in `SKILL.md` | Skill validation fails; runtime “unknown tool” | Import first; paste the catalog name |
| Secrets in the skill pack | Keys in git; rotate panic | Profile on the MCP server; skill stores the name |
| Wrote the skill before MCP | Nothing valid to put in `tools:` | Step 2, then step 6 |
| Workflow create with no ambient agent | Create disabled or mapping empty | Step 4 workflow-type agent first |
| Skipped reload | Chat uses old instructions | **Reload agent memory** after every publish |
| Adopted after create | Scenario overwritten by incomplete live objects | **Apply to catalog** when the spec is the source |
| S2S or desktop keys in MCP env | Security review failure; odd auth bugs | `API Keys` (`/admin/api-keys`) bound to the deployment |
| Personal-only default on ambient | Ambient credential errors | Shared (tenant) fallback on the default profile |
| Approval node without a published strategy | Run sits forever or skips HITL | Publish on `Approval rules` (`/admin/approval-strategy`), then select it |
| Chat agent not allowed to call the workflow | Trigger from chat fails | Workflow allowed caller agents |
| Wrong agent type | Cannot attach the graph or desktop workers | New agent; leave the old one disabled |

---

## Related pages

- [Getting Started](./getting-started.md) — first-day tenant checklist
- [Core Workflows](./core-workflows.md) — short recipes (users, desktop runtime, validate)
- [Product Navigation](./product-navigation.md) — Admin UI map
- [Create catalog objects from an AI IDE](./create-from-scenario-ide.md) — Cursor, Codex, Claude Code
- [Maintain and improve Scenarios from an AI IDE](./maintain-from-ide.md) — day-2 skill / MCP / workflow updates
- [MCP deployments](./mcp-deployments.md) — Deploy MCP Server, status, logs
- [Cursor Plugin](./cursor-plugin.md) — `/yaaif-plan`, `/yaaif-scenario`, Open in Cursor
- [Troubleshooting](./troubleshooting.md) — service and connectivity failures
