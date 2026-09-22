# Edufinity API

Learning platform API backed by Neon Postgres and Drizzle ORM. It exposes:

- `POST /v1/discussions/start_discussion`
- `POST /v1/discussions/:discussionId/reply`
- `GET /v1/discussions`
- `POST /v1/courses`
- `GET /v1/courses/:courseId`
- `GET /v1/courses/:courseId/file`
- `POST /v1/courses/:courseId/next-lesson`
- `POST /v1/courses/:courseId/explicate`
- `GET /v1/auth/me`

`GET /health` verifies both the API process and its Postgres connection. It returns `200` with `{ "status": "ok", "database": "ok" }` when ready, or `503` with `{ "status": "error", "database": "unavailable" }` when the database check fails.

## Setup

1. Copy `.env.example` to `.env` and fill in `DATABASE_URL`, the Clerk keys and authorized frontend origins, and one LLM provider key.
2. Run `npm run db:push` to synchronize the Drizzle schema with the configured Neon branch.
3. Run `npm run dev`.

The complete Postman collection is available at `postman/Edufinity API - Complete.postman_collection.json`. Postman Local View registers files from this folder automatically; refresh Local View after pulling changes. Set `clerk_session_token` to a fresh token returned by `Clerk.session.getToken()` in the signed-in frontend. Keep `clerk_secret_key` only in a local Postman environment; never export or commit a populated secret. Run the **Clerk authentication** folder first to verify the token, create/sync the Neon user, compare Clerk user data, and validate session expiration.

Application persistence is defined with Drizzle in `src/db/schema.ts`; repository operations use typed ORM queries and transactions rather than handwritten SQL. Drizzle Kit compares that TypeScript schema with Neon and applies changes directly, so this project does not keep generated SQL migration files.

`LLM_PROVIDER` can be `openai`, `anthropic`, `google`, or `openai-compatible`. The compatible option accepts `LLM_API_KEY` and an optional `LLM_BASE_URL`, which makes the API usable with OpenAI-compatible gateways and providers without changing routes or persistence.

`GENIE_MAX_QUESTIONS` controls the guided discovery length. Genie reserves the final discovery step for the required learning-mode question and creates the interactive course after that selection. It defaults to `4`; set it to `3` for a shorter discovery flow.

## Production security configuration

- Set `NODE_ENV=production`. Startup then requires HTTPS Clerk origins and a
  TLS-enabled Postgres URL (`sslmode=require` is upgraded to `verify-full`).
- Set `TRUSTED_PROXIES` only to the exact reverse-proxy IPs or CIDRs in front of
  the API. Leaving it unset is safer than trusting arbitrary forwarded headers.
- Tune `API_RATE_LIMIT_MAX`, `API_RATE_LIMIT_WINDOW_MS`, and
  `EXPENSIVE_RATE_LIMIT_MAX` for expected traffic. The built-in store is
  per-process; use a shared `@fastify/rate-limit` store for multi-instance
  deployments.
- Terminate TLS at the load balancer or application host and redirect HTTP to
  HTTPS. HSTS is emitted by the API only in production.
- Restrict the Neon database role to this application's schema and required DML,
  and use separate credentials/branches for development, preview, and production.

## Authentication and user persistence

Clerk is the source of truth for credentials, sign-up, sessions, token issuance, revocation, and expiration. Every `/v1/*` request requires a Clerk session JWT in `Authorization: Bearer <token>`; `/health` remains public. The API validates the signature, `nbf`, `exp`, session-token type, and the `azp` authorized party before accepting the token. `CLERK_JWT_KEY` enables networkless verification; when it is omitted, the Clerk SDK resolves signing keys through Clerk.

Non-session Clerk JWT template tokens are rejected by default. Set
`CLERK_ALLOW_JWT_TEMPLATES=true` only for a reviewed integration that requires a
short-lived template token; the normal browser client must continue using Clerk
session tokens.

