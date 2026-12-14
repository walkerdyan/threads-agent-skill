# Discussion trials

L0 describes a fact, L1 offers an opinion, L2 asks about a genuine trade-off, L3 challenges a common assumption with specific evidence. Reject humiliation, false claims, rage bait and artificial comparisons at every level. Never assume controversy improves reach.

Pre-register a trial in the private strategy record. Pick a single account, two levels, a seven-day goal and at least three pairs. Randomize the order of original posts. Match topic, weekday, local time, language, format and tag within each pair. Do not use reposts. Example row for one arm:

```json
{"id":"post1","topic":"cooking","reply":false,"level":"L1","pair":"p1","arm":"a","slot":"Mon 18:00 UTC","views7d":120,"replies7d":4}
```

Keep all planned pairs. Unknown counts are null. Omit pair on exploratory posts. Run `node scripts/discussion.mjs FILE.json views` from this skill. If nextTest is null, retain the baseline or collect missing evidence. If a level qualifies, replicate the contrast with fresh examples only after checking reply quality and factual corrections. Never infer causality. Write the result and limits into the next research brief. This does not start a scheduler or change authorization.
