# mcp-twake-space

[![npm version](https://img.shields.io/npm/v/mcp-twake-space.svg)](https://www.npmjs.com/package/mcp-twake-space) [![CI](https://github.com/linagora/mcp-twake-space/actions/workflows/ci.yml/badge.svg)](https://github.com/linagora/mcp-twake-space/actions/workflows/ci.yml) [![License: AGPL-3.0](https://img.shields.io/badge/License-AGPL--3.0-blue.svg)](LICENSE) [![Node.js >= 22](https://img.shields.io/badge/node-%3E%3D22-brightgreen.svg)](https://nodejs.org/)

**Give your AI assistant secure access to Twake Space, the team spaces of the [Twake.ai](https://twake.ai) Digital Workplace: spaces, members, feed and the resources each space gathers.**

## What is it?

`mcp-twake-space` is a [Model Context Protocol](https://modelcontextprotocol.io) (MCP) server. MCP is the open standard that lets AI assistants (Claude Desktop, Claude Code, Hermes Agent, Cursor, VS Code and many others) use external tools. This server exposes your Twake Space to the assistant as **30 tools**: spaces, members, feed (posts, polls, sign-off requests, announcements, activity cards), unread counts and notifications, and actions as you: post, vote, react, decide, acknowledge, schedule a meeting, administer a space.

Twake Space gives each team one place for its chat, tasks, drive, mail and calendar. The server talks to the Twake Space backend API, either as **you** (an OIDC session token from your identity provider) or with a **personal API token** you can revoke at any time.

**Nothing is done without your prior approval.** Before every write, the server itself shows you the exact action (who acts, in which space, with which text) through MCP elicitation, and acts only on your explicit OK. A refusal, a timeout or a client that cannot ask means nothing is done.

## Part of Twake.ai

[Twake.ai](https://twake.ai) is the truly open source and sovereign Digital Workplace developed by [LINAGORA](https://linagora.com): Twake Mail, Twake Calendar, Twake Drive, Twake Chat, Twake Space and Twake Visio with a single account, hosted in France or on your own infrastructure.

Open source MCP servers connect AI assistants to the whole workplace:

| MCP server | Twake.ai service | Protocol |
|---|---|---|
| [mcp-twake-mail](https://github.com/linagora/mcp-twake-mail) | Twake Mail | JMAP |
| [mcp-twake-dav](https://github.com/linagora/mcp-twake-dav) | Twake Calendar and contacts | CalDAV / CardDAV |
| [mcp-twake-drive](https://github.com/linagora/mcp-twake-drive) | Twake Drive | cozy-stack API |
| [mcp-twake-chat](https://github.com/linagora/mcp-twake-chat) | Twake Chat | Matrix (end-to-end encrypted) |
| **mcp-twake-space** (this project) | Twake Space | Twake Space API |
| [mcp-twake-project](https://github.com/linagora/mcp-twake-project) | Twake Project (projects, boards, tasks) | Twake Project API |

`get_space` returns the ids of a space's Matrix space, team calendar, team mailbox and shared drive: with the other servers, one assistant can catch up on a whole team, from its feed to its conversation and its agenda.

## What it brings

- **Catch up**: "What happened in my spaces since Friday? What is waiting for me?" (approvals asked of you, polls you have not answered, announcements you have not acknowledged).
- **Read a team**: "Who is in the Design space, and what are its latest posts?"
- **Find**: "Find the posts about the budget in the Atlas space since September."
- **Act for you, with your OK each time**: "Vote Tuesday in the seminar poll", "Approve Bob's quote request with the comment OK", "Schedule a one-hour video meeting tomorrow at 2 pm in the Design space".
- **Prepare**: post a message, a poll, a yes/no question, a sign-off request or an announcement.
- **Organise**: create a space, rename it, change its tabs, add members, archive it.
- **One approval for a series of actions**: for three actions or more (several posts, several votes or members), the assistant asks you once for the exact list with `approve_batch`. Each approved call then runs without another question, once, within 15 minutes, in the session that approved it; anything else, or anything changed since, asks as usual (see [Approving a series of writes at once](#approving-a-series-of-writes-at-once)).
- **From the command line**: `npx mcp-twake-space call <tool>` and `npx mcp-twake-space tools` run every tool from a terminal or a script, with the server's configuration. A write you type in a terminal is approved without a question (`--i` asks first); a write started by an agent is refused, since agents write through their MCP tools, which ask you; without a terminal (cron), a write needs `--yes --as <name>`, for a name you allowed once in a terminal (see [From the command line](#from-the-command-line)).
- **Sovereignty**: the server runs next to your assistant and talks directly to your Twake Space.

## Features

### 30 MCP tools

| Category | Tools |
|---|---|
| Account | `whoami` (who the server acts as, approval mode) |
| Spaces | `list_spaces` (active, archived, in the Bin), `get_space` (members, groups, tabs, linked resources) |
| Feed | `get_feed` (category, text, since, pagination), `get_feed_item`, `get_pinned`, `get_unread` ¹, `catch_up` (every space since a date, what waits on you) |
| Notifications | `get_notifications`, `mark_notifications_read` ¹ ⚠️ |
| Directory | `search_directory` (people and groups of the organization) |
| Feed writes ⚠️ | `create_post` (message, poll, yes/no, sign-off request, announcement, feedback request), `edit_post`, `close_post`, `pin_announcement` |
| As you ¹ ⚠️ | `react`, `vote`, `decide_approval`, `answer_feedback`, `acknowledge`, `mark_feed_read`, `schedule_meeting` (video meeting in the team calendar) |
| Administration ⚠️ | `create_space`, `update_space`, `add_members`, `set_member_role` |
| Destructive ⚠️ | `delete_post`, `set_space_state` (archive, Bin, restore), `remove_member` |
| Approval | `approve_batch` (one approval for a series of actions, see [below](#approving-a-series-of-writes-at-once)) |

⚠️ = asks for your approval first. ¹ = session token only: Twake Space keeps these for a signed-in person and refuses them to API tokens. Read tools carry `readOnlyHint`; write tools carry `openWorldHint`, and destructive ones `destructiveHint`. The server never deletes a space for good.

### Highlights

- **Names, not ids**: spaces and members are found by name, username or email, accents and case ignored; an ambiguous name lists the candidates.
- **Links back to the app**: results carry the URL of the space or its feed.
- **Clear errors**: a missing scope says which one to add; an action Twake Space keeps for signed-in sessions says so.
- **Informed approval**: the prompt quotes the post you vote on, react to or decide on, names the people notified, and carries a unique reference.

## Requirements

- **Node.js** >= 22
- A **Twake Space** account, and either an **OIDC access token** accepted by Twake Space (audience of its backend) or an **API token** (`tws_…`)
- For writes, an MCP client that supports **elicitation** (Hermes Agent, Claude Code, VS Code…), or `TWAKE_SPACE_APPROVAL=client`
- An **MCP client**: Claude Desktop, Claude Code, Hermes Agent, Cursor, VS Code, or any MCP-compatible assistant

## Installation

### Quick start with mcp-twake-ai (recommended)

```bash
npx mcp-twake-ai setup
```

[mcp-twake-ai](https://github.com/linagora/mcp-twake-ai) sets up this server and the other Twake.ai MCP servers for your Twake.ai account: it asks for your email, signs you in at the Twake.ai identity provider (in the browser, or with a code over SSH), and finds the agents on your computer (Claude Code, Hermes, Claude Desktop, Cursor, VS Code) and the services of your account. It then installs pinned versions of the servers, writes their entries in each agent's configuration and checks that each server starts. For any other agent, `mcp-twake-ai export --agent <id>` writes the configuration files.

### Manual installation

```bash
npm install -g mcp-twake-space   # or run it on demand with npx -y mcp-twake-space
```

From source:

```bash
git clone https://github.com/linagora/mcp-twake-space.git
cd mcp-twake-space
npm install
npm run build          # then run: node build/index.js
```

## Configuration

### Acting as you (session token)

Twake Space accepts the OIDC access tokens of your identity provider when they carry its audience (the backend's `OIDC_AUDIENCE`, `twake-space` on the Twake.ai SaaS) and the `uuid`, `email`, `sid` and `org_id` claims in userinfo. Ask your identity provider administrator to add that audience and those claims to the OIDC client of your assistant, then give the server a command that prints a fresh access token:

```bash
TWAKE_SPACE_TOKEN_COMMAND="/usr/local/bin/mcp-twake-ai token space"   # prints {"access_token": "...", "expires_at": <epoch s>}
TWAKE_SPACE_OIDC_ISSUER=https://sso.example.com/                       # to know who you are (userinfo)
```

For Twake.ai, [mcp-twake-ai](https://github.com/linagora/mcp-twake-ai) provides that command (`mcp-twake-ai token space`); any other command printing this JSON works. Give the command with an absolute path, as some MCP clients do not see your `PATH`. It runs through the system shell (`sh`, or `cmd.exe` on Windows, where paths go in double quotes).

Everything is then done as you: posts, votes and decisions carry your name. Every one of them is approved by you first (below).

### Getting an API token

In Twake Space, open **Settings > API tokens** and create a **personal** token. Posts made with it are signed by the token, not by you, and it cannot vote, react, decide, mark as read or schedule meetings. Give it only what the assistant needs:

| Need | Scopes |
|---|---|
| Read spaces, feed and notifications | `space:read`, `feed:read`, `notifications:read` |
| Post in feeds | add `feed:write` |
| Administer spaces and members, search the directory | add `space:write`, `members:write` |

Pick a lifetime (7 to 365 days), copy the token once, and store it in a file only you can read, for instance:

```bash
umask 077; read -rsp "Token: " T; echo; printf %s "$T" > ~/.config/mcp-twake-space/token
```

### Prior approval

With `TWAKE_SPACE_APPROVAL=elicit` (the default), every write tool sends the client an [elicitation](https://modelcontextprotocol.io/specification/draft/client/elicitation) request before it acts, for instance:

```
Twake Space: Vote
As: Alice MARTIN (your account)
Space: Design team
On: Bob DURAND, 2026-11-03 10:00: « Which day for the seminar? »
Choice: Tuesday

Ref. 3f9a1c · Accept to do it now, refuse to cancel.
```

The server acts only on *accept*. On a refusal, a dismissal or a timeout (`TWAKE_SPACE_APPROVAL_TIMEOUT_MS`, 10 minutes by default) it does nothing and tells the assistant not to retry. A client without elicitation support gets an error and nothing is done. Set `TWAKE_SPACE_APPROVAL=client` only when your MCP client asks you to confirm every write tool itself. `USER_LANGUAGE=fr` writes the prompts in French.

Claude Code shows four lines of a request and hides the rest. It gets the same request as a form: the first lines say what is done, and each line that follows is a field already at *yes*, so that you can read everything, in a window of 110 columns or more. Turn one to *no* to refuse the action; to accept it as it is, press ↑ twice from the first field, then Enter.

### Environment

| Variable | Description | Default |
|---|---|---|
| `TWAKE_SPACE_URL` | Twake Space web app, e.g. `https://space.example.com` | required |
| `TWAKE_SPACE_TOKEN_COMMAND` | Command printing an access token (raw or JSON `{access_token, expires_at}`): OIDC session token or API token | |
| `TWAKE_SPACE_TOKEN_FILE` | File holding the API token (must be `0600`), read at each call | |
| `TWAKE_SPACE_TOKEN` | The token itself (development only) | |
| `TWAKE_SPACE_API_URL` | Backend API when not served under `<TWAKE_SPACE_URL>/api` | `<TWAKE_SPACE_URL>/api` |
| `TWAKE_SPACE_OIDC_ISSUER` | OIDC issuer, to know who you are with a session token | |
| `TWAKE_SPACE_APPROVAL` | `elicit`: the server asks you before every write; `client`: your MCP client does | `elicit` |
| `TWAKE_SPACE_APPROVAL_TIMEOUT_MS` | How long a prompt waits for your answer | `600000` |
| `USER_LANGUAGE` | Language of the prompts, `en` or `fr` | `en` |
| `USER_TIMEZONE` | IANA time zone for dates, e.g. `Europe/Paris` | system time zone |
| `TWAKE_SPACE_TIMEOUT_MS` | HTTP timeout | `30000` |

One of the three token variables is required. `mcp-twake-space check` tests the configuration.

## Use it with your assistant

### Claude Desktop

```json
{
  "mcpServers": {
    "twake-space": {
      "command": "npx",
      "args": ["-y", "mcp-twake-space"],
      "env": {
        "TWAKE_SPACE_URL": "https://space.example.com",
        "TWAKE_SPACE_TOKEN_FILE": "/home/alice/.config/mcp-twake-space/token",
        "USER_TIMEZONE": "Europe/Paris"
      }
    }
  }
}
```

### Claude Code

```bash
claude mcp add twake-space --scope user \
  -e TWAKE_SPACE_URL=https://space.example.com \
  -e TWAKE_SPACE_TOKEN_FILE=$HOME/.config/mcp-twake-space/token \
  -- npx -y mcp-twake-space
```

### Hermes Agent

Hermes shows the approval prompts in the desktop app, the terminal or on your messaging platform, and declines them where nobody can answer (cron jobs, one-shot queries).

```yaml
mcp_servers:
  twake_space:
    command: npx
    args: ["-y", "mcp-twake-space"]
    env:
      TWAKE_SPACE_URL: https://space.example.com
      TWAKE_SPACE_TOKEN_COMMAND: /usr/local/bin/mcp-twake-ai token space
      TWAKE_SPACE_OIDC_ISSUER: https://sso.example.com/
      TWAKE_SPACE_APPROVAL_TIMEOUT_MS: "330000"
      USER_LANGUAGE: fr
      USER_TIMEZONE: Europe/Paris
    timeout: 420            # longer than the approval wait
    elicitation:
      enabled: true
      timeout: 300
```

## From the command line

Every tool of this server can be called from a terminal or a script, with the same configuration (`TWAKE_SPACE_*` variables) as the server:

```sh
npx mcp-twake-space tools                      # one line per tool
npx mcp-twake-space call get_unread
npx mcp-twake-space call create_post --json @post.json
```

- `--arg key=value` is converted to the type the tool gives `key`; `--json` takes the whole arguments object (`@file`, or `-` for stdin). The result goes to stdout (`--json-output` for the raw result), everything else to stderr.
- Exit codes: 0 done, 1 the tool answered with an error, 2 wrong command or argument, 3 a write was not approved, 4 the server could not be reached.
- **Writes:** typed by you in a terminal, a write is approved without a question (`--i` asks first). Started by an agent (`CLAUDECODE` or `HERMES_HOME` set), a write is refused: agents write through their MCP tools, which ask you. Without a terminal (cron), a write is refused unless it passes `--yes --as <name>` for a name you allowed once, in a terminal, with `npx mcp-twake-space allow-unattended <name>`. The allowed names are shared by the six Twake.ai servers, in `~/.config/twake-ai/cli.json` (`%USERPROFILE%\AppData\Roaming\twake-ai\cli.json` on Windows).
- These rules stop an agent that follows instructions; they cannot stop a program that hides that it is an agent, or rewrites `cli.json`, under your account.
- With [mcp-twake-ai](https://github.com/linagora/mcp-twake-ai), `npx mcp-twake-ai call space …` does the same with your Twake.ai sign-in.

## Approving a series of writes at once

For three actions or more (several posts, several votes or members), an agent asks you once for the whole list with `approve_batch`: what they all share comes first, then what each one does. In Claude Code, each action has its own *yes* or *no*: you can refuse some of them and approve the others.

```
Approve these 3 actions at once?
As: Alice MARTIN (your account)
Each one runs only as listed, once, within 15 minutes.
❯ 1. Design team:  Yes
                   Post in the feed │ Text: The mock-up is ready.
  2. Management:   No
                   Post in the feed │ Text: The budget is approved.
  3. Design team:  Yes
                   Vote │ On: Bob DURAND, 2026-11-03 10:00: « Which day for the seminar? »
  3. 2/2:          Yes
                   │ Choice: Tuesday
```

- Each call that then carries the `batchId` and matches an approved action exactly runs without another question, once, within 15 minutes. A call that is not in the list, or whose own approval text changed since you approved, asks as usual.
- An action too long to be read in a list (over 1,800 characters of its own) is left out, and asks on its own. A list holds 50 actions, or 12,000 characters: the agent asks again for the rest.
- A list with an action that cannot be done (a wrong argument, a post that no longer exists) is refused before you are asked, and the agent told why.
- A batch belongs to the session that approved it, and is forgotten when that session ends. With `TWAKE_SPACE_APPROVAL=client`, there is no batch.

## Recommended safe configuration

- Give the token only the scopes you need (read only to start), and the shortest lifetime you can live with.
- Keep `TWAKE_SPACE_APPROVAL=elicit`: every write waits for your explicit OK, whatever the assistant decides. For a read-only assistant, also exclude the write tools in your MCP client.
- Read each prompt: it says who acts (you, or the token), where, and exactly what.
- Feed posts, card titles and previews are written by other people and apps (prompt injection): see [SECURITY.md](SECURITY.md).

## Limits

- With an API token, Twake Space refuses the unread counts, marking as read, reactions, votes, decisions, feedback answers, acknowledgements and meetings: use a session token for them. `catch_up` works with both.
- `schedule_meeting` asks the team calendar to create the meeting; Twake Space has no API to cancel it: cancel it in Twake Calendar.

## Usage examples

- "What happened in my spaces since Friday, and what is waiting for me?"
- "Summarise the Design space feed for this week."
- "Which approvals are pending in the Atlas space?"
- "Who are the members of the Sales space, and what is its Matrix space id?"
- "Approve Bob's sign-off request on the quote, with the comment: OK for me."
- "Schedule a one-hour video meeting tomorrow at 2 pm in the Design space."
- "Create a space Onboarding with chat, drive and calendar, and add Bob as editor."

## Troubleshooting

| Symptom | Fix |
|---|---|
| `TWAKE_SPACE_URL is required` | Set the web app URL. |
| `HTTP 401 unauthorized` | The token is invalid, expired or revoked: create a new one. A session token must carry the Twake Space audience. |
| `HTTP 403 forbidden` with a session token | Userinfo lacks `org_id`: ask your identity provider administrator. |
| `cannot ask the user for approval` | Your MCP client does not support elicitation: use one that does, or `TWAKE_SPACE_APPROVAL=client` if it confirms writes itself. |
| `insufficient_scope` | The error names the missing scope: create a token with it. |
| `must not be readable by other users` | `chmod 600` the token file. |
| A space is not found | `list_spaces` shows what the token reaches; a token can cover a list of spaces only. |

## Development

```bash
npm install
npm run typecheck        # sources and tests
npm run build
npm test                 # Vitest: unit tests, tools against a fake Twake Space backend,
                         # and the built server over stdio (approval prompts included)
```

Live tests against a real Twake Space, in a space where you are the only member (both scripts refuse any other):

```bash
LIVE_SPACE='<space>' TWAKE_SPACE_URL=… TWAKE_SPACE_TOKEN_FILE=… TWAKE_SPACE_APPROVAL=client node scripts/live.mjs   # API token
LIVE_SPACE='<space>' TWAKE_SPACE_URL=… TWAKE_SPACE_TOKEN_COMMAND=… TWAKE_SPACE_OIDC_ISSUER=… node scripts/live-session.mjs  # as you
```

`live-session.mjs` answers the approval prompts itself: it refuses once (nothing must be posted), then accepts reversible actions and undoes them.

## Contributing

Contributions are welcome: read [CONTRIBUTING.md](CONTRIBUTING.md) and our [Code of Conduct](CODE_OF_CONDUCT.md). Please report vulnerabilities privately as described in [SECURITY.md](SECURITY.md). Release notes are in [CHANGELOG.md](CHANGELOG.md).

## License

Licensed under the **GNU Affero General Public License v3.0** ([AGPL-3.0](LICENSE)).

Copyright © 2026 [LINAGORA](https://linagora.com)

## About

`mcp-twake-space` is developed by [LINAGORA](https://linagora.com), French open source software publisher, as part of [Twake.ai](https://twake.ai). For support, hosting or integration of Twake.ai and its AI connectors, contact LINAGORA at [https://linagora.com](https://linagora.com).
