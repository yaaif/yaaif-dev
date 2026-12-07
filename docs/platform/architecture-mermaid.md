---
title: "YAAIF architecture (Mermaid)"
---

# YAAIF architecture (Mermaid)

> **2.x presentation:** This deep dive retains the detailed object, API, and operational guidance. Use [Product navigation and the current Admin UI](./product-navigation.md) for the latest layout. Current sanitized screenshots replace relevant legacy captures; outdated images containing tenant data are not carried forward.

Source diagrams for the v1.4.0 platform map. The narrative page is [Architecture](./architecture.md). This file is the same system as renderable Mermaid: customer landscape, first-party services, request paths, the three outbound exits, Kafka, and trust.

Core services stay generic. Domain verbs, ERP field maps, and UI locators live in **skills**, **MCP servers**, and **desktop skill packs**.

Related: [Agents](./agents.md), [Workflows](./workflows.md), [MCP](./mcp.md), [MCP deployments](./mcp-deployments.md), [Desktop Runtime Stack](./desktop-runtime-stack.md), [HITL and approval strategies](./approval-strategy.md).

---

## 1. Platform landscape

Customer side → YAAIF platform → models and systems of record.

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 28, 'rankSpacing': 36, 'htmlLabels': true, 'curve': 'basis'}, 'themeVariables': {'fontSize': '13px', 'fontFamily': 'Space Grotesk, Segoe UI, system-ui, sans-serif'}}}%%
flowchart TB
  subgraph CUST["Customer landscape"]
    direction LR
    subgraph USERS["People"]
      ADM["Admin / builder"]
      BIZ["Business user"]
      APRU["Approver"]
      OPS["Ops / support"]
    end
    subgraph CH["Channels"]
      WEB["Admin UI / chat"]
      TMS["Teams"]
      LRK["Lark"]
      SLK["Slack"]
      EML["Email"]
      DESK["Desktop app"]
      IDE["Cursor / Claude Code"]
      HOST["Inbound MCP hosts"]
    end
    subgraph EDGE_C["Customer edge"]
      IDP["IdP · Keycloak / Entra"]
      DWRK["Desktop worker"]
      ERP["ERP / LOB APIs"]
      UI["Thick-client / browser UI"]
    end
  end

  subgraph PLAT["YAAIF platform · cloud or on-prem"]
    direction TB
    TR["Traefik ingress · TLS / mTLS"]

    subgraph API["API & catalog"]
      AUI["admin-ui :5174"]
      APS["api-server :8084"]
      DEP["deployment-service :8079"]
      DOC["doc-service :8095"]
    end

    subgraph CORE["Core runtime — use-case-free"]
      AGT["agent-service :8086"]
      AMB["ambient-worker"]
      APR["approval-service :8070"]
      CPL["control-plane :8085"]
      NOT["notification-service :8088"]
      TEL["telemetry-service"]
    end

    subgraph CHAN["Channel & content"]
      TEAM["teams-service"]
      LARK["lark-service :8072"]
      MAIL["email-service :8071"]
      FEX["file-extraction :8102"]
      RED["redaction-service :8103"]
      CTX["context-store :7070"]
    end

    subgraph GW["Gateways"]
      AIG["AI Gateway :8089"]
      A2A["A2A Gateway :8087"]
    end

    subgraph DATA["Platform data"]
      PG[("PostgreSQL")]
      KFK[("Kafka")]
      RDS[("Redis")]
      BAO[("OpenBao")]
    end

    subgraph OBS["Observability · Third Eye"]
      OTEL["OTel collector"]
      PROM["Prometheus"]
      GRAF["Grafana"]
      LOKI["Loki"]
      PHX["Phoenix"]
      CHS[("ClickHouse")]
    end
  end

  subgraph EXT["External AI & systems of record"]
    direction LR
    subgraph LLM["Models"]
      GEM["Gemini"]
      OAI["OpenAI / Azure"]
      ANT["Anthropic"]
      PRIV["Private / sovereign"]
    end
    subgraph MCP["MCP servers · tenant tools"]
      ODATA["SAP OData / MM"]
      GUI["SAP GUI MCP"]
      LOB["LOB / custom MCP"]
    end
  end

  USERS --> CH
  CH --> TR
  IDE --> APS
  HOST --> AGT
  IDP -.-> APS
  IDP -.-> AGT

  TR --> AUI
  TR --> APS
  TR --> AGT
  AUI --> APS
  APS --> AGT
  APS --> DEP
  APS --> PG
  APS --> BAO

  AGT --> AIG
  AIG --> LLM
  AGT --> MCP
  AMB --> MCP
  AMB --> APR
  AGT --> APR
  AGT --> CPL
  CPL --> DWRK
  DWRK --> DESK
  DWRK --> UI
  MCP --> ERP
  MCP --> BAO

  AGT --> KFK
  AMB --> KFK
  APR --> KFK
  CPL --> KFK
  KFK --> NOT
  KFK --> TEL
  KFK --> FEX
  KFK --> AMB
  TEL --> CHS
  CORE --> OTEL
  OTEL --> OBS

  classDef people fill:#ecf4f7,stroke:#108DAE,color:#163541,stroke-width:1.5px
  classDef hub fill:#108DAE,stroke:#0a6a82,color:#ffffff,stroke-width:2.5px
  classDef plat fill:#ffffff,stroke:#108DAE,color:#163541,stroke-width:1.5px
  classDef data fill:#f8fcfd,stroke:#2d8f6f,color:#163541,stroke-width:1.5px
  classDef ext fill:#fdeaea,stroke:#c31f1f,color:#163541,stroke-width:1.5px

  class ADM,BIZ,APRU,OPS,WEB,TMS,LRK,SLK,EML,DESK,IDE,HOST,IDP,DWRK people
  class AGT hub
  class TR,AUI,APS,DEP,DOC,AMB,APR,CPL,NOT,TEL,TEAM,LARK,MAIL,FEX,RED,CTX,AIG,A2A plat
  class PG,KFK,RDS,BAO,OTEL,PROM,GRAF,LOKI,PHX,CHS data
  class GEM,OAI,ANT,PRIV,ODATA,GUI,LOB,ERP,UI ext
