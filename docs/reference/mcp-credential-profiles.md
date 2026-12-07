---
title: "MCP credential profiles and mappings"
---

# MCP credential profiles and mappings

MCP servers own named credential profiles (connections). Credential mappings
fill each connection's slots at tenant, skill or user scope. Neither skills nor
the model choose credentials or receive secret values.

## Credential scopes

Every credential has an explicit `scope`:

- `tenant_wide`: shared tenant-managed secret. Owner principal must be empty.
  Usable for chat, ambient, and generic desktop runs, and required for
  tenant-default and skill mappings.
- `personal`: user-owned secret. Owner principal is required. Personal
  credentials may only resolve for personal skills (`skill_configs.personal`)
  or personal desktop workers (`machine_type=personal` /
  `require_personal_worker`). Resolve fails closed when usage context is
  omitted or not personal-eligible.

Self-serve `/api/users/me/credentials` always creates `personal` credentials.
Admin create defaults to `tenant_wide`.

## Connections and credential mappings

An MCP server owns named **connections** (credential profiles in the API),
scoped by `(tenant, MCP server, profile name)` with a monotonic `revision`.
A connection describes **slots** — what the server needs: slot name
(`binding_name`), optional `credential_kind` (empty accepts any kind) and a
`field_map`. Slots carry no credential. Writes require `If-Match`; `0`
creates a connection and the current revision updates or deletes one. A stale
write returns `profile_revision_conflict`.

Which credential fills a slot is a **credential mapping**
(`mcp_credential_mappings`). Each mapping has a scope, set by which of
`skill_id` and `principal_id` are filled in:

| Scope | `skill_id` | `principal_id` | Credential must be |
|-------|------------|----------------|--------------------|
| Tenant default | `''` | `''` | `tenant_wide` |
| Skill | set | `''` | `tenant_wide` |
| User | `''` | set | `personal`, owned by that principal |
| User in a skill | set | set | `personal`, owned by that principal |

At resolve time each slot takes the most specific match:

1. user in this skill
2. user
3. the user's single personal credential of the slot's kind (auto-pick)
4. skill
5. tenant default

Steps 1–3 apply only when personal credentials are allowed: the skill is
Personal (`skill_configs.personal`), a personal desktop worker runs, or an
ambient run has its user's run-as grant (below); and the connection's audience
is not `shared`. A user mapping that exists but is blocked is reported as
*ignored* (reason `skill_not_personal`, `connection_shared_only`,
`ambient_no_run_as` or `ambient_run_user_unverified`); resolution continues with the skill and tenant tiers. The precedence is one pure function,
`mcpcatalog.SelectSlotCredential`.

Each connection also declares `credential_audience`:

| Value | Meaning |
|-------|---------|
| `shared` | Never select personal credentials |
| `personal_ok` | Personal only when skill/worker is personal (default) |
| `personal_required` | Skill must be personal, or a personal desktop worker / require-personal-worker job |

A default connection may be `personal_required` (a personal-only server). Ambient
tool-call steps carry no skill, so they use tenant defaults only unless the
run's user granted the workflow run-as; explain reports `ambient_personal_only`
or `ambient_default_lacks_tenant_wide_fallback` for such a server.

### Ambient run-as

A user can let one ambient workflow use their personal mappings
(`ambient_credential_run_as`): Credentials › My mappings › *Workflows that use
my credentials*, or `GET/PUT/DELETE /api/users/me/mcp-credential-mappings/run-as`
(api-server sets the principal and email from the caller's token; a body that
names them is rejected). The grant applies only to that workflow's runs whose
run user is the same person (`ambient_runs.user_id` equals the grant's email)
**and** whose user is verified (`ambient_runs.initiator_verified`). Runs started
by someone else or by the system (`ambient-system`) never use it.

A run's user normally comes from the signal (`user_email`, `user_id`, or
`payload.user_email` / `payload.triggered_by_user_id`), which the sender
chooses, so it proves nothing. `initiator_verified` is set once at ingest, only
when that user equals the authenticated sender: the email claim of the caller's
token on `POST /api/ambient/signals/ingest` and
`POST /api/ambient/workflows/:id/test-trigger` (carried through the Kafka ingest
command as `verified_initiator`, never read from the request body). The chat
tool `trigger_ambient_workflow` verifies the chatting user when the turn
carries that person's own token (`mcp.HasUserBearer`; recorded as
`triggered_by_user_id`). A user the model writes into `input_vars` never
counts. Service and app tokens (Teams, Lark and email bridges), email routes,
scheduled and workflow-to-workflow triggers, default target users, and the
internal test-trigger route never produce a verified user, so their runs
resolve with shared credentials only (reason `ambient_run_user_unverified`
when a user is named). The admin test-trigger panel fills in your own address
and says whether the run will count as yours.

