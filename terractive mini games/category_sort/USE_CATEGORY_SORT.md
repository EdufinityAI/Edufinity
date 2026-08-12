# USE_CATEGORY_SORT

A category sorting exercise. The learner drags each item into the right bucket,
then checks the result. It also supports selecting an item and choosing a bucket
for keyboard or touch use. Use it for classification, examples/non-examples,
risk types, document types, or any topic where the learner must group concepts.

**Files**
- `category_sort.html` - the engine. Copy verbatim; replace only `CATEGORY_SORT_CONFIG`.
- `category_sort.schema.json` - validates `CATEGORY_SORT_CONFIG`. Validate before shipping.

## When to use
Use this when the skill is deciding which group an item belongs to. If the
learner should order steps, use `mini_puzzle`. If they should connect pairs, use
`arrow_matching`.

## Input
Produce one `CATEGORY_SORT_CONFIG`. Define 2-5 categories and 4-12 items. Each
item's `category` must reference an existing category id.

```json
{
  "title": "Sort the AP Concepts",
  "instruction": "Drag each item into the category it belongs in.",
  "settings": { "passingScore": 1.0, "allowRetry": true, "shuffleItems": true },
  "categories": [
    { "id": "doc", "text": "Documents" },
    { "id": "risk", "text": "Risks" }
  ],
  "items": [
    { "id": "i1", "text": "Purchase order", "category": "doc" },
    { "id": "i2", "text": "Duplicate invoice", "category": "risk" }
  ]
}
```

## Output
On Check, the component emits its result via `postMessage` and `window.onResult`.

```json
{
  "component": "category_sort",
  "completed": true,
  "score": { "earned": 5, "possible": 6, "fraction": 0.833, "passed": false },
  "placements": [ { "id": "i1", "category": "doc", "correct": true } ]
}
```