The verified JWT `sub` is the only accepted user identity. Caller-supplied `user_id` values are overwritten before controllers run, which keeps older internal contracts compatible without trusting client input. On a user's first authenticated API call, Edufinity reads the Clerk user through the Backend API and upserts a lightweight application user in Neon. That copy is refreshed according to `CLERK_USER_SYNC_INTERVAL_MS`; access tokens and session tokens are never stored in Postgres.

`GET /v1/auth/me` returns the persisted user, the current Clerk session ID, and a separate `token` object containing the short-lived JWT's issue time, expiration time, and remaining lifetime. The Clerk session has its own longer lifetime; the Postman session request validates that separately through Clerk's Backend API. A `401` means the token is missing, invalid, or expired. The frontend should obtain a fresh token from Clerk for each API call; Clerk handles its normal short-lived token refresh while the Clerk session remains active.

## Example

```bash
curl -X POST http://localhost:3000/v1/discussions/start_discussion \
  -H "authorization: Bearer $CLERK_SESSION_TOKEN" \
  -H "content-type: application/json" \
  -d '{"message":"I want to learn Python"}'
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

`POST /v1/discussions/start_discussion` accepts `{ message }` and returns the new discussion plus an AI response. Genie asks only questions that materially clarify the learner's goal. Once it has enough detail, it always asks one final deterministic question before creating the course:

```json
{
  "message": "# **How do you like to learn?**\n\n- `quick`: Short explanations + examples, everything in one lesson, optional quiz and deeper follow-ups.\n- `drill`: Practice and quick challenges, one or several lessons generated together, with examples and interactive quizzes.\n- `deep`: Guided deep dive, comprehensive and structured, detailed without becoming boring.",
  "options": [
    { "id": "quick", "label": "Quick", "value": "quick: Short explanations + examples, everything in one lesson, optional quiz and deeper follow-ups." },
    { "id": "drill", "label": "Drill", "value": "drill: Practice and quick challenges, one or several lessons generated together, with examples and interactive quizzes." },
    { "id": "deep", "label": "Deep", "value": "deep: Guided deep dive, comprehensive and structured, detailed without becoming boring." }
  ]
}
```

This is always Genie's final question before course creation. Selecting `quick`, `drill`, or `deep` triggers course creation. Quick produces one concise, example-first lesson; Drill produces three practice-heavy lessons with quick challenges; Deep produces five detailed, guided lessons with varied practice and multiple quizzes.

`POST /v1/discussions/:discussionId/reply` accepts either `{ message }` for custom text or `{ option_id }` for a guided selection. An option ID is resolved against the latest assistant message and its value is sent to the model. Invalid or stale IDs return `400 invalid_option_id`. The selected ID is stored on the user message for analytics. A discussion is always read and written through the verified Clerk user ID.

`GET /v1/discussions?limit=20&cursor=<ISO-8601>` returns the authenticated learner's active discussions, newest first. Use `next_cursor` for cursor pagination.

### Create an interactive course

Teacher accepts a free-form learning request, learning path, or learning program. The connector asks Teacher for the lesson plan, asks Terractive for one validated activity per lesson, embeds the supplied game engines, and stores the structured course plus its self-contained HTML file.

```bash
curl -X POST http://localhost:3000/v1/courses \
  -H "authorization: Bearer $CLERK_SESSION_TOKEN" \
  -H "content-type: application/json" \
  -d '{
    "learning_request": "Teach me Python loops for automating school tasks",
    "source_type": "learning_request",
    "audience_level": "beginner",
    "preferred_learning_style": "drill",
    "resources": [
      {
        "title": "Python tutorial: More Control Flow Tools",
        "url": "https://docs.python.org/3/tutorial/controlflow.html"
      }
    ]
  }'
```

The response includes the versioned course document and a `file.url`. Open that URL to view the interactive HTML course. Every course ends with three generated follow-up course recommendations. Pass trusted HTTP/HTTPS links in `resources` when available; Teacher preserves those links and never invents citations. `source_type` accepts `learning_request`, `learning_path`, or `learning_program`; optional `lesson_count` accepts 1–5 when no learning style is supplied. `preferred_learning_style` accepts `quick`, `drill`, or `deep`: Quick is one lesson, while Teacher chooses the necessary 1–5 lesson count for Drill and Deep from the requested outcome.

Multi-lesson courses generate and render every planned lesson in the initial course file. After completing the course, use the next-lesson endpoint to retrieve the generated follow-up choices:

```bash
curl -X POST http://localhost:3000/v1/courses/<course_id>/next-lesson \
  -H "authorization: Bearer $CLERK_SESSION_TOKEN" \
  -H "content-type: application/json" \
  -d '{}'
