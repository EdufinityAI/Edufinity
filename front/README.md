# Edufinity web

React and TypeScript frontend for Edufinity, built on the open-source Untitled UI foundation.

## Start locally

```bash
npm install
npm run dev
```

The Vite development server runs on `http://localhost:5173` and proxies `/api` to the backend at `http://localhost:3000`.

Copy `.env.example` to `.env.local`, then add the publishable key from your Clerk dashboard:

```env
VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
```

The key is safe to expose to the browser; never add a Clerk secret key to Vite environment variables. Clerk hosts the authentication APIs, so the sign-in and sign-up views do not require Edufinity backend endpoints. The app protects the learning workspace with Clerk's browser session and sends signed-out users to `/sign-in`.

## Architecture

- `src/api/` owns HTTP transport, errors, and runtime response validation.
- `src/services/` exposes backend use cases to the application.
- `src/auth/` owns Clerk views, branded authentication layout, and the existing backend token abstraction.
- `src/features/` contains feature state and orchestration.
- `src/components/` contains reusable Untitled UI-based primitives and app components.

Clerk manages frontend identity, session refresh, and expiration. The backend does not expose authentication endpoints yet; when protected backend APIs are introduced, they must verify Clerk session tokens server-side. Client-side route protection improves the experience but is not an authorization boundary.

## Quality checks

```bash
npm test
npm run lint
npm run build
```
