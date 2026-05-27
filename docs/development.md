# Development

## Prerequisites

- Node.js 20 or newer.
- npm; this repo uses `package-lock.json`.
- A Django backend at `http://127.0.0.1:8000` for real data-driven pages.
- Playwright's Chromium browser for E2E tests.

Search async completion depends on the backend stack being fully alive
(Django, Redis/Celery, and the AI service behind Django). The frontend itself
only talks to Django.

## First-Time Setup

```bash
npm install
npx playwright install chromium
```

Create `.env.local` from `.env.example` if it is missing:

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
NEXT_PUBLIC_SITE_URL=http://127.0.0.1:3000
NEXT_PUBLIC_ENABLE_SENTRY=false
NEXT_PUBLIC_SENTRY_DSN=
SENTRY_DSN=
NEXT_PUBLIC_LOG_LEVEL=info
```

## Commands

| What | Command |
| --- | --- |
| Run dev server | `npm run dev` |
| Production build | `npm run build` |
| Serve production build | `npm start` |
| Lint | `npm run lint` |
| Type-check | `npm run typecheck` |
| Unit/component tests | `npm test` |
| Unit/component tests with coverage | `npm run test:coverage` |
| Unit/component tests in watch mode | `npm run test:watch` |
| Playwright E2E | `npm run test:e2e` |
| Playwright UI mode | `npm run test:e2e:ui` |
| Open E2E HTML report | `npm run test:e2e:report` |

`npm run dev` binds to `127.0.0.1:3000`.

## Environment Variables

Public env is parsed through `src/lib/env.ts` at startup. Invalid values fail
fast.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Django API origin. Required. |
| `NEXT_PUBLIC_SITE_URL` | Public frontend origin for metadata and canonical URLs. Defaults to local dev. |
| `NEXT_PUBLIC_ENABLE_SENTRY` | Enables Sentry when set to `true`. Defaults to `false`. |
| `NEXT_PUBLIC_SENTRY_DSN` | Browser Sentry DSN. Optional. |
| `SENTRY_DSN` | Server/edge Sentry DSN. Optional. |
| `NEXT_PUBLIC_LOG_LEVEL` | `debug`, `info`, `warn`, `error`, or `silent`. Defaults to `info`. |

Every `NEXT_PUBLIC_*` value is bundled for the browser. Never put secrets in
public env.

Production Docker builds pass `NEXT_PUBLIC_*` values as build args because they
are baked into the browser bundle during `next build`. Runtime env files alone
do not change those public values after the image is built. See
[deployment.md](./deployment.md) for the production container workflow.

## Local Backend Expectations

For most frontend work, Django running on `:8000` is enough:

- Quran and references are read-only public API calls.
- Auth relies on Django cookies, CSRF, and JWT endpoints.
- Segmentation reads public featured workspace/version/segment endpoints.
- Search submit works as a guest, but async results require the backend worker
  path to finish the execution.

Playwright does not require Django by default. `playwright.config.ts` starts a
small local mock backend on `127.0.0.1:18000` and points the Next dev server at
it with `NEXT_PUBLIC_API_URL`.

## Pre-Commit Checks

Husky and lint-staged are configured through `package.json`.

- Staged TS/TSX files run ESLint and related Vitest tests.
- Staged JS files run ESLint.
- The repo also runs a full TypeScript check.

Run `npm install` after cloning so the `prepare` script installs hooks.

## Adding User-Facing Text

Add every user-facing string to both message files:

- `src/i18n/messages/en.json`
- `src/i18n/messages/fa.json`

The root layout sets `dir` from the active locale. Use logical layout utilities
so the same component works in LTR and RTL.
