# Live operations

For autonomous generation after one policy approval see [Autopilot](autopilot.md). The following batch workflow shares the same account queue and pause switch.

Run from the installed skill directory with Node 24+. All commands below follow `node scripts/cli.mjs` unless specified. Keep state and private material outside the installation. The offline examples use no account.

## Connect one account

Use your own [Meta Threads app](https://developers.facebook.com/documentation/threads/get-started) and obtain a Threads user token through Meta's authorization tools or an OAuth service you control. Supply it as THREADS_ACCESS_TOKEN through a trusted secret manager in the worker environment. Never paste the token into chat. No shared OAuth server is included. Renew the token on the server side before expiry using [Meta's rules](https://developers.facebook.com/documentation/threads/get-started/long-lived-tokens). The worker does not refresh it.

Run `whoami` and confirm username, then set THREADS_ACCOUNT_ID to the exact numeric ID string. Verify again before the first batch. Grant only needed scopes.

| Action | Scope in addition to threads_basic |
| --- | --- |
| search | threads_keyword_search with public search approval. Without approval results may be owner-only. |
| collect | threads_manage_insights |
| publish | threads_content_publish. Without Advanced Access, use an authorized tester. |

The worker trusts the local account and files. Restrict access to the state directory. Only run trusted code with a token. For an agent that must have no publishing credential, run research with a separate read-only token and approve batches in a trusted operator terminal. A local hash cannot protect against someone who controls your machine.

## Queue and delivery

1. Copy [the example](../examples/batch.json) outside the repo. Replace account, text, source, topic, timestamp and optional tag. Use ISO timestamps with UTC offset, chronological order, 1–9 new posts at least 24 hours apart and within 31 days. Tag excludes # and periods. The local character estimate is conservative for common emoji. Meta makes the final validation.
2. `preview FILE` checks locally. Inspect the exact UTC slots and posts. Once approved, `approve FILE HASH` writes to the local queue. It does not send a post immediately, but a running worker will publish it when due. Changes require a new preview. To revise, cancel pending jobs first. Identical normalized text remains reserved even after cancellation. Rework the copy.
3. `status` shows jobs and batch hashes. `cancel JOB_NUMBER` cancels one pending job. `pause` stops future publishing for this account. Already dispatched requests may complete. `resume` enables remaining valid slots. Stop the worker to also stop collection.
4. Run `node scripts/watch.mjs` in the foreground on a trusted always-on machine, or schedule `node scripts/cli.mjs cycle` every ten minutes with the same account and state directory. Stop with Ctrl+C. The worker exits on fatal authorization or connection errors. Inspect job errors even when the process exits normally. Use `tick` for publishing alone or `collect` for read-only data collection. After an hour, unattended slots expire. A stopped computer cannot publish.
5. Use `report HASH` for decisions. Post snapshots are sampled in the first hour after 24 and 168 hours from confirmed delivery. Missed readings stay missing. The follower change uses the last eight available UTC daily samples, independent of the batch. Check actual dates. Per-post views are display counts. The worker does not measure unique audience or discovery source.

## Recovery

- A container can be waiting for processing. Later ticks inspect the same ID. A crash during creating can leave a job in creating. Check the account, cancel that job, and prepare a new reviewed draft. The two-step API does not auto-publish on creation.
- Publishing, unknown and needs-id are locked against repeat writes. A later tick queries container status. If published without a confirmed media ID, find the real post ID and use `reconcile JOB_NUMBER MEDIA_ID`. It checks owner, text and timestamp. If verification fails, leave it locked for manual investigation. Do not pass a container ID as a media ID.
- If access expires or the account changes, pause, reauthorize and verify identity before resuming. A missing insights scope need not prevent a separately authorized tick. Never infer zero views from an error.
- Local SQLite defaults to ~/.threads-agent/state.sqlite or THREADS_STATE_DIR/state.sqlite. It stores plain text posts, evidence labels, times, IDs, errors and metrics, not the token. To retire, stop the worker, revoke access at Meta and archive or remove the private state directory yourself. All accounts using that directory share the database.

[Publishing](https://developers.facebook.com/documentation/threads/posts) · [Limits and status](https://developers.facebook.com/documentation/threads/troubleshooting) · [Insights](https://developers.facebook.com/documentation/threads/insights)
