# threads-agent-skill

A Meta Threads growth skill for **Claude Code and Codex**. Find recurring questions, publish a reviewed series of original posts, and use seven-day results to choose what to test next.

[繁體中文](README.zh-TW.md) · [Live setup & recovery](skills/threads-agent-skill/references/operations.md) · [Input formats](skills/threads-agent-skill/references/data.md) · MIT

## Install

Use Node.js 24+ and a recent GitHub CLI with `gh skill`. No npm packages, model API key or Meta account are needed for offline analysis. Choose your host and start a new session after installing.

**Claude Code**

```sh
gh skill install walkerdyan/threads-agent-skill threads-agent-skill --agent claude-code --scope user
```

**Codex**

```sh
gh skill install walkerdyan/threads-agent-skill threads-agent-skill --agent codex --scope user
```

Without GitHub CLI, clone this repository and copy the entire `skills/threads-agent-skill` directory into an unused `~/.claude/skills/threads-agent-skill` or `~/.agents/skills/threads-agent-skill` directory. Use project scope instead of user scope to limit discovery to a single project.

## First session

> Use threads-agent-skill to run the offline demo. Show which topic keeps its lead after removing the largest post. Draft a follow-up tag experiment. Do not publish.

The synthetic example favors **Student projects**. In a real session give the agent a niche, time zone, audience and material you can substantiate. It will look for unmet demand, explain sampling limits and propose three topics rotated across three weekdays. The first trial explores topics. Subsequent paired trials change one setting at a time. Its decisions are heuristics, not forecasts.

Run inside `skills/threads-agent-skill` or the installed skill directory:

```sh
node scripts/cli.mjs demo
node scripts/cli.mjs discover examples/market.json
node scripts/cli.mjs plan Tools Debugging News
node scripts/cli.mjs review examples/results.json
node scripts/cli.mjs compare examples/pairs.json
node scripts/cli.mjs preview examples/batch.json
node --test
```

## How much runs automatically?

**Autopilot** can research, write, independently review, schedule and publish new text posts under a time-limited policy, then use real seven-day metrics in subsequent decisions. Choose Codex or Claude Code as the local runner. Start with [the policy guide](skills/threads-agent-skill/references/autopilot.md). A running worker, CLI authorization, model usage and a Threads token are required. No unattended access is enabled on install.

**Batch mode** keeps every text under your direct review.

| Stage | What runs | What you control |
| --- | --- | --- |
| Research | The agent expands search terms, samples recent and popular results and classifies evidence. | Provide authorized search access or your own export. |
| Drafting | The agent writes original posts in your voice and proposes a schedule. | Review sources, account, text and times. Replies stay drafts. |
| Execution | A local worker checks identity, quota and state, then publishes approved single text posts. | Approve a batch once, pause or cancel. Keep the worker online. |
| Learning | The worker stores 24-hour and seven-day metrics. The agent compares cohorts and drafts the next test. | Run the agent again for the next plan and approve its new batch. |

See [operations](skills/threads-agent-skill/references/operations.md) before connecting an account. This release uses your own Threads token and app permissions. No credentials are bundled. Search may cover only your account without public access. The worker cannot guarantee delivery during downtime, and unresolved sends are never blindly retried. Live Meta publication requires your own validation. Tests use simulated API responses.

### Data and privacy

The CLI keeps approved posts and measurements in a local SQLite file outside the skill. The selected agent can process data you share according to its own settings. Keep tokens out of prompts, logs and version control. Uninstalling the skill does not erase the database or revoke Meta authorization.

### Development

No build step. Run `node --test` from the skill directory on Node 24+. The entry point is [SKILL.md](skills/threads-agent-skill/SKILL.md). [Growth calculations](skills/threads-agent-skill/scripts/growth.mjs), [Meta transport](skills/threads-agent-skill/scripts/meta.mjs) and [queue](skills/threads-agent-skill/scripts/queue.mjs) can be tested independently. Do not submit real tokens, private comments or account exports in issues or pull requests.