```

---

## 2. All first-party services

What an architect places. Tenant MCP servers and channel bots sit at the edge; they are not core runtime.

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 22, 'rankSpacing': 32, 'htmlLabels': true}}}%%
flowchart TB
  subgraph FE["Frontends"]
    AUI["admin-ui<br/>React · Vite :5174"]
    DAPP["desktop-app<br/>Tauri / browser :5177"]
    DOCS["doc-service<br/>versioned docs :8095"]
  end

  subgraph MGMT["Management plane"]
    APS["api-server :8084<br/>catalog · RBAC · users · skills · API keys"]
    DEP["deployment-service :8079<br/>MCP compose / GitOps deploy"]
    LIC["license-manager :8765"]
  end

  subgraph RUN["Runtime plane"]
    AGT["agent-service :8086<br/>chat · skills · model · MCP dispatch"]
    AMB["ambient-worker<br/>durable workflow graphs"]
    APR["approval-service :8070<br/>HITL / HOTL tasks"]
    CPL["control-plane :8085<br/>lease · heartbeat · telemetry relay"]
    DWS["desktop-worker :18085<br/>edge daemon on the machine"]
    NOT["notification-service :8088<br/>WebSocket + Kafka"]
    TEL["telemetry-service<br/>sessions · runs · Third Eye"]
  end

  subgraph CH["Channel & content plane"]
    TEAM["teams-service"]
    LARK["lark-service :8072"]
    MAIL["email-service :8071"]
    SLACK["slack-service"]
    FEX["file-extraction :8102"]
    RED["redaction-service :8103"]
    CTX["context-store :7070"]
    AIG["AI Gateway :8089"]
    A2A["A2A Gateway :8087"]
  end

  subgraph INFRA["Shared infrastructure"]
    PG[("PostgreSQL 16<br/>multi-schema")]
    KFK[("Kafka")]
    RDS[("Redis 7")]
    BAO[("OpenBao")]
    KC[("Keycloak")]
    MIN[("MinIO / object")]
    CHS[("ClickHouse")]
  end

  AUI --> APS
  DAPP --> CPL
  DAPP --> DWS
  APS --> AGT
  APS --> DEP
  AGT --> AMB
  AGT --> APR
  AGT --> CPL
  CPL --> DWS
  AGT --> AIG
  AGT --> FEX
  AGT --> RED
  AGT --> CTX
  TEAM --> AGT
  LARK --> AGT
  MAIL --> AGT
  RUN --> KFK
  KFK --> NOT
  KFK --> TEL
  APS --> PG
  AGT --> PG
  APS --> BAO
  KC --> APS

  classDef hub fill:#108DAE,stroke:#0a6a82,color:#fff,stroke-width:2px
  classDef box fill:#fff,stroke:#108DAE,color:#163541
  class AGT hub
  class AUI,DAPP,DOCS,APS,DEP,LIC,AMB,APR,CPL,DWS,NOT,TEL,TEAM,LARK,MAIL,SLACK,FEX,RED,CTX,AIG,A2A box
```

