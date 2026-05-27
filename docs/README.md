# QGraph Frontend Docs

Human-facing documentation for the QGraph Next.js frontend. The docs in this
folder describe the current repository state, while root-level `CLAUDE.md`
contains operational rules and conventions for coding agents.

## Start Here

- [development.md](./development.md) - local setup, commands, environment
  variables, and day-to-day workflows.
- [deployment.md](./deployment.md) - production Docker image, Compose,
  environment variables, and health checks.
- [architecture.md](./architecture.md) - how `src/` is organized, how data
  moves through routes, feature modules, services, and the shared API client.
- [api-client.md](./api-client.md) - HTTP, CSRF, JWT refresh, guest search
  tokens, and service-client conventions.
- [testing.md](./testing.md) - Vitest, React Testing Library, MSW, Playwright,
  coverage thresholds, and when to use each layer.
- [observability.md](./observability.md) - the shared logger, redaction,
  Sentry activation, and logging conventions.

## Feature Docs

Feature-specific docs live under [features/](./features/):

- [features/auth.md](./features/auth.md) - sign-in, sign-up, account management,
  email/password flows, Google callback support, and auth state.
- [features/quran.md](./features/quran.md) - Quran index, reader pages, surah
  and ayah data, Arabic rendering, Bismillah rules, and metadata.
- [features/search.md](./features/search.md) - search submission, async polling,
  guest-token reads, result blocks, filters, feedback, and bookmarks.
- [features/segmentation.md](./features/segmentation.md) - segmentation index,
  reader mode, overview mode, version selection, and segment grouping.
- [features/references.md](./features/references.md) - source/reference listing
  and citation metadata.

## External Context

- The Django OpenAPI spec is canonical for endpoint request/response shapes.
- This app uses Next.js 16. Before changing framework-level code, read the
  relevant local guide in `node_modules/next/dist/docs/`.

## When To Add A New Doc

Add a doc when it explains a workflow, feature surface, backend integration,
operational runbook, or architectural decision that is not obvious from a
single source file. Keep feature docs in `docs/features/`; keep cross-cutting
runtime/process docs at the top level.