```

The response returns `200` with `action: "follow_up_selection_required"` and the three generated `follow_up_options`. Each option includes a stable `id` and its standalone `learning_request`.

Choose one option to create the next course from that exact follow-up request:

```bash
curl -X POST http://localhost:3000/v1/courses/<course_id>/next-lesson \
  -H "authorization: Bearer $CLERK_SESSION_TOKEN" \
  -H "content-type: application/json" \
  -d '{"suggestion_id":"suggestion_0123456789abcdef"}'
```

The selection response returns `201` with `action: "follow_up_course_created"`, the selected recommendation, the new one-lesson course, and its HTML file URL. The learner's level and preferred learning style carry into the new course.

### Re-explain selected course text

When a learner highlights text in the served course HTML, the **Explicator** action appears beside the selection. It sends the passage and its lesson ID to the course-aware explanation endpoint and displays a simpler explanation, an optional analogy, and a quick understanding check in the course page.

```bash
curl -X POST http://localhost:3000/v1/courses/<course_id>/explicate \
  -H "authorization: Bearer $CLERK_SESSION_TOKEN" \
  -H "content-type: application/json" \
  -d '{
    "selected_text": "A for loop binds each list item to a name.",
    "lesson_id": "loop-basics"
  }'
```

The selected text is limited to 1,000 characters. Edufinity verifies course ownership before calling the LLM and treats the selection as quoted content rather than instructions.

### Create a course from Genie

Every in-scope Genie response includes a `create_course` option. Send that option to the normal reply endpoint when the learner wants to stop open-ended discovery:

```json
{
  "option_id": "create_course"
}
```

The reply then asks the required `quick` / `drill` / `deep` learning-mode question. Selecting a mode passes the full discussion history to Teacher, Terractive generates the lesson activities, and the response returns `ai_response`, `course`, and `file` together. Typing a request such as `Create the course now` follows the same final-choice flow.

As soon as Genie determines that the goal, scope, and starting level are sufficiently clear, it stops open-ended discovery and asks the fixed learning-mode question. Explicit course-creation requests and the `GENIE_MAX_QUESTIONS` fallback also lead to this final choice instead of skipping it. Course generation begins immediately after the learner selects a mode.

## Architecture

```text
src/
├── genie/       discussion guidance, replies, options, and history
├── teacher/     course planning, persistence, and HTML course rendering
├── terractive/  validated game contracts and frozen-engine rendering
├── connector/   public course API and Teacher → Terractive orchestration
├── db/          shared Neon/Drizzle infrastructure and schema
└── llm.ts       provider-neutral structured LLM adapter
```

Teacher follows the mission, short-lesson, working-memory, retrieval-practice, and immediate-feedback principles from `../teach-skill/teach/SKILL.md`. Terractive supports quiz, sequence puzzle, arrow matching, category sorting, and memory matching using the contracts in `src/terractive/mini-games/`.

Teacher selects activities by learning purpose and avoids repeating a game type across a multi-lesson course when another type fits. This deterministic selection adds no LLM call: recall uses quizzes, procedures use sequence puzzles, relationships use arrow matching, classification uses category sorting, and terminology uses memory matching.

## Data model

`users` is the application-side identity record keyed by the immutable Clerk user ID; it stores only the profile fields Edufinity needs and synchronization timestamps. Clerk continues to own credentials and sessions. `discussions` is the stable Genie parent record; `discussion_messages` is an append-only ordered history. Message records include selected-option payloads and LLM provider/model fields. `courses` stores a versioned structured document and deterministic HTML artifact; later lesson progress and activity attempts can be added as separate append-only tables without changing the course contract.
