# QGraph Frontend

The Next.js 16 (App Router) frontend for QGraph — a toolkit for studying the Qur'ān (read, segment, search) that talks to a Django backend and, later, a separate AI service.

## Quick start

```bash
npm install
npx playwright install chromium   # one-time, for E2E tests
npm run dev                       # http://127.0.0.1:3000
```

The dev server expects a Django backend at `http://127.0.0.1:8000` for anything data-driven.

## Production Docker

Build and run the production container with Compose:

```bash
cp .env.production.example .env.production
docker compose --env-file .env.production -f docker-compose.prod.yml up --build -d
```

`NEXT_PUBLIC_*` values are baked into the browser bundle during `next build`, so
changing production API or site URLs requires rebuilding the image. See
**[docs/deployment.md](./docs/deployment.md)** for the full deployment guide.

The production Compose service uses `restart: unless-stopped`, so Docker
restarts it after a VPS/EC2 reboot or transient container crash. If you stop it
manually, it stays stopped until you start it again.

## Documentation

- **[docs/README.md](./docs/README.md)** — the docs index.
- **[docs/development.md](./docs/development.md)** — running locally, command cheat-sheet, env vars.
- **[docs/deployment.md](./docs/deployment.md)** — production Docker image, Compose, env vars, and health checks.
- **[docs/testing.md](./docs/testing.md)** — unit (Vitest) + E2E (Playwright): how to run, how to write.
- **[docs/architecture.md](./docs/architecture.md)** — tour of `src/` (routes, features, services, lib, i18n).
- **[docs/api-client.md](./docs/api-client.md)** — shared API client, CSRF, JWT refresh, guest search tokens.
- **[docs/features/](./docs/features/)** — auth, Quran, search, segmentation, and references feature docs.
- **[CLAUDE.md](./CLAUDE.md)** — operational rules and conventions (authoritative).

## Most-used commands

| What | Command |
| --- | --- |
| Dev server | `npm run dev` |
| Lint | `npm run lint` |
| Type-check | `npx tsc --noEmit` |
| Unit tests | `npm test` |
| E2E tests | `npm run test:e2e` |

Full list in [docs/development.md](./docs/development.md).
