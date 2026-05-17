# Auth

Auth covers sign-in, sign-up, email activation, password reset, account
management, Google callback handling, and the global authenticated-user state.

## Routes

| Route | Purpose |
| --- | --- |
| `/auth/sign-in` | Email/password sign-in. Accepts `?next=` and `?reset=`. |
| `/auth/sign-up` | Account registration. |
| `/auth/check-your-email` | Post-registration/check-mail state. |
| `/auth/activate/[uid]/[token]` | Email activation. |
| `/auth/forgot-password` | Password reset request. |
| `/auth/password/reset/confirm/[uid]/[token]` | Password reset confirmation. |
| `/auth/account` | Profile, password, email, and delete-account cards. |
| `/auth/account/email/confirm/[uid]/[token]` | Email-change confirmation. |
| `/auth/callback` | Post-auth callback/redirect handling. |
| `/auth/error` | Auth error display. |

Auth routes share `src/app/auth/layout.tsx` and use feature code from
`src/features/auth/`.

## Main Files

| File | Role |
| --- | --- |
| `src/features/auth/auth-provider.tsx` | Global auth context. |
| `src/features/auth/use-current-user.ts` | Fetches `/api/auth/users/me/`. |
| `src/features/auth/use-login.ts` | Email/password login mutation. |
| `src/features/auth/use-logout.ts` | Logout mutation. |
| `src/features/auth/schemas.ts` | Zod form schemas. |
| `src/features/auth/translate-error.ts` | User-facing auth error messages. |
| `src/services/auth/*` | Typed Djoser/JWT/profile service calls. |
| `src/lib/auth/session.server.ts` | Server-side cookie-backed current-user read. |
| `src/lib/navigation/sanitize-return-to.ts` | Internal-only redirect sanitizer. |

## Backend Endpoints

Auth service paths live in `src/services/auth/paths.ts`:

- `/api/auth/csrf/`
- `/api/auth/users/`
- `/api/auth/users/activation/`
- `/api/auth/users/resend_activation/`
- `/api/auth/users/reset_password/`
- `/api/auth/users/reset_password_confirm/`
- `/api/auth/users/set_password/`
- `/api/auth/users/set_email/`
- `/api/auth/users/reset_email_confirm/`
- `/api/auth/users/me/`
- `/api/auth/jwt/create/`
- `/api/auth/jwt/refresh/`
- `/api/auth/jwt/logout/`
- `/api/auth/google/login/`

The app uses cookies/credentials and CSRF. Do not add direct `fetch()` auth
mutations in components; use services/hooks so CSRF and error normalization stay
consistent.

## Auth State

`AppProviders` mounts `AuthProvider`, which calls `useCurrentUser()` through
TanStack Query. Consumers call `useAuth()` and receive:

- `user`
- `status`: `loading`, `authenticated`, or `unauthenticated`
- `error`
- `refetch`

The provider logs status transitions through the shared logger.

## Redirects And Guards

`?next=` values must pass through `sanitizeReturnTo()` before use. External
origins and unsafe values fall back to an internal default.

`/auth/account` reads the server session for initial user data and then relies
on client auth state to redirect unauthenticated users to:

```text
/auth/sign-in?next=%2Fauth%2Faccount
```

Use `src/lib/auth/require-auth.server.ts` for future server-only guards where a
hard server redirect is required.

## Forms And Errors

Auth forms use React Hook Form + Zod. Backend field errors are projected onto
forms with `applyDjoserFieldErrors()` from `src/lib/api/errors.ts`.

Keep translations in both message files under the `auth` namespace.

## Google Login

`buildGoogleLoginFormTarget()` prepares a form target for Django's Google login
endpoint and includes the CSRF token. The frontend does not run the OAuth flow
itself; Django owns that integration.

## Tests

Unit/component tests live near auth code:

- `src/features/auth/__tests__/`
- `src/features/auth/components/__tests__/`
- `src/app/auth/**/__tests__/`

E2E auth coverage is in `tests/e2e/auth.spec.ts`. The Playwright mock backend
implements only the endpoints needed by those browser tests.

## Gotchas

- Do not replay unsafe mutations after a `401`; the API client only refreshes
  and retries idempotent methods.
- Auth links that preserve return paths must stay internal-only.
- Every auth string needs English and Farsi translations.
- Keep sensitive data out of logs. The logger redacts common sensitive keys, but
  forms should not pass raw payloads as log metadata.
