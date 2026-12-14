# Set up a creator

Run from the installed skill folder. Store the private profile and policy outside that folder and outside source control. Examples are fictional. A creator can start with an offline demo or a few notes, without providing credentials.

## 1. Define the audience

Ask what they create, for whom, in what language, what original evidence can be shared, and what counts as success. Keep their voice and factual constraints. Do not assume a topic, target country or schedule.

- A cook targeting time-poor beginners can compare a one-bowl recipe, a substitution and an equipment tip.
- A Spanish-language photographer can test questions about framing, available light and color.
- A craft teacher can rotate beginner mistakes, small exercises and finished work. A writer can compare dialogue, character and editing prompts.

Use photos or videos as draft suggestions only. Live publishing supports single text posts. For personal, high-stakes or time-sensitive claims use manually reviewed batches.

## 2. Make a private profile

Replace the uppercase arguments with actual paths. The init and schedule commands create new files and refuse to overwrite existing ones.

```sh
node scripts/cli.mjs init NEW_PROFILE.json
node scripts/cli.mjs demo NEW_PROFILE.json
node scripts/cli.mjs schedule NEW_PROFILE.json NEW_POLICY.json
node scripts/cli.mjs policy NEW_POLICY.json
```

Edit the profile after init and before generating a schedule. Copy [a Spanish example](../examples/photography.json) instead if useful. Use UTF-8. The offline demo simulates results and rotating topics. Its numbers are never used in production. Autopilot determines the topic per slot using approved evidence and available signals.

| Field | What to set |
| --- | --- |
| account | Numeric Threads ID string from whoami. Leave the placeholder only for offline use. |
| language / voice / audience | BCP 47 language tag such as fr-CA, pt-BR or ja-JP, plus voice and audience in plain language. Model language matching is best effort. |
| timeZone | IANA time zone such as America/Bogota, Asia/Kolkata or Africa/Lagos. Match your audience's local clock. |
| weekdays / time / weeks | Unique Sun through Sat codes, 24-hour HH:mm and 1–12 weeks. By default the first week begins tomorrow locally. Append YYYY-MM-DD to schedule to choose a start date. |
| goal | views for exposure or replies for conversation. Use comparable seven-day posts. Both measures count events, not unique people. |
| topics | 1–9 distinct names with a search keyword and cleared, verifiable evidence per topic. Avoid private details. Change the policy when evidence expires. |
| runner / blocked | codex or claude, and literal phrases to exclude. Filtering complements manual review. |
| keep / samples (optional) | Arrays of signature expressions and cleared writing samples. Up to five samples go to the writing model. Leave out private material. Style observations are supplied to the existing second-pass reviewer. |
| search / onSearchDenied | Start with search false. If enabled, choose stop or own-data. For keyword search HTTP 403 code 10 only, own-data continues with approved sources and local observations. Other errors skip the attempt. |
| maxPosts | Maximum planning attempts, 1–31. Rejections and errors consume attempts. No auto-renewal. |

The schedule resolves local time to an explicit offset on each date. Ambiguous and nonexistent times are rejected. Slots must be at least 24 elapsed hours apart, which can rule out adjacent days during a spring clock change. Use fewer days or adjust the dates. At most 60 slots in 90 days. Rebuild and reapprove after changes.

## 3. Check a draft before enabling live mode

After the creator consents to sending the profile's editorial fields to the selected model and using model credits, run `node scripts/cli.mjs rehearse NEW_POLICY.json`. This invokes the local agent CLI up to twice, uses a simulated account and an in-memory queue, and performs no Meta calls. It does not persist an approval. Model provider logs may still apply. A skipped or rejected draft needs investigation.

For actual authorization see [batch operations](operations.md) and [autopilot](autopilot.md). Never treat a successful demo or rehearsal as a live permission check.
