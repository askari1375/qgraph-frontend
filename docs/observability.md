# Observability

The frontend has a small observability surface:

- `src/lib/observability/logger.ts`
- optional `@sentry/nextjs` setup
- API-client logging for failed requests
- auth/search mutation logs at user-flow boundaries

## Logger

Use the shared logger instead of `console.*` in app code:

```ts
import { logger } from "@/lib/observability/logger"

logger.info("Auth status changed", { previous: "loading", current: "authenticated" })
logger.warn("Search submission failed", { status: 400, code: "invalid_query" })
logger.error("JWT refresh request failed", err)
```

`NEXT_PUBLIC_LOG_LEVEL` controls output:

- `debug`
- `info`
- `warn`
- `error`
- `silent`

The logger redacts object keys matching sensitive terms such as `password`,
`token`, `cookie`, `authorization`, `email`, `csrf`, and `secret`. It also
truncates deeply nested metadata. Still avoid logging raw request/response
payloads; log stable identifiers, statuses, and high-signal context instead.

## API Logging

`src/lib/api/client.ts` logs:

- `warn` for non-401 client/server API errors below 500
- `error` for 5xx responses
- `warn` when a 401-triggered JWT refresh fails

CSRF bootstrap and JWT refresh use `fetch()` directly and log their own failures
from `csrf.ts` and `refresh.ts`.

## Sentry

Sentry files are present but disabled unless env enables them:

- `instrumentation.ts`
- `sentry.client.config.ts`
- `sentry.server.config.ts`
- `sentry.edge.config.ts`
- `next.config.ts`

Local development should keep:

```env
NEXT_PUBLIC_ENABLE_SENTRY=false
```

Production activation requires:

1. Create a Sentry project for the frontend.
2. Set `NEXT_PUBLIC_ENABLE_SENTRY=true`.
3. Set `NEXT_PUBLIC_SENTRY_DSN` for browser events.
4. Set `SENTRY_DSN` for server/edge events when available.
5. Add release tagging in the deployment pipeline.

Current Sentry config sets `sendDefaultPii: false` and tracing/replay sample
rates to zero. Raise sampling intentionally when product needs it.

## What To Log

Good candidates:

- failed mutations
- auth state transitions
- unexpected API status codes
- recoverable integration failures

Poor candidates:

- Quran text payloads
- full search responses
- user emails, tokens, cookies, CSRF values
- noisy lifecycle logs that fire on every render

For browser-only debugging while developing a feature, prefer temporary local
DevTools inspection and remove the logs before merging unless they become a
real operational signal.
