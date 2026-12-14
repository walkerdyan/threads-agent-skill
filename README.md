# threads-agent-skill

A Meta Threads skill for creators using **Claude Code or Codex**. Bring your own subject, audience, language and local schedule. Plan original text posts, publish within limits you choose, then use seven-day views or replies to decide what to try next.

**v0.3.0 · Public beta** · [Creator setup](skills/threads-agent-skill/references/creator.md) · [Autopilot](skills/threads-agent-skill/references/autopilot.md)

[繁體中文](README.zh-TW.md) · [Live setup & recovery](skills/threads-agent-skill/references/operations.md) · [Input formats](skills/threads-agent-skill/references/data.md) · MIT

## Choose a skill by task

Each directory installs independently. The first five work offline. Only the main skill handles account operations. It includes voice checks even when installed alone.

| Skill | Task |
| --- | --- |
| [th-research](skills/th-research/SKILL.md) | Find demand in supplied samples, analyze trends, outliers and audience fit |
| [th-write](skills/th-write/SKILL.md) | Write posts, chains, hooks or adaptations |
| [th-human](skills/th-human/SKILL.md) | Edit existing copy in the creator’s voice and compare facts across drafts |
| [th-reply](skills/th-reply/SKILL.md) | Draft comments, replies or quote posts |
| [th-audit](skills/th-audit/SKILL.md) | Review profile, positioning and results, then plan the next experiment |
| [threads-agent-skill](skills/threads-agent-skill/SKILL.md) | Connect, search, preview, schedule and publish within approvals, track results and run autopilot |

For editing alone, choose one command. Substitute any skill name above for `th-human`.

```sh
gh skill install walkerdyan/threads-agent-skill th-human --agent codex --scope user
gh skill install walkerdyan/threads-agent-skill th-human --agent claude-code --scope user
```

After starting a new session, try `$th-human` in Codex or `/th-human` in Claude Code followed by “Keep ‘Quick heads-up’ and the number. Edit this draft for clarity. Quick heads-up, it is worth noting that only 3 seats remain.”

The agent rewrites the draft. The script flags differences for review. It cannot identify AI authorship or predict reach. Try this inside `skills/th-human`

```sh
node scripts/human.mjs examples/before.txt examples/after.txt examples/voice.json
```

For the full set, extract the [six-skill ZIP](https://github.com/walkerdyan/threads-agent-skill/releases/download/v0.3.0/threads-skills-v0.3.0.zip). Copy the six sibling directories into `.agents/skills/` (Codex) or `.claude/skills/` (Claude Code) under your home directory. Back up any existing names first and restart your session.

## Install the main skill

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

The offline cooking example favors **Pantry ideas** for views. The Spanish photography example favors **Color** for replies. Both use synthetic data. In a real session give the agent a niche, time zone, audience and material you can substantiate. It will look for unmet demand, explain sampling limits and propose three topics rotated across three weekdays. The first trial explores topics. Subsequent paired trials change one setting at a time. Its decisions are heuristics, not forecasts.

Run inside `skills/threads-agent-skill` or the installed skill directory:

```sh
node scripts/cli.mjs demo
node scripts/cli.mjs discover examples/market.json
node scripts/cli.mjs demo examples/photography.json
node scripts/cli.mjs plan Portraits Landscapes Lighting
node scripts/cli.mjs review examples/results.json
node scripts/cli.mjs compare examples/pairs.json
node scripts/cli.mjs preview examples/batch.json
node --test
```

## Make it yours

Ask your agent:

> I teach watercolor to beginners in Brazil. Write in Brazilian Portuguese. My main goal is replies. Make a three-week plan for Monday, Wednesday and Friday at 19:00 in America/Sao_Paulo. Use only my notes. Show me the first draft before connecting an account.

Use `init` to create a private profile, then `schedule` to resolve dates and local UTC offsets. The optional `rehearse` command calls your own model CLI to draft and review without contacting Threads or storing a job. It may consume model credits. [Step-by-step setup](skills/threads-agent-skill/references/creator.md).

**No public search permission?** Leave search off. With search on, you can explicitly allow fallback on a keyword permission denial. The agent labels this limitation and uses only approved sources and local results. No geographic market is assumed.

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

No build step. From the repository root on Node 24+, run `node tools/sync.mjs --check` and `node --test`. After editing a shared source listed in `tools/sync.mjs`, run `node tools/sync.mjs` to refresh standalone copies. The entry point is [SKILL.md](skills/threads-agent-skill/SKILL.md). [Growth calculations](skills/threads-agent-skill/scripts/growth.mjs), [Meta transport](skills/threads-agent-skill/scripts/meta.mjs) and [queue](skills/threads-agent-skill/scripts/queue.mjs) can be tested independently. Do not submit real tokens, private comments or account exports in issues or pull requests.
