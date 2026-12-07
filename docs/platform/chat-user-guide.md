---
title: "Chat user guide"
---

# Chat user guide

Where: the YAA\F chat app (web chat and the desktop app). Admin settings that shape what you see here: [Chat admin guide](./chat-admin-guide.md).

This page is for people who **use** chat: picking a mode, answering approval cards, working with artifacts, projects, connectors, memory, scheduled tasks, and sharing. It describes the general assistant ("general chat harness"). Your administrator can switch individual features off for your workspace or agent, so a control described here may be missing for you.

Labels below are the English UI strings. Shortcuts show the macOS form (⌘) first; on Windows and Linux use Ctrl.

## At a glance

| You want to | Use |
| --- | --- |
| A quick answer, no changes made | **Ask** mode |
| A plan you can review before anything runs | **Plan** mode |
| A long multi-step task done for you | **Deep work** mode |
| A cited report from the web, wiki and your files | **Research** mode |
| Let a tool run without asking again in this chat | **Always allow in this chat** on the approval card |
| Take an "always allow" back | Session context panel → **Allowed in this chat** → **Revoke** |
| Shared instructions and files for a group of chats | **Projects** in the navigator |
| Your own tools in chat | **Connectors** in the composer |
| Something done on a schedule | Ask the assistant to schedule it; manage it under **Scheduled** |
| Send a read-only copy to a colleague | **Share conversation** |
| Every shortcut | ⌘/ (Ctrl+/) |

---

## Start or switch a chat

The 2.x chat app supports assigned **personas**: role-specific workspaces over an agent and optional Scenario. A persona can change the agent, layout, starter prompts, and KPI panel. The screenshots below use a generic persona with the navigator hidden and account identity masked.

1. Open **App** from Admin, or go to `/app` (`/app`).
2. Select **New chat**. This starts an empty session; it does not send a message.
3. Use the persona selector at the upper left to choose an assigned workspace. Search the list when many personas are available.
4. Open the navigator to search agents and chats, work with **Projects**, or return to previous conversations. Hide it when you want a focused workspace.
5. Review the composer’s mode, model, sources, and attachments before sending. The available choices depend on agent and tenant policy.
6. Select a starter prompt or type a message. **Enter** sends; **Shift+Enter** inserts a new line.

![New chat with the generic persona and current composer](./images/chat/01-new-session.png)

The top bar also provides **Approvals**, chat search, notifications, and profile controls. If you switch persona or tenant, confirm the agent shown in the composer before continuing an existing conversation.

## 1) Chat modes

Open the mode menu in the composer (**Chat mode**) or type a slash command. A mode applies to your next message and stays selected until you change it.

![Current chat mode menu: Normal, Plan, Ask, Deep work, and Research](./images/chat/02-chat-modes.png)

| Mode | Slash command | What it does | Pick it when |
| --- | --- | --- | --- |
| **Normal** | `/normal` | The agent's own setup, unchanged | Default; everyday work |
| **Ask** | `/ask` | Direct answer. May use read-only tools to look things up. Makes no changes | You want information, not action |
| **Plan** | `/plan` | Investigates with read-only tools, then proposes a step-by-step plan you can execute. Makes no changes until you act on the plan | The task touches real systems and you want to review first |
| **Deep work** | `/deep`, `/deepwork`, `/deep_work` | Runs many iterations on its own to finish a complex, multi-step task. Full tool access | Long tasks that need many tool calls |
| **Research** | `/research` | Researches across the web, wiki and your files in parallel, then writes a cited Markdown report saved as an artifact, with a short cited summary in chat | You need sources and a report you can keep |

Type a message after the slash command to send it in that mode, for example `/ask what changed in last week's orders?`.

Things to know:

- **Ask**, **Plan** and **Research** only get read-only tools. Research also gets sub-agents, the task checklist and the report file.
- **Deep work** runs detached: it keeps going if you close the window. While it runs you can **Pause after this part** (finishes the current part, then pauses), **Stop** (cancels now), and later **Resume**. If it hits a limit you see **Continue**. Runs that need you show **Needs approval** in Chat history.
- An admin may switch a mode off for your agent, or limit Deep work to people with a permission. If you pick a mode that does not apply, the reply runs as Normal and shows *\{mode\} unavailable · ran as Normal* with the reason.
- A very long Normal turn can be handed off to a Deep work run automatically. The answer still lands in the same conversation.

## 2) Thinking display

When the model supports it and your admin has it on, the model's reasoning summary streams above the reply:

- While it runs: **Thinking…**, open.
- When the reply starts: it collapses to **Thought for 12s** (or **Thought process**). Click to expand.

The reasoning text is shown live only. After a reload you see only how long it thought, not the text. Some providers send no reasoning at all, so the block may not appear.

