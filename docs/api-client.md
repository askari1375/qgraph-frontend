# API Client

All frontend HTTP to Django should flow through typed service modules and the
shared API utilities in `src/lib/api/`.

## Files

| File | Role |
| --- | --- |
| `src/lib/api/client.ts` | Axios instance, request/response interceptors, error normalization, guest-token header helper. |
| `src/lib/api/csrf.ts` | CSRF cookie lookup and bootstrap request. |
| `src/lib/api/refresh.ts` | JWT refresh request and in-flight refresh deduping. |
| `src/lib/api/errors.ts` | Maps DRF/Djoser field errors onto React Hook Form. |
| `src/lib/api/token-store.ts` | In-memory guest-token store for search reads. |

## Base Client

`apiClient` is an Axios instance configured with:

- `baseURL` from `NEXT_PUBLIC_API_URL`
- `withCredentials: true`
- JSON content/accept headers
- 15 second timeout

Unsafe methods (`POST`, `PUT`, `PATCH`, `DELETE`) call `ensureCsrf()` and attach
`X-CSRFToken` when a token is available.

## Error Shape

Axios errors are normalized before they leave the API layer:

```ts
type NormalizedApiError = {
  message: string
  status: number | null
  code: string | null
  details: unknown
}
```

Hooks and forms should consume this shape rather than Axios internals.

## JWT Refresh

For idempotent requests (`GET`, `HEAD`, `OPTIONS`), a `401` response triggers a
single refresh attempt through `/api/auth/jwt/refresh/`. If refresh succeeds,
the original request is retried once.

The client does not retry unsafe mutations after a `401`, because replaying
mutations can duplicate side effects.

The following auth/bootstrap endpoints are excluded from retry:

- `/api/auth/jwt/create/`
- `/api/auth/jwt/refresh/`
- `/api/auth/jwt/logout/`
- `/api/auth/csrf/`
- `/api/auth/google/`

## CSRF

`ensureCsrf()` first looks for the `csrftoken` cookie. If it is missing, it
fetches `/api/auth/csrf/` with credentials and accepts either a `csrfToken` JSON
field or the cookie set by Django.

Use the shared `apiClient` for mutations so CSRF stays automatic.

## Search Guest Tokens

Guest search submissions may return a `guest_token`. The search service stores
it in `tokenStore` under the `search` key and sends it on execution/response
reads as:

```http
X-Search-Guest-Token: <token>
```

This is intentionally in-memory. Refreshing the browser loses the guest token
unless a future product decision persists it.

## Service Pattern

Each backend domain gets:

- `paths.ts` for route constants and path builders
- `types.ts` for wire types
- one or more function files for service calls
- `index.ts` for exports

Example:

```ts
export async function createSearchFeedback(input: SearchFeedbackCreateInput) {
  const res = await apiClient.post<SearchFeedback>(SEARCH_PATHS.feedback, input)
  return res.data
}
```

Keep services thin: build request payloads, call `apiClient`, return typed data.
UI logic belongs in feature components/hooks.
