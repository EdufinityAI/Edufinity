# USE_MEMORY_MATCH

A memory card matching game. The learner flips two cards at a time and keeps
matched pairs. Use it for compact term/meaning, symbol/name, or prompt/answer
practice where repetition helps recall.

**Files**
- `memory_match.html` - the engine. Copy verbatim; replace only `MEMORY_MATCH_CONFIG`.
- `memory_match.schema.json` - validates `MEMORY_MATCH_CONFIG`. Validate before shipping.

## When to use
Use this when quick recognition and recall are the target. For a visible
two-column matching task, use `arrow_matching` instead.

## Input
Produce one `MEMORY_MATCH_CONFIG`. Keep 3-8 pairs so the grid stays usable on
small screens.

```json
{
  "title": "AP Term Memory Match",
  "instruction": "Flip two cards. Matched pairs stay open.",
  "settings": { "allowRetry": true, "shuffleCards": true },
  "pairs": [
    { "id": "p1", "a": "PO", "b": "Purchase order" },
    { "id": "p2", "a": "AP", "b": "Accounts payable" }
  ]
}
```

## Output
When all pairs are found, the component emits its result via `postMessage` and
`window.onResult`.

```json
{
  "component": "memory_match",
  "completed": true,
  "score": { "earned": 4, "possible": 4, "fraction": 1, "passed": true },
  "moves": 7
}
```
