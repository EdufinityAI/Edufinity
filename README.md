# Edufinity API

Learning-only discussion API backed by Neon Postgres. It exposes:

- `POST /v1/discussions/start_discussion`
- `POST /v1/discussions/:discussionId/reply`
- `GET /v1/discussions?user_id=...`

## Setup

1. Copy `.env.example` to `.env` and fill in `DATABASE_URL` and one provider key.
2. Run `db/migrations/0001_discussions.sql` against the Neon branch.
3. Run `npm run dev`.

`LLM_PROVIDER` can be `openai`, `anthropic`, `google`, or `openai-compatible`. The compatible option accepts `LLM_API_KEY` and an optional `LLM_BASE_URL`, which makes the API usable with OpenAI-compatible gateways and providers without changing routes or persistence.

## Example

```bash
curl -X POST http://localhost:3000/v1/discussions/start_discussion \
  -H "content-type: application/json" \
  -d '{"user_id":"user_123","message":"I want to learn Python"}'
```

The response contains an `ai_response.options` array when a guided choice is useful. The client may send either an option's `value` or any custom text to the reply endpoint. Explicit weather requests return `This out of my scope, let's focus on learning stuff.` without calling the model.

```json
{
  "discussion": { "id": "...", "userId": "user_123" },
  "ai_response": {
    "message": "What would you like to use Python for?",
    "options": [
      { "id": "data", "label": "Data analysis", "value": "I want Python for data analysis." },
      { "id": "web", "label": "Web development", "value": "I want Python for web development." }
    ]
  }
}
```

## API contract

`POST /v1/discussions/start_discussion` accepts `{ user_id, message }` and returns the new discussion plus an AI response.

`POST /v1/discussions/:discussionId/reply` accepts `{ user_id, message }` and returns the AI response. A discussion is always read and written through its `user_id`; this is deliberately ready for authentication to replace the caller-provided ID later.

`GET /v1/discussions?user_id=user_123&limit=20&cursor=<ISO-8601>` returns that learner's active discussions, newest first. Use `next_cursor` for cursor pagination.

## Data model

`discussions` is the stable parent record; `discussion_messages` is an append-only ordered history. Message records include selected-option payloads and LLM provider/model fields so later analytics, summaries, moderation, assessments, and new model providers can be added without redesigning conversation history.
