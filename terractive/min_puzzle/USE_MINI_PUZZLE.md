# USE_MINI_PUZZLE

A sequence-ordering exercise. The learner reorders a shuffled list until it is
in the correct order, then checks it. Use it to test whether someone knows the
*order* of a process or the ranking of items.

**Files**
- `mini_puzzle.html` — the engine. Copy verbatim; replace only `PUZZLE_CONFIG`.
- `mini_puzzle.schema.json` — validates `PUZZLE_CONFIG`. Validate before shipping.

## When to use
Use this when order is the thing being learned — steps of a workflow, stages of
a lifecycle, chronological events. If the learner should answer questions, use
`quiz`. If they should connect items across two sets, use `arrow_matching`.

## Input
Produce one `PUZZLE_CONFIG`. List the items in their *correct* order and give
each its `position`; the engine shuffles them for display. Keep 3–7 items —
longer lists get tedious to reorder.

```json
{
  "title": "Invoice-to-Pay Sequence",
  "subtitle": "Put the steps in the order they happen.",
  "instruction": "Arrange the steps from first to last.",
  "settings": { "passingScore": 1.0, "allowRetry": true, "shuffle": true },
  "items": [
    { "id": "s1", "text": "Supplier submits an invoice", "position": 1 },
    { "id": "s2", "text": "System captures and reads the invoice", "position": 2 },
    { "id": "s3", "text": "Three-way match runs against PO and receipt", "position": 3 },
    { "id": "s4", "text": "Approver reviews any exceptions", "position": 4 },
    { "id": "s5", "text": "Payment is scheduled and released", "position": 5 }
  ]
}
```

Field summary. `title` (required). `instruction` is the line above the list.
Each item has `id`, `text`, and `position` — the correct 1-based rank.
`position` values must be unique and cover 1..N with no gaps. `settings.passingScore`
is the fraction of items that must land in the right place to pass (1.0 = every
item exactly right). `settings.shuffle` (default true) randomizes the starting
order. The schema is authoritative for all constraints.

## Output
On Check, the component emits its result via `postMessage` and `window.onResult`.

```json
{
  "component": "mini_puzzle",
  "completed": true,
  "score": { "earned": 4, "possible": 5, "fraction": 0.8, "passed": false },
  "order": ["s1", "s2", "s4", "s3", "s5"]
}
```

`score.earned` counts items in their correct position; `order` is the learner's
final arrangement (ids). The `score` object matches every component in this
library, so a skill branches on `score.passed` the same way regardless of type.
