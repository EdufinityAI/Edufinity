# Edufinity Game Components

Reusable single-file learning games. Each game follows the same pattern:

- One HTML file contains a replaceable `*_CONFIG` object followed by a frozen engine.
- One JSON schema validates that config.
- One `USE_*.md` file explains when to use the game and what it emits.

## Games

- `quiz.html` - scored questions with single, multiple, boolean, and text answers.
- `mini_puzzle.html` - sequence ordering.
- `arrow_matching.html` - two-column matching with connection lines.
- `category_sort.html` - sorting items into buckets.
- `memory_match.html` - flip-card memory matching.

All components emit a result through `window.parent.postMessage(...)` and
`window.onResult(payload)` when the learner completes or checks the activity.
