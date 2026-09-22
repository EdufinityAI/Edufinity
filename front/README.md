# Edufinity web

Frontend foundation for Edufinity using React, TypeScript, Vite, and Untitled UI conventions.

## Start locally

```bash
npm install
npm run dev
```

The Vite development server runs on `http://localhost:5173` and proxies `/api` to the backend at `http://localhost:3000`.

Copy `.env.example` to `.env.local` when local URL overrides are needed:

```env
VITE_API_BASE_URL=/api
VITE_BACKEND_URL=http://localhost:3000
VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
```

Clerk provides the `/sign-in` and `/sign-up` views directly from the React frontend. It manages the browser session, refresh, and expiration without requiring Edufinity authentication endpoints. The API client calls Clerk's `getToken()` for each request and sends that current session JWT as a Bearer token; it does not copy tokens into web storage. Only the publishable key is used by browser code; never expose a Clerk secret key through a `VITE_*` variable. Protected backend endpoints verify Clerk session tokens server-side.

## Production security headers

`public/_headers` is copied into the production build for hosts that support the
Cloudflare Pages/Netlify headers format. It applies CSP, clickjacking protection,
content-type sniffing protection, a referrer policy, a permissions policy, and
HSTS. If your host does not consume `_headers`, configure the same values in its
response-header settings; a file in the bundle cannot set HTTP response headers
by itself.

The checked-in CSP covers Clerk's standard Frontend API and bot-protection
domains and assumes `VITE_API_BASE_URL=/api`. If Clerk uses a custom Frontend API
domain, or the API is hosted on a separate HTTPS origin, add only those exact
origins to `script-src`/`connect-src` before deployment. Keep the production app
and API on HTTPS.

## Architecture

- `src/app/` contains application and service composition.
- `src/api/` owns HTTP transport, errors, and runtime response validation.
- `src/services/` exposes typed backend use cases to future features.
- `src/config/` centralizes environment configuration.
- `src/auth/` contains Clerk views and the token-provider boundary used by the API client.
- `src/components/` contains the minimal Untitled UI-based application shell.
- `src/styles/` contains shared Untitled UI design tokens and global styles.

The initial screen intentionally renders only the Edufinity brand shell and `Hello from Edufinity`. Feature UI should be added in isolated feature and component directories when requirements are defined.

## Quality checks

```bash
npm test
npm run lint
npm run build
```
