# Edufinity web

React and TypeScript frontend for Edufinity, built on the open-source Untitled UI foundation.

## Start locally

```bash
npm install
npm run dev
```

The Vite development server runs on `http://localhost:5173` and proxies `/api` to the backend at `http://localhost:3000`.

Copy `.env.example` to `.env.local` to override either URL.

## Architecture

- `src/api/` owns HTTP transport, errors, and runtime response validation.
- `src/services/` exposes backend use cases to the application.
- `src/auth/` owns access-token storage and expiration behavior.
- `src/features/` contains feature state and orchestration.
- `src/components/` contains reusable Untitled UI-based primitives and app components.

The backend does not expose authentication endpoints yet. The API client is prepared to attach a Bearer token from the expiry-aware session store. For production authentication, prefer short-lived tokens or secure HTTP-only cookies and connect the chosen identity provider through the existing token-provider interface.

## Quality checks

```bash
npm test
npm run lint
npm run build
```