Desktop tools receive the same decision through the credential runtime plan
(`ambient_run_as` on the plan, stored by control-plane and sent to the gateway
when the desktop worker resolves).
The resolver then treats the run as personal-eligible and resolves the slot with
the grant owner's user mappings and auto-pick. The credential gateway (api-server
`/internal/credentials/resolve`) is told through `usage_context.ambient_run_as`
(set only when the resolved owner is the grantor of a verified run), since it
otherwise releases personal credentials only for Personal skills and personal
desktop workers. Grants are audited
(`run_as_granted` / `run_as_revoked`, source `run_as`, `workflow_id`) and
revoked with the user's other mappings on offboarding.

Multiple same-kind user credentials are supported. Without a user mapping,
several eligible credentials return `credential_ambiguous`; no "latest"
credential is selected. A user mapping whose credential is stale, deleted,
owned by someone else, of the wrong kind or missing fields returns
`credential_preference_invalid` and never falls through.

Ownership authorization uses an immutable tenant-scoped
`owner_principal_id` derived from authenticated issuer/subject claims. A
normalized email is retained only as display and migration data.

`arg_injection` version `1` maps logical resolved fields to exact server tool
arguments. Constants and prompt overrides are rejected. Non-secret defaults
belong in ordinary MCP configuration, and a credential-derived argument always
overrides a model-supplied value.

## Secret boundary

Profiles, plans, schemas, and A2A messages contain no plaintext secrets.

- Agent-hosted MCP resolves each selected credential once and projects values
  into env, headers, or the current tool's private argument copy immediately
  before execution. Resolve requests include `usage_context` (`skill_personal`,
  desktop personal flags) so personal credentials fail closed outside personal
  skills/workers.
- Desktop jobs persist only `credential_plan_digest`. The authoritative plan is
  stored in the restricted `desktop_worker_credential_plans` table. A worker
  requests resolution with only its active `lease_token` and `plan_digest`.
  The control plane derives tenant, worker, run, principal, credential IDs,
  field maps, and injection rules from the stored plan, and passes
  `skill_personal`, worker personal, and require-personal-worker flags into
  credential resolve independently (skill personal is stamped at enrich time;
  it is not approximated from `require_personal_worker` alone).

New personal credential creates write OpenBao secrets under
`tenants/<tenant>/owners/<principal>/credentials/<id>`. Tenant-wide creates
keep `tenants/<tenant>/credentials/<id>`. Convert-to-personal re-keys secrets to
the owner-scoped path when OpenBao is available; convert-to-tenant-wide is
metadata-only (path unchanged).
- The desktop worker keeps resolved values only in its per-run in-memory
  registry, injects them into a private executor argument copy, redacts results
  and errors, and clears the registry at run completion.

Resolution authorization validates tenant, worker, run, active lease, expiry,
job digest, stored-plan digest, and a one-time claim. Cross-worker, cross-run,
changed-digest, expired-lease, and replay attempts fail closed.

LLM schemas are projected per exact tool and selected profile. Only configured
injected arguments are removed. A required sensitive argument without valid
injection makes the tool unavailable; name heuristics are warnings, not the
authorization policy.

## APIs and explain

Stable execution codes are:

- `credential_not_found`
- `credential_ambiguous`
- `credential_preference_invalid`
- `credential_policy_denied`
- `profile_not_ready`
- `profile_revision_conflict`

Mappings:

| Route | Who | Scopes |
|-------|-----|--------|
| `GET/PUT/DELETE /api/mcp-tools/servers/:id/credential-mappings` | MCP admins | all |
| `GET/PUT/DELETE /api/mcp-credential-mappings` | skill authors | tenant defaults (read) and skill (write) |
| `GET/PUT/DELETE /api/users/me/mcp-credential-mappings` | any user | the caller's own user and user-in-skill rows |
| `GET/PUT/DELETE /api/users/me/mcp-credential-mappings/run-as` | any user | the caller's own ambient run-as grants |

Writes validate the connection, slot, credential status, kind, required fields
and scope/owner (table above). Removing a slot from a connection removes its
mappings; a connection with mappings or skill connection picks cannot be
deleted. Renames move the mappings and keep the audience.

`GET /api/mcp-credential-mappings/explain?mcp_server_id&skill_id&channel=chat|desktop|ambient`
resolves one server for the caller without failing and returns, per slot, the
winner and every candidate (`selected`, `shadowed`, `ignored` with a reason,
`missing`), plus `ready`/`state` (`not_required`, `ready`, `blocked`) and
warnings. It replaces the former readiness and migration-status endpoints.