## 3) Tool cards

Each tool the assistant uses appears as a card under the reply: **Used web_search**, or **Used 4 tools** for a group (with *· 1 failed* if any failed). Status is **Running**, **Completed** or **Failed**.

Expand a card to see **Arguments** and **Result**, switchable between **Formatted** and **Raw**, with a copy button per section. Previews are shortened and redacted:

- **Redacted: \{keys\}** — secret-looking fields were masked.
- **Withheld by data classification.** — the output is classified above what the preview may show.
- **Truncated** — only the start is shown.

Tool cards are kept with the reply, so they are still there after a reload (as shortened previews).

## 4) Approval cards

The assistant asks before it runs a tool that can change something outside the chat: an MCP tool on a business system, a share link, a workflow trigger, a desktop action, and so on. Reading tools and the assistant's own scratch work (memory notes, generated files) usually run without asking. Your admin decides the exact rules.

The card shows the tool and its arguments and has three buttons:

| Button | Effect |
| --- | --- |
| **Approve** | Runs this call once. The next call to the same tool asks again |
| **Always allow in this chat** | Runs this call, and lets this tool run without asking for the rest of **this conversation** (any arguments) |
| **Reject** | Does not run it; the assistant continues without it |

"Always allow" never overrides your admin: a tool the admin set to **Always ask** or **Block**, a skill that requires confirmation, or a call that touches more sensitive data still asks (or is refused).

### Revoke an "always allow"

Open the **Session context** panel (⌘⇧I / Ctrl+Shift+I, or **Session context** in the command palette). The **Allowed in this chat** section lists every tool you always-allowed here. Use **Revoke** on one tool or **Revoke all**. The next call asks again.

Grants are also cleared when you edit an earlier message or restore another version of the conversation (section 13).

### Question cards

Sometimes the assistant asks you a question with a small form instead of guessing. Fill it in and submit; your answer is treated as your next message.

## 5) Artifacts

Documents, HTML pages, SVG, Mermaid diagrams and Markdown that the assistant creates as artifacts open in the **artifact panel** beside the chat.

| Control | What it does |
| --- | --- |
| **Preview** / **Code** | Rendered view or source |
| **Copy**, **Download** | Copy the source or download the file |
| **Edit** → **Save as new version** | Edit text artifacts in place. Saving creates a new version; earlier versions stay |
| **Share** | Create a share link for this version (section 11) |
| **Expand** / **Collapse** / **Close** | Panel size |

**Live streaming.** While the assistant writes an artifact, the panel opens and fills in as it is written (**writing…**, then **draft**). The stored file replaces the draft when it is saved. Some models deliver the content in one piece, so the preview may appear all at once. A fenced HTML, SVG, Mermaid or Markdown block in a normal reply has **Open in panel**.

**Version history and compare.** The panel shows which version you are looking at (**v3 of 5**) and lists earlier versions. **Compare versions** shows a **From** / **To** diff, **Inline** or **Side by side**. **Restore v\{n\}** (text artifacts) saves that version's content as a new latest version, so nothing is lost. Very different versions show *These versions differ too much to show line by line.*

**Artifact switcher.** **Artifacts in this chat (\{n\})** in the panel header lists every artifact in the conversation with the reply and prompt that produced it. **Show the message** jumps to it.

**Office files** (Word, Excel, PowerPoint) show a PDF preview when the deployment can render one, else the extracted text. If no preview is possible, download the file.

### Run scripts and "Ask to fix"

Previews run with scripts **off** (*Scripts are off for this preview.*). Where your host allows it, **Run scripts** turns them on inside an isolated frame with no network access; **Stop scripts** turns them off again.

If a running preview reports errors, the panel lists them (*This preview reported \{n\} errors*) with **Ask to fix**, which sends the errors back to the assistant in a new message. **Dismiss errors** hides the list.

Caveat: the production web and desktop builds block inline scripts, so **Run scripts** (and therefore **Ask to fix**) usually does not appear there. It works only where the host allows inline scripts. A preview that tries to navigate to another page is closed (*This preview tried to open another page, so it was closed.*).

## 6) Projects

A project groups chats that share instructions and knowledge files. Find **Projects** in the navigator.

- **New project** → name it → **Create**. **New chat in \{project\}** (also in the command palette) starts a chat inside it.
- **Project settings**:
  - **Instructions** — applied to every chat in the project (tone, audience, sources to prefer).
  - **Knowledge files** → **Add files**. Every chat in the project can read them.
  - **Starter prompts** — one per line; a new chat in the project shows them as suggestions.
  - **Default model** — preselected for new chats; you can still switch per chat.
  - **Members** — add people by email as **Editor** or **Viewer**. The owner can **Transfer ownership**.
  - **Color and icon**, **Description**.
  - **Move this chat here** / **Remove this chat from the project**.
  - **Archive** — chats keep their history but lose the project's instructions and files. Restore later from **Show archived**.

