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
```

## Architecture

- `src/app/` contains application and service composition.
- `src/api/` owns HTTP transport, errors, and runtime response validation.
- `src/services/` exposes typed backend use cases to future features.
- `src/config/` centralizes environment configuration.
- `src/auth/` contains the token-provider boundary used by the API client.
- `src/components/` contains the minimal Untitled UI-based application shell.
- `src/styles/` contains shared Untitled UI design tokens and global styles.

The initial screen intentionally renders only the Edufinity brand shell and `Hello from Edufinity`. Feature UI should be added in isolated feature and component directories when requirements are defined.

## Quality checks

```bash
npm test
npm run lint
npm run build
```