### Service catalog

| Service | Role | Typical local port |
| --- | --- | --- |
| **admin-ui** | Product UI for build, operate, and administer | `5174` |
| **api-server** | Catalog, RBAC, users, skills, metrics, management APIs | `8084` |
| **agent-service** | Chat, skills, model calls, MCP tool dispatch, desktop bootstrap | `8086` |
| **ambient-worker-service** | Durable ambient workflow graph execution | process / heartbeat |
| **approval-service** | Deterministic HITL / HOTL tasks | `8070` |
| **control-plane-service** | Desktop worker provision, lease, heartbeat, telemetry relay | `8085` |
| **desktop-worker-service** | Edge daemon on the machine; leases and runs desktop work | `18085` |
| **desktop-app** | Local shell to register and control the desktop worker | `5177` / Tauri |
| **notification-service** | Real-time notification gateway (WebSocket + Kafka) | `8088` |
| **telemetry-service** | Session / run / Third Eye telemetry consumers | process |
| **doc-service** | Versioned product documentation API and reader | `8095` |
| **deployment-service** | MCP compose / Kubernetes GitOps deploy | `8079` |
| **teams-service** | Microsoft Teams bot channel | Node |
| **lark-service** | Lark / Larksuite bot + native Approval v4 | `8072` |
| **email-service** | Mailbox routing and outbound mail | `8071` |
| **file-extraction-service** | Async file extract jobs | `8102` |
| **redaction-service** | PII / content redaction | `8103` |
| **context-store-service** | Long-lived context / object store | `7070` |
| **ai-gateway** | Model routing to public and private LLMs | `8089` |
| **a2a-gateway** | Agent-to-agent desktop execution gateway | `8087` |
| **license-manager** | Installation license checks | `8765` |
| **MCP servers** | Tenant tool hosts (ERP and LOB APIs) | `8090`–`8101`+ |

Shared infrastructure (Compose / cluster, not YAAIF business logic): **PostgreSQL**, **Kafka**, **Redis**, **OpenBao**, **Keycloak**. Observability sidecars (OTel, Prometheus, Grafana, Loki, Phoenix, ClickHouse) attach to the same runtime.

---

## 3. Request paths

| Path | Entry | Through | Exit |
| --- | --- | --- | --- |
| Catalog / Admin | `admin-ui` or IDE plugin | `api-server` | Postgres catalog + OpenBao |
| Chat / inbound MCP host | Channel or host | `agent-service` | Model + MCP tools |
| Ambient run | Schedule, signal, or chat trigger | `ambient-worker-service` | MCP / approvals |
| HITL decide | Approvals inbox | `approval-service` | Resume ambient / chat |
| Desktop run | Agent or enqueue API | `control-plane-service` → `desktop-worker-service` | Desktop UI |
| Notify operator | Kafka events | `notification-service` | WebSocket clients |
| Docs | Docs button / `/admin/docs` | `doc-service` | Markdown tree |

```mermaid
flowchart LR
  subgraph IN["Inbound"]
    UI["Admin UI / chat"]
    IDE["IDE plugin"]
    CH["Teams / Lark / Slack / Email"]
    HOST["Inbound MCP host"]
    SIG["Schedule / webhook / signal"]
  end

  subgraph CORE["YAAIF core"]
    APS["api-server"]
    AGT["agent-service"]
    AMB["ambient-worker"]
    APR["approval-service"]
    CPL["control-plane"]
    NOT["notification-service"]
  end

  subgraph OUT["Outbound exits"]
    MCP["MCP server → ERP API"]
    DESK["Desktop worker → UI"]
    HITL["Approvals inbox"]
    WS["WebSocket clients"]
    LLM["AI Gateway → models"]
  end

  UI --> APS
  IDE --> APS
  APS --> AGT
  CH --> AGT
  HOST --> AGT
  SIG --> AMB
  AGT -->|"trigger_ambient_workflow"| AMB
  AGT --> LLM
  AGT --> MCP
  AMB --> MCP
  AGT --> APR
  AMB --> APR
  APR --> HITL
  HITL -->|decide| APR
  APR -->|resume| AMB
  AGT --> CPL
  CPL --> DESK
  AGT --> NOT
  AMB --> NOT
  APR --> NOT
  NOT --> WS
```

