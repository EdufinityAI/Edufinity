# USE_ARROW_MATCHING

A two-column matching exercise. The learner draws a connection from each item on
the left to its match on the right, then checks. Use it to test paired
associations - term/definition, cause/effect, field/source.

**Files**
- `arrow_matching.html` - the engine. Copy verbatim; replace only `MATCHING_CONFIG`.
- `arrow_matching.schema.json` - validates `MATCHING_CONFIG`. Validate before shipping.

## When to use
Use this when the skill is a *correspondence* between two sets. If the learner
should answer questions, use `quiz`. If they should order one set, use
`mini_puzzle`.

## Input
Produce one `MATCHING_CONFIG`. Give both columns their items with stable `id`s,
then declare the correct connections in `pairs` - one entry per left item. The
engine shuffles the right column for display. Keep 3-6 pairs.

```json
{
  "title": "Match the Term to Its Meaning",
  "subtitle": "Connect each term on the left to its definition.",
  "instruction": "Tap a term, then tap its match.",
  "settings": { "passingScore": 1.0, "allowRetry": true, "shuffleRight": true },
  "left": [
    { "id": "l1", "text": "PO" },
    { "id": "l2", "text": "GRN" },
    { "id": "l3", "text": "AP" }
  ],
  "right": [
    { "id": "r1", "text": "Record that goods were received" },
    { "id": "r2", "text": "Money owed to suppliers" },
    { "id": "r3", "text": "Buyer's order sent to a supplier" }
  ],
  "pairs": [
    { "left": "l1", "right": "r3" },
    { "left": "l2", "right": "r1" },
    { "left": "l3", "right": "r2" }
  ]
}
```

Field summary. `left` and `right` are the two columns; every item needs a unique
`id` and `text`. `pairs` lists the correct `left` to `right` connections, one per
left item, referencing ids that exist in the arrays. `settings.passingScore` is
the fraction of correct connections required to pass. `settings.shuffleRight`
(default true) randomizes the answer column. The schema checks shape;
additionally confirm each `pair` references real ids and each left appears once.

## Output
On Check, the component emits its result via `postMessage` and `window.onResult`.

```json
{
  "component": "arrow_matching",
  "completed": true,
  "score": { "earned": 2, "possible": 3, "fraction": 0.667, "passed": false },
  "connections": [
    { "left": "l1", "right": "r3", "correct": true },
    { "left": "l2", "right": "r1", "correct": true },
    { "left": "l3", "right": "r3", "correct": false }
  ]
}
```

`connections` is what the learner drew, each flagged `correct`. The `score`
object matches every component in this library, so a skill reads `score.passed`
and `score.fraction` the same way across quiz, mini_puzzle, and arrow_matching.
