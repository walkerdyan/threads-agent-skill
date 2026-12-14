# Input formats
Use UTF-8 JSON arrays outside the installed skill. Examples are synthetic.
- discover: [{"topic":"debugging","author":"anon1","date":"2026-01-07","id":"p1","kind":"question"}]. Use one date convention and pseudonymous authors. Kinds are question, solution or other. Three distinct authors across two days is a pilot signal only. The same threshold is rechecked without the largest contributor. Keep source links separately for review.
- review: [{"topic":"debugging","id":"my1","views7d":120,"reply":false}]. For a replies goal, supply replies7d and pass replies after the file path. Use a single account and comparable cohort. Seven-day cumulative post views only. Use null for unavailable views. Include all planned topics or mark incomplete before interpreting the result.
- compare: [{"a":100,"b":120},{"a":90,"b":110},{"a":110,"b":100}]. Each row pairs comparable different posts at the same age and weekday. Randomize the variant order in advance. A is control, B is treatment. Use a predeclared absolute minimum gain for near-zero baselines.
- plan: pass three distinct topic names as separate arguments.

[Meta search](https://developers.facebook.com/documentation/threads/keyword-search) and [Insights](https://developers.facebook.com/documentation/threads/insights) describe the underlying data. Missing permissions can restrict search to the owner's posts.