---

## 4. Path A — chat skill → MCP → ERP

Skills name tools. MCP owns I/O. OpenBao owns secrets. The model never sees the ERP password.

```mermaid
sequenceDiagram
  autonumber
  actor User
  participant CH as Channel / Admin UI
  participant AGT as agent-service
  participant SK as Skill pack SKILL.md
  participant LLM as AI Gateway / model
  participant MCP as MCP server
  participant BAO as OpenBao + credential profile
  participant ERP as ERP / LOB API

  User->>CH: Ask in chat
  CH->>AGT: Session + tenant + agent
  AGT->>SK: Load playbook + allowed-tools
  AGT->>LLM: Prompt + tool schemas
  LLM-->>AGT: tool_call registered_name
  AGT->>MCP: STREAMABLE_HTTP / SSE / COMMAND
  MCP->>BAO: field_map / arg injection
  BAO-->>MCP: Secret injected, not returned to model
  MCP->>ERP: Authenticated API read/write
  ERP-->>MCP: Record / result
  MCP-->>AGT: Tool result
  AGT->>LLM: Continue with tool output
  LLM-->>AGT: Answer / confirm / ask approval
  AGT-->>CH: Reply to user
```

---

## 5. Path B — ambient graph + HITL

Chat is a conversation. A workflow is a durable graph: wait, branch, retry, resume.

```mermaid
sequenceDiagram
  autonumber
  actor User
  participant AGT as agent-service
  participant KFK as Kafka
  participant AMB as ambient-worker
  participant MCP as MCP tools
  participant APR as approval-service
  participant INBOX as Approvals inbox
  participant TEL as telemetry-service

  User->>AGT: trigger_ambient_workflow
  AGT->>KFK: ambient-workflow-step-command
  KFK->>AMB: Consume step
  AMB->>MCP: Same registered tool names as chat
  MCP-->>AMB: Result
  AMB->>APR: Approval / HOTL node
  APR->>INBOX: Task for HITL strategy
  Note over INBOX: Strategy binds who decides, not the graph node label
  INBOX-->>APR: Approve / reject
  APR->>KFK: approval-decision-events
  KFK->>AMB: Resume instance
  AMB->>KFK: Next step / complete
  AMB->>KFK: telemetry + app-notifications
  KFK->>TEL: Third Eye / workflow run
```

---

## 6. Path C — desktop worker drives a UI

Used when there is no safe API — only a Windows or browser screen.

```mermaid
sequenceDiagram
  autonumber
  actor Ops
  participant AGT as agent-service
  participant CPL as control-plane :8085
  participant DWS as desktop-worker :18085
  participant APP as desktop-app
  participant UI as Thick-client / browser
  participant TEL as telemetry-service

  Ops->>CPL: Provision worker · one-time connection_key
  APP->>CPL: Register daemon + tenant
  loop Heartbeat
    DWS->>CPL: Lease / heartbeat
  end
  AGT->>CPL: Enqueue desktop run
  CPL->>DWS: Lease run
  DWS->>AGT: Bootstrap run context + desktop skill
  DWS->>UI: Clicks, forms, screenshots
  UI-->>DWS: Screen state
  DWS->>CPL: Progress + worker logs
  CPL->>TEL: Fail-open telemetry relay
  Note over DWS,CPL: Auth is the per-worker key. Run waits if worker is offline.
```

```mermaid
flowchart LR
  subgraph CATALOG["Catalog objects"]
    SPEC["Scenario / Agent Spec"]
    DA["Desktop agent"]
    SK["Desktop skill pack"]
    MAP["agent ↔ worker mapping"]
  end
  subgraph EDGE["Machine edge"]
    DWS["desktop-worker-service"]
    APP["desktop-app"]
    CDP["CDP / WinUI plugin"]
    UI["ERP / LOB UI"]
  end
  SPEC --> DA
  SPEC --> SK
  DA --> MAP
  MAP --> DWS
  APP --> DWS
  DWS --> CDP
  CDP --> UI
```

