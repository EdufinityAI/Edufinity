# USE_QUIZ

A graded knowledge check. Renders questions of four types, grades them, shows
a score and a per-question review. Use it to verify recall or understanding.

**Files**
- `quiz.html` - the engine. Copy verbatim; replace only the `QUIZ_CONFIG` object.
- `quiz.schema.json` - validates `QUIZ_CONFIG`. Validate before shipping.

## When to use
Reach for the quiz when the learner should *answer* discrete questions and get
scored. If the goal is to arrange items in order, use `mini_puzzle`. If the goal
is to connect items across two sets, use `arrow_matching`.

## Input
Produce one `QUIZ_CONFIG` object. Fill the slots; keep 4-6 questions drawn from
the current material; give every question an `explanation`.

```json
{
  "title": "Invoice Exception Handling",
  "subtitle": "Check your understanding before moving on.",
  "settings": {
    "feedback": "after-each",
    "passingScore": 0.7,
    "allowRetry": true,
    "showExplanations": true
  },
  "questions": [
    {
      "id": "q1",
      "type": "single",
      "prompt": "Where do exceptions route on the touchless path?",
      "options": [
        { "id": "a", "text": "To a human reviewer", "correct": true },
        { "id": "b", "text": "They are auto-approved" },
        { "id": "c", "text": "They are deleted" }
      ],
      "explanation": "Exceptions leave the automated path and go to a person."
    },
    {
      "id": "q2",
      "type": "text",
      "prompt": "What acronym names money a business owes its suppliers?",
      "accepted": ["AP", "accounts payable"],
      "explanation": "Accounts Payable (AP)."
    }
  ]
}
```

Field summary. `title` (required) heads the card. `settings.feedback` is
`"after-each"` (grade on Check) or `"at-end"` (defer to results).
`settings.passingScore` is a fraction 0-1. Each question has `id`, `type`,
`prompt`, `explanation`, optional `points` (default 1). Question types:
`single` (exactly one correct option), `multiple` (the exact correct set),
`boolean` (two options, one correct), `text` (free input matched against
`accepted`, case-insensitive after trimming). `theme` optionally overrides CSS
tokens (`accent`, `radius`, etc.). The schema is authoritative for all constraints.

## Output
On reaching the results screen the component emits a result twice: as a
`postMessage` to the parent frame, and via a `window.onResult(payload)` hook if
the host defines one.

```json
{
  "component": "quiz",
  "completed": true,
  "score": { "earned": 3, "possible": 4, "fraction": 0.75, "passed": true },
  "answers": [ { "id": "q1", "correct": true }, { "id": "q2", "correct": false } ]
}
```

The `score` object has the same shape across every component in this library, so
a skill can consume any component's result the same way: read `score.passed` to
branch, `score.fraction` to record mastery.
