---
title: "Wiki guide"
---

# Wiki guide

Where: Admin UI → **Memory** → **Wiki**. Chat uses the same wiki through the `wiki_search` and `wiki_read` tools and the pre-turn wiki hint.

This page is for tenant administrators and people who keep the wiki in shape. It covers the wiki settings, the Health view, page verification, relations, the graph, and how chat uses the wiki. Labels below are the English UI strings.

## At a glance

| You want to | Use |
| --- | --- |
| Pick the model that writes pages, and how much it may spend | **Settings → Models**, **Settings → Daily budget** |
| Let new files and finished chats become pages | **Settings → Automatic pages** |
| See what needs attention | **Health** |
| Fold two pages about the same thing into one | Health → **Possible duplicates** → **Merge into …** |
| Vouch for a page | Open the page → **Verify page** |
| Say how two things relate ("is part of", "owns", …) | Open the page → **Relations** → **Add relation** |
| See how two pages connect | Page → **How is it connected?**, or Graph → select a page → **How is it connected to…** |
| Know what people ask about that the wiki lacks | Health → **Asked about but not in the wiki** |
| Find out why a file did not become a page | Settings → **Open the wiki ingestion queue** |

## Settings

**Settings** (administrators can change them; others see them read-only).

| Setting | What it does | Default |
| --- | --- | --- |
| **When the AI may publish** | Publish confident AI changes, or send every AI change to review. | Publish at ≥ 80% confidence |
| Largest rewrite of a live page | Bigger AI edits to an existing page wait for review. | 30% |
| **How fast confidence fades** | Half-life per kind of page (decisions, concepts, short-lived facts). Below 35% a page is flagged stale. | 180 / 90 / 14 days |
| **Ask to re-verify after** | A verification older than this is due again: the page shows **Re-verify** and starts fading. `0` = verifications never expire. | 0 |
| Check the wiki regularly | Runs the health check on a schedule (every 6 hours by default). | On |
| **Ask AI about possible duplicates** | Each health check asks the wiki model about a few new look-alike page pairs. | Off |
| Add new files to the wiki automatically | New files become pages (private to their owner until shared). | On |
| **Skip files shorter than** | Files with less extracted text are not auto-added. 50–100,000 characters. | 300 |
| Curate finished chats into the wiki | A model reads a quiet chat's summary and decides whether it deserves a page. | On |
| **Record how things relate** | The AI records typed relations between pages, each backed by a quote. | Off |
| **Keep a wiki overview** | Keeps a short overview of business areas, central pages and standing rules. | Off |
| **Track what the wiki is missing** | Counts topics people ask chat about that no page covers. | Off |
| **Wiki model** | The model that writes pages, files chats and checks contradictions. Empty = the workspace chat model. | Workspace chat model |
| **Curator model** | The model that judges finished chats. Empty = the wiki model (or the deployment's `WIKI_CURATOR_MODEL_CONFIG_ID`). | Same as wiki model |
| **Daily limit** | Tokens the wiki may spend per day (UTC). `0` turns AI writing off. | 200,000 |
| Wiki schema | Your conventions (page types, naming, citing, conflicts), added to every AI instruction. | Empty |

### Model clearance

A model only receives material its **data clearance** covers. The settings show each model's clearance as a scale (public · internal · confidential · secret).

- A file labelled above the wiki model's clearance is **not** added. The ingestion queue shows it as **Wiki model not cleared for this file's data class**, and Settings shows how many files are blocked.
- To add such files, pick a wiki model cleared for that class (or correct the file's label), save, then **Retry** them in the queue.

### Daily budget and spend

The meter under **Daily limit** shows today's spend and resets at 00:00 UTC. Underneath, today's spend is split by purpose: adding files, filing chats, curating chats, contradiction checks, duplicate checks, the wiki overview, finding relations.

When the limit is reached, ingestion waits and retries after the reset. The queue shows **Wiki daily token budget used up**.

## Health

**Health** lists findings from the last health check. Press **Run health check** to refresh (administrators).

| Finding | Meaning | What to do |
| --- | --- | --- |
| Broken links | A `[[link]]` names no page. | Create the page, or fix the link. Links that now name a page by title or alias are repaired automatically. |
| Contradictions | Two pages state incompatible facts. Each open conflict lowers both pages' confidence. | Fix one page, or dismiss. |
| Missing sources / Uncited claims | AI text that cites nothing. | Add sources, or edit. |
| Duplicates | Pages share a name. | Merge, or rename. |
| **Possible duplicates** | Names look alike ("ACME" / "Acme Corp."), or, with an embedding model configured, the pages read alike. With **Ask AI about possible duplicates** on, a confirmed pair is marked "AI check: same thing as …". | **Merge into …** (asks once to confirm) or **Dismiss**. |
| Stale / Fading | Confidence faded without new evidence. | Confirm with a new source, edit, or verify. |
| Orphans | Nothing links or relates to the page. | Link it from a related page. |

Below the findings:

- **Verification**: central pages nobody has verified, and verifications due for another look.
- **Relations to check** (writers): relations the AI recorded in the last 30 days, each with its quote. **Keep** confirms it; **Remove** deletes it and stops the AI adding it back.
- **Asked about but not in the wiki** (administrators, with tracking on): topics from chat questions no page covered in the last 30 days. **Often asked** marks topics several people asked repeatedly. **Write a page** opens the editor with the topic as title. Only the topic is stored, never the question or who asked.

### Merging pages

**Merge into …** folds one page into another and loses nothing:

- Text is merged section by section. A section both pages have with different text is kept under "… (from &lt;old&gt;)".
- The old page's title and aliases become aliases of the page you keep, and its sources carry over.
- Links and relations to the old page now point at the kept page.
- The old page stays readable as **superseded**, pointing to the kept page.

## Pages

### Verify a page

**Verify page** (administrators, or the page's owner) vouches for the page as it reads now:

- It does not fade and ranks higher in wiki search.
- Any AI change to it waits for review.
- If someone other than the verifier edits it, it shows **Partly verified** until it is verified again.
- With **Ask to re-verify after** set, it shows **Re-verify** once the period passes.

**Withdraw verification** removes it.

### Aliases and links

`[[ACME]]` opens the page titled or aliased "ACME", even when its address is different. A link to a superseded page opens its replacement. When two pages share an alias, the link is left as written rather than guessed.

The AI only records aliases that the source text actually uses (an abbreviation in brackets, a legal name, a former name).

### Relations

With **Record how things relate** on, a page shows **Relations** in both directions, and why each exists: the quoted source text, "the page text", or "Added by a person". The relation types are:

| Relation | Read as |
| --- | --- |
| `is_a` | is a kind of |
| `part_of` | is part of (component, member, subsidiary) |
| `owns` | owns / is responsible for |
| `depends_on` | depends on / uses |
| `derived_from` | is derived from |
| `related_to` | is related to (only when none of the others fits) |

- **Add relation**: pick a type and type the other page's title. Kind/part loops are refused.
- **Remove**: removes it for good. The AI does not add it back from the same or another source.
- **Kinds and parts** shows where the page sits (for example "Vehicle › Car") and its kinds and parts.
- **How is it connected?**: type another page's title to see the shortest chain of relations and links between them (up to six steps).
- **Settings → Relations in existing pages → Find relations in existing pages** reads up to 25 shared pages written before relations were recorded. Health checks also read 10 pages per run. A relation is kept only when the page states it in its own words.

## Graph

**Graph** draws the pages (3D, with a 2D view) and their relations.

- **Layers** filters by page type.
- The **Edges** legend is also a filter: pick relation types to show only those; **All edges** resets.
- Select a page to see its connections, then use **How is it connected to…** to highlight the chain to another page.

## Wiki overview

With **Keep a wiki overview** on, each health check ranks the most central shared pages (by links, relations, reads and verification).

- When those pages change, at most once every 20 hours, it asks the wiki model for the business areas and standing rules they cover. Every area and rule must name the pages it rests on, or it is dropped.
- The overview shows on the wiki home, and the AI sees it when it writes, so new pages link to what exists.
- Administrators can edit it under **Settings → Wiki overview**. **Keep my version** stops the AI rewriting the areas and rules; **Rebuild now** refreshes it.
- It is built only from shared pages up to internal class. Readers cleared below that do not see it.

## How chat uses the wiki

- **Pre-turn hint.** Before a turn, chat searches the wiki and lists up to three matching pages. When the wiki covers part of the question but not all of it, the hint adds "The wiki has no page about: …". Chat then answers the covered part, and says the rest is not documented instead of stretching an unrelated page.
- **`wiki_read`** returns the page text, sources, confidence, links and typed relations. With `connect_to` (another page's slug or title) it also returns the chain of relations between the two pages.
- **Coverage tracking** (when on) counts the uncovered topics for Health.
- **Relation questions.** Wiki search notices questions that ask for a relation, such as "what does the chiller plant depend on", "parts of the cooling loop", "kinds of leave plan" or "who owns vendor onboarding". It finds the subject page, then adds the pages joined to it by that relation. Kinds and parts go two steps, so parts of parts are found too.
- **Knowledge recall** indexes each page with its relations ("Relations: is part of Chiller plant; has the part Pump P-40"). Recall finds a page by how it relates to others, and expands through relations as well as links. A page is re-indexed when its relations change.

## Ingestion queue

Settings → **Open the wiki ingestion queue** (Memory → Operations, filtered to **Wiki ingestion**). The queue links back with **Wiki settings →**.

| Last failure | Meaning | Retried? |
| --- | --- | --- |
| Wiki model not cleared for this file's data class | The wiki model's clearance is below the file's label. | No: fix the model or the label, then **Retry**. |
| Wiki daily token budget used up | Today's limit is spent. | Yes, with backoff, after the reset. |
| Wiki synthesis failed | Model or transport error. | Yes, with backoff (up to 12 attempts). |
| Wiki skipped: budget used up or model not cleared | Older deliveries that used one code for both. | — |

A model answer that is cut off before its JSON ends is asked for once more, shorter, before the job counts as failed.

## API reference

Tenant API (`/api/wiki`, `agent.memory.read` to read, `agent.memory.write` to change):

| Method and path | Purpose |
| --- | --- |
| `GET/PUT /settings` | Wiki settings (PUT: administrators) |
| `POST /pages/:slug/merge` `{into}` | Merge a page into another |
| `POST /pages/:slug/verify` `{verified}` | Verify or withdraw |
| `GET /pages/:slug/relations` · `POST /pages/:slug/relations` `{predicate,target}` · `POST /pages/:slug/relations/remove` `{from,to,rel}` | Relations of a page |
| `GET /pages/:slug/tree` | Kinds and parts |
| `GET /graph?rel=…` · `GET /graph/path?from=&to=` | Graph with relation filter; shortest connection |
| `POST /relations/find` · `GET /relations/review` · `POST /relations/confirm` | Relation scan; relations to check |
| `GET /verification` | Verification upkeep lists |
| `GET/PUT /domain-summary` · `POST /domain-summary/rebuild` | Wiki overview |
| `GET /coverage-gaps` · `POST /coverage-gaps/:id/dismiss` | Topics the wiki is missing (administrators) |

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Files never become pages | Is **Add new files…** on? Look at the ingestion queue's last failure. |
| "Wiki model not cleared …" | The wiki model's clearance is below the file's class: pick a model with higher clearance or fix the file's label, then **Retry**. |
| No **Possible duplicates** by meaning | Duplicates by meaning need an embedding model for the knowledge index (`KNOWLEDGE_EMBEDDER_*`). Name-based duplicates still work. On a local or demo stack, `scripts/dev/local-embedder` runs a small open model on the host, so no text leaves the machine. The similarity a pair needs is set by `WIKI_DEDUPE_MIN_SIMILARITY` on api-server (default 0.82; about 0.68 for small local models). |
| No relations appear | Is **Record how things relate** on? Older pages need **Find relations in existing pages**. |
| The overview is empty | It needs at least three central shared pages of public or internal class, and the daily limit. |