---

## 7. Kafka event fabric

Async backbone. Core emits events; workers and telemetry consume them.

```mermaid
flowchart TB
  AGT["agent-service"]
  AMB["ambient-worker"]
  APR["approval-service"]
  CPL["control-plane"]
  APS["api-server"]
  FEX["file-extraction"]
  TEL["telemetry-service"]
  NOT["notification-service"]

  subgraph TOPICS["Kafka topics"]
    T1["agent-token-usage · agent-credit-usage"]
    T2["agent-skill-tool-flow · agent-tool-call-io · agent-llm-context"]
    T3["agent-llm-session-event · agent-memory-event"]
    T4["ambient-signal-ingest-command · ambient-workflow-step-command"]
    T5["approval-decision-events · approval-telemetry-events"]
    T6["guardrail-telemetry-events · guardrail-approval-create-command"]
    T7["file-extraction-command · file-extraction-lifecycle"]
    T8["desktop-worker-log"]
    T9["app-notifications · user-audit-events"]
    T10["service-heartbeat · tenant-lifecycle · agent-spec-lifecycle"]
  end

  AGT --> T1
  AGT --> T2
  AGT --> T3
  AGT --> T4
  AGT --> T6
  AGT --> T7
  AMB --> T4
  APR --> T5
  CPL --> T8
  APS --> T9
  APS --> T10
  T4 --> AMB
  T5 --> AMB
  T5 --> AGT
  T7 --> FEX
  T1 --> TEL
  T2 --> TEL
  T3 --> TEL
  T5 --> TEL
  T6 --> TEL
  T8 --> TEL
  T9 --> NOT
```

---

## 8. Trust and blast radius

| Concern | Default posture |
| --- | --- |
| ERP credentials | OpenBao → credential profile → tool injection; model never sees the secret |
| Inbound hosts | Per-host registration, per-agent grants, revocable sessions |
| Desktop workers | Per-worker key, hashed at rest; plaintext shown once at provision |
| Guardrails | Tenant default or per-agent; blocking vs shadow |
| Token spend | Token budgets on the team tree |
| Audit | LLM Sessions + Third Eye, workflow / desktop run logs, MCP host audit |

```mermaid
flowchart TB
  subgraph NEVER["Never here"]
    SK["SKILL.md / git"]
    LLM["Model prompt / tool result envelope"]
    CORE["agent-service / api-server business copy"]
  end

  subgraph SECRETS["Secrets path"]
    BAO["OpenBao"]
    PROF["MCP credential profile<br/>field_map + arg_injection"]
    MCP["MCP server process"]
    ERP["ERP API"]
  end

  subgraph AUTH["Identity & keys"]
    IDP["OIDC / Keycloak / Entra"]
    JWT["User JWT · RS/PS"]
    TKEY["Tenant API key"]
    PKEY["MCP platform key"]
    WKEY["Desktop worker connection_key<br/>hashed at rest, shown once"]
    HOST["Inbound MCP host<br/>PKCE or confidential + per-agent grants"]
  end

  BAO --> PROF --> MCP --> ERP
  IDP --> JWT
  JWT --> APS["api-server RBAC"]
  JWT --> AGT["agent-service"]
  TKEY --> MCP
  PKEY --> MCP
  WKEY --> CPL["control-plane /internal/desktop/*"]
  HOST --> AGT

  SK -.->|forbidden| BAO
  LLM -.->|never sees secret| PROF
  CORE -.->|no vertical vocab| MCP
```

---

## How to read it

YAAIF has **three exits**, not one integration style:

1. **MCP → ERP** when the system of record has an API.
2. **Desktop worker → UI** when the work only exists as a screen.
3. **Approvals** when a human must decide before the next step.

A **Scenario** binds the catalog objects (chat agent, ambient agent, MCP server, HITL strategy, skills) so those paths stay one use case instead of unbound pieces.

Placement rules:

- Skills name tools; MCP owns I/O; credentials own secrets.
- Prefer MCP when an API exists. Desktop is the exception for UI-only surfaces.
- HITL is a strategy, not a node label.
- IDE plugins mutate the same catalog through the MCP bridge. They do not bypass RBAC or OpenBao.