Your own personalization (section 8) applies too, but project instructions and what you ask for in a chat take precedence.

Known limits: chats in a project show in the navigator only once their agent's history is loaded (*Open the agent's history to see these chats.*). Members can list and search project files by name; full-text search inside project files currently works only for the person who uploaded them.

## 7) Connectors

Connectors are remote MCP servers that give the assistant your own tools. Open **Connectors** in the composer (the button also shows the chat's project).

If your organization has not turned personal connectors on, the menu says so. Use **Copy a request** to send your admin a ready-made request.

### Add a connector

- **Available from your organization** — connectors your admin pre-approved. **Connect \{name\}**.
- **Add custom connector** — enter **Name**, **Server URL** and **Authentication**: **No authentication**, **API token** (only if your admin allows it) or **OAuth sign-in** (enter the **OAuth client ID** and **OAuth client secret** you were given). The server must be on your organization's allowed domains (shown as *Allowed: …*).

Status dots: **Connected**, **Sign-in needed**, **Connection problem**, **Not checked yet**. **Blocked by org policy** means the connector's domain is no longer allowed.

### Sign in (OAuth)

Press **Sign in**. A browser window opens; finish signing in there, then come back. Tools load automatically, or press **Refresh \{name\}** if they do not. Use **Reconnect** if a sign-in expires. In the desktop app, refresh happens when the window regains focus.

### Use connectors per chat

Each connector has a checkbox: tick it to use that connector in **this chat**. New chats start with all your working connectors on. **Tools** lists what a connector offers. **Turn off \{name\} for all chats** disables it everywhere without removing it; **Remove \{name\}** deletes it.

Calls to connector tools go through the same approval cards as any other tool.

**Attach as context** lets you attach up to 10 resources a connector exposes; they show as chips next to the button.

If your admin pauses connectors for chat, the menu says *Connectors are paused by your administrator's chat settings.* Your connectors are kept but not used.

### Connector prompts

Connectors can offer ready-made prompts. Type `/` in the composer and pick one shown as `/<connector>:<prompt>`. If the prompt takes arguments, a form opens with one field per argument (required fields must be filled before **Run prompt**). You can also type them as `name=value` after the command. The expanded prompt is sent as your message.

## 8) Memory and personalization

Open both from the navigator **⋯** menu.

**Memory suggestions.** When you share a lasting fact in chat, the assistant may offer **Remember this for future chats?** You can edit the text, then **Remember** or **Not now**. Suggestions are only offered when memory saving is on for your agent, and the detector currently recognizes English phrasing only.

**Automatic memory.** When memory saving is on for your agent, the assistant keeps lasting facts from your chats on its own, such as preferences, roles and recurring details. Everything it keeps appears in the memory dialog below, where you can edit or forget it.

**Memory dialog.** *What \{agent\} remembers about you and your work.* Memories belong to the agent you are chatting with. You can **Search memories**, **Add a memory**, **Edit memory**, and **Forget memory**. Forgotten memories are no longer used in new chats.

**Personalization.** *How the assistant responds to you in every chat*: free-text instructions about you, **Response length** (Brief / Balanced / Detailed), **Tone** (Neutral / Friendly / Formal / Direct), **Reply language**, **Format** (Automatic / Paragraphs / Bullet points / Headings and tables).

## 9) Scheduled tasks

Ask the assistant in plain language, for example *"Every Monday at 9:00 Berlin time, summarize last week's open orders."* The assistant proposes the task and shows an approval card before it is created.

Rules:

- Recurring tasks run at most every **15 minutes**. One-time tasks can be up to about 11 months (330 days) ahead.
- You can have **20** active tasks.
- You can also ask the assistant to list or cancel your tasks.

**Where runs show up.** Each task reports into its **own conversation**, run as a Deep work run with the agent you scheduled it from. The navigator's **Scheduled** section lists your tasks with **Next: \{when\}**, **Paused** or **Last run failed**, and **Pause**, **Resume** and **Cancel** for each.

**Notifications.** When a run completes, fails, or waits for your approval, you get a notification with a short preview and a link to the conversation. If you scheduled the task from Teams or Lark, the notice also goes there. The desktop app shows an OS notification while its window is in the background.

Known limits:

- A run does not carry your sign-in, so tools that need your personal OAuth sign-in may fail.
- A run fails if another Deep work run is already active in that task's conversation.
- Each run re-checks that your user account still exists and the agent is still enabled; if not, the task is paused.

## 10) Citations

When the assistant uses web search, fetched pages, your files, knowledge or the wiki, the reply carries numbered markers like `[3]`. Click one to jump to the source. The **Sources** footer lists them (**File**, **Knowledge**, **Wiki**, or the web page), with **\{n\} consulted** for sources it read but did not cite, and **Show cited only** to hide those.

## 11) Sharing

Two kinds of share link:

| From | Shares |
| --- | --- |
| Conversation menu → **Share conversation** | A read-only copy of the conversation **as it is now**. Tool details and attachments are not included; later messages are not added |
| Artifact panel → **Share** | That version of the file, read-only |

In the share dialog choose **Expires after** (1, 7 or 30 days) and **Create and copy link**. **Active share links** shows each link's expiry and view count, with **Copy link** and **Revoke link**.

Who can open it: only people signed in to **the same workspace** whose data clearance covers the content. Others see an error. A revoked or expired link stops working at once (*This share link was revoked…* / *…has expired*).

Sharing may be unavailable in some deployments (*Sharing is not available here.*).

Expired and revoked links are deleted after a while (30 days by default; your admin can change it). When your account is removed from the workspace, your share links, preferences, connectors, scheduled tasks and memories are deleted too.

## 12) Command palette and keyboard shortcuts

Press **⌘K** (Ctrl+K) for the command palette. Besides chat actions (new chat, fork, compact, export, session files, settings) it lists:

- recent chats (search by title),
- **Switch to \{agent\}**,
- **New chat in \{project\}**,
- **Mode: \{mode\}** for each chat mode,
- **Keyboard shortcuts**.

Press **⌘/** (Ctrl+/) for the full shortcuts list:

| Keys (macOS / Windows, Linux) | Action |
| --- | --- |
| ⌘K / Ctrl+K | Open the command palette |
| ⌘⇧O / Ctrl+Shift+O | New conversation |
| ⌘⇧H / Ctrl+Shift+H | Chat history |
| ⌘⇧E / Ctrl+Shift+E | Export the conversation as PDF |
| ⌘⇧I / Ctrl+Shift+I | Session context panel |
| ⌘⇧F / Ctrl+Shift+F | Session files |
| ⌘/ / Ctrl+/ | Show these shortcuts |
| Enter | Send the message |
| Shift+Enter | New line in the message |
| `/` | Commands, modes and connector prompts |
| `@` | Mention a file or an agent |
| Esc | Close a menu, dialog or panel |

## 13) Edit, regenerate, and versions

Hover a message for its controls.

- **Edit message** on your own message, then **Save & send**. The old reply is kept as a version.
- **Regenerate response** re-runs the reply. **Regenerate with** (the chevron next to it) re-runs it on another model, for this turn only. It appears only when the agent allows more than one model.
- **‹ n/m ›** (**Previous version** / **Next version**, *Version n of m*) switches between versions. The arrows appear on your prompt and on the first reply after it.
- **Retry turn** re-sends a turn that failed.
- **Fork from here** starts a new chat from that point; **Fork conversation** copies the whole chat.

You cannot edit or switch versions while a run is still in progress. Editing or switching versions clears pending approval cards and your "always allow" grants for that chat.

## 14) Export

| Action | Result |
| --- | --- |
| **Export as Markdown** (conversation menu or palette) | Downloads the whole thread as a `.md` file |
| **Export conversation** / **Export PDF** | Downloads a PDF rendered by the server; if the deployment cannot render PDFs, falls back to your browser's print dialog |
| **Export selection as PDF** | Pick the first and last message of a range |

Exports contain the visible user and assistant text with an AI-generated notice. Hidden decision messages (your card clicks) are left out.

## 15) Feedback

Every assistant reply has **Good response** and **Bad response** (thumbs up and down). Click again to clear your rating. Ratings, with a short excerpt of the reply, go to your administrators and help them find and test bad answers. There is no comment box today.

In the web chat, people who can read LLM sessions (`agent.sessions.read`) also see **Open in Thrid Eye** on replies, which opens that request's trace in Admin (see [LLM Sessions, Third Eye, and consent](./llm-sessions-and-third-eye.md)).

## Troubleshooting

| You see | Meaning |
| --- | --- |
| *\{mode\} unavailable · ran as Normal* | The mode is off for this agent or does not apply here |
| *Your organization has reached its monthly AI usage budget…* | Your tenant spent its monthly budget; ask an admin |
| *Personal connectors are turned off for your organization.* | Ask an admin, or use **Copy a request** |
| *Some progress updates from this run are no longer available.* | Reload the conversation to see the full result |
| No **Run scripts** button | Your host blocks inline scripts (normal in production) |
| A tool asks every time despite "Always allow" | The admin set that tool to **Always ask**, or a skill requires confirmation |
