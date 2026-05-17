# Search

Search is a client-heavy feature that submits a query to Django, supports sync
or async execution, renders typed response blocks, and exposes authenticated
feedback/bookmark actions.

## Route

| Route | Purpose |
| --- | --- |
| `/search` | Search experience. Optional `?q=` auto-submits on load. |

`src/app/search/page.tsx` reads `searchParams`, trims `q`, generates metadata,
and renders `SearchExperience`.

## Main Files

| File | Role |
| --- | --- |
| `src/features/search/components/search-experience.tsx` | Client orchestration for input, filters, submission, polling, and render states. |
| `src/features/search/components/search-bar.tsx` | Search input and collapsible filters. |
| `src/features/search/components/surah-filter.tsx` | Surah checklist populated from Quran data. |
| `src/features/search/hooks/use-search-submit.ts` | Search submit mutation. |
| `src/features/search/hooks/use-search-result.ts` | Execution polling and response retrieval. |
| `src/features/search/components/search-results.tsx` | Top-level response rendering. |
| `src/features/search/blocks/*` | Typed block renderers and registry. |
| `src/features/search/components/feedback-buttons.tsx` | Auth-gated feedback actions. |
| `src/features/search/components/bookmark-button.tsx` | Auth-gated response bookmark action. |
| `src/services/search/*` | Typed search API client. |

## Backend Endpoints Used

Search paths live in `src/services/search/paths.ts`:

- `POST /api/v1/search/`
- `GET <poll_url>` from the submission envelope
- `GET <response_url>` from the submission envelope
- `GET /api/v1/search/bookmarks/`
- `POST /api/v1/search/bookmarks/`
- `DELETE /api/v1/search/bookmarks/{id}/`
- `POST /api/v1/search/feedback/`

The backend may return `201` with an inline response for sync execution or
`202` with URLs for async execution.

## Submission Flow

1. User submits text, optionally with selected surahs.
2. `submitSearch()` posts:

   ```json
   {
     "query": "...",
     "filters": { "surahs": [1, 2] },
     "output_preferences": {}
   }
   ```

3. If the envelope includes `guest_token`, the service stores it in the
   in-memory token store.
4. If `response` is present, the mutation seeds the TanStack response cache.
5. Otherwise `useSearchResult()` polls `poll_url` every 1500ms until the status
   is terminal.
6. Terminal successful or partial executions trigger `GET response_url`.
7. `409` while fetching the response is retried up to 30 times.

Terminal statuses are:

- `succeeded`
- `partial`
- `failed`
- `canceled`

## Guest And Authenticated Reads

Guests can submit searches. Guest execution and response reads require the
backend-issued token, sent as:

```http
X-Search-Guest-Token: <token>
```

Feedback and bookmarks require authentication. Unauthenticated users see links
to `/auth/sign-in?next=<current-search-url>` with the return path sanitized.

Guest tokens are currently in-memory only. A page reload loses the token.

## Result Blocks

`BlockRenderer` dispatches by `block_type` using `BLOCK_REGISTRY`.

Supported block types:

- `text`
- `markdown`
- `surah_distribution`

Unknown block types render through `UnknownBlock`. In non-production builds,
the raw payload is available in a `<details>` element for debugging.

## Filters

The v1 UI sends only:

```ts
type SearchFilters = {
  surahs?: number[]
}
```

The surah filter is client-rendered and populated with Quran surah names. Empty
selection means no surah constraint.

## Local Backend Notes

Async search completion depends on the backend worker path. If Django accepts a
query but results never arrive, check the backend's Celery/Redis/AI-service
setup before debugging the frontend polling loop.

## Tests

Important tests:

- `src/services/search/__tests__/`
- `src/features/search/hooks/__tests__/`
- `src/features/search/components/__tests__/`
- `src/features/search/blocks/__tests__/`
- `src/app/search/__tests__/page.test.tsx`

MSW includes search handlers for unit/component tests. Playwright's mock
backend does not yet cover the search lifecycle, so add mock routes before
adding search E2E specs.

## Gotchas

- Keep block payload validation in renderer helper functions; malformed payloads
  should fall back safely.
- Do not persist guest tokens without an explicit product/security decision.
- The URL only stores `q`, not selected filters. Reloading keeps the query but
  not the in-memory surah filter selection.
- Auth-only actions must preserve an internal return URL and never trust raw
  external `next` values.
