# Edufinity

Edufinity is split into two independently organized applications:

- [`front/`](front/) contains the React frontend.
- [`back/`](back/) contains the Node.js API, database integration, tests, and API tooling.

## Backend

```bash
cd back
npm install
npm run dev
```

See [`back/README.md`](back/README.md) for configuration, API routes, and usage.

## Frontend

The React, TypeScript, and Untitled UI frontend lives in `front/`:

```bash
cd front
npm install
npm run dev
```

During development, Vite proxies frontend `/api` requests to the backend on port `3000`. See [`front/README.md`](front/README.md) for architecture and environment configuration.