`GET /api/mcp-tools/credential-orphans` (MCP read) lists connection picks and
mappings of skills that are gone from the catalog (for example removed straight
from the skills repo), and run-as grants of deleted workflows
(`run_as_workflows`). `DELETE /api/mcp-tools/credential-orphans?skill_id`
(MCP write) removes one skill's leftovers, audited as `mapping_purged`;
`?workflow_id` removes one deleted workflow's grants, audited as
`run_as_revoked`. Both are refused with `409` while the skill or workflow
exists. Deleting a workflow through the platform already revokes its grants.
The admin UI shows them as *Leftovers from removed skills and workflows* at the
bottom of Credentials › Catalog.

`GET /api/mcp-tools/run-as-grants[?workflow_id]` (MCP read) lists every user's
grants; the workflow details panel shows them read-only under *Personal
credentials*, and a personal-only server's ambient warning names the allowed
workflows.

In the admin UI the resolution chain shows only the tiers a connection can use:
a `personal_required` connection hides Skill and Tenant, a `shared` one hides
the personal tiers. A `personal_required` connection offers no tenant-default or
skill picker (the API rejects those mappings) and shows **Per user** instead of
a readiness badge.

`GET /api/mcp-credential-mappings/skill-servers?skill_id` lists the servers a
skill uses, worked out on the server from the skill's MCP tools, its connection
picks and its mappings.

`GET /api/mcp-tools/credential-dependencies?credential_id` lists every mapping
that uses a credential (`mappings`), and the older grouped arrays for callers
that block credential delete/convert.

End users manage their own credentials at `GET/POST /api/users/me/credentials`
and `PUT/DELETE /api/users/me/credentials/:id`. Admin credential lists accept
`?scope=tenant_wide|personal`. Admin UI scope badges use **Shared (tenant)** /
**Personal (user)** while API values remain `tenant_wide` / `personal`.

Stable note codes on explain slots:

| Code | Meaning |
|------|---------|
| `preference_ignored_skill_not_personal` | A user mapping exists but personal credentials are not allowed here |
| `needs_personal_skill` | Only a personal path would succeed |
| `needs_tenant_wide_fallback` | No skill or tenant-default mapping for the slot |
| `ambient_default_lacks_tenant_wide_fallback` | Default connection has a slot without a tenant default |

## Audit and secret lifecycle

Credential mapping changes are audited in the same append-only table, in the
same transaction as the change: outcome `mapping_saved`, `mapping_removed` or
`mapping_purged`, with the scope as `source`, the skill, the user principal, the
actor and the credential fingerprint. Mappings are purged when their slot is
removed from a connection, when a skill is deleted (with its connection picks;
actor `system:skill_delete`), and when a user is deleted (api-server sends the
user's principal with the offboarding purge; actor `system:user_offboarding`).

Credential resolution appends durable, database-enforced append-only audit
events with tenant, principal, server/profile/revision, binding, selection
source, outcome, request/session/run/worker identifiers, and a tenant-scoped
opaque credential fingerprint. Audit records never contain credential IDs,
paths, field maps, resolved values, or secrets.

Credential create, rotate, and delete use durable operation records. Creation
reserves metadata before the Vault write, rotation records a pending operation,
and deletion enters `deletion_pending` until Vault metadata removal succeeds.
The reconciler repairs post-Vault metadata failures and retries deletion without
exposing Vault mount/path or values through ordinary APIs.

Prometheus signals (high-cardinality labels avoided):

- `yaaif_credential_secret_operations_total{operation,outcome}` — includes
  `convert_to_personal` when OpenBao re-key runs
- `yaaif_credential_convert_blocked_total{direction,reason}` — dependents block
  convert-to-personal / convert-to-tenant-wide
- `yaaif_credential_resolve_notes_total{note}` — e.g. preference ignored on
  non-personal skills
- `yaaif_credential_ambient_unsafe_profile_total{outcome}` — `warn` / `blocked`
  when default profiles violate ambient audience/fallback policy

## Migration

Existing credentials are backfilled to `scope=tenant_wide` when
`owner_principal_id` is empty, and `scope=personal` when an owner principal is
present. Owner/principal invariants are enforced by a database check constraint.

Catalog schema revision 2 moves the older credential sources into
`mcp_credential_mappings` at boot: a profile binding's static `credential_id`
becomes the tenant default, skill fills become skill mappings, and user pins
with an owner principal become user mappings. The static credentials are
stripped from profile JSON so a rerun cannot bring back a mapping an admin
removed. Revision 4 copies any remaining fill and pin rows and drops
`skill_mcp_credential_bindings` and `user_mcp_credential_preferences`; pins
without a valid owner principal cannot be mapped and are dropped with them.

Old server and tool credential bindings (ignored at runtime) are moved into the
server's default connection at every agent-service start
(`MigrateLegacyFlatCredentialBindings`), their static credentials becoming
tenant-default mappings. Clients that still send `credential_id` on a binding
(tool writes, header mappings) keep working: the credential is stored as the
connection's tenant default.

Do not create skill-owned `credentials.yaml`; configure profile injection on the
MCP server.
