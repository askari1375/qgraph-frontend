# Testing

QGraph uses two test layers:

- Vitest + React Testing Library + MSW for unit, hook, component, service, and
  server-component tests.
- Playwright for browser-level flows where routing, cookies, focus, or real
  page behavior matter.

Default to Vitest. Add E2E only when the behavior cannot be meaningfully tested
below the browser layer.

## Commands

| What | Command |
| --- | --- |
| Run all unit/component tests | `npm test` |
| Run unit/component tests with coverage | `npm run test:coverage` |
| Watch unit/component tests | `npm run test:watch` |
| Run one Vitest file | `npx vitest run src/path/file.test.tsx` |
| Filter Vitest by test name | `npx vitest run -t "renders the reader"` |
| Run Playwright E2E | `npm run test:e2e` |
| Run Playwright UI mode | `npm run test:e2e:ui` |
| Run one E2E file | `npx playwright test tests/e2e/auth.spec.ts` |
| Debug E2E | `npx playwright test --debug` |
| Open E2E report | `npm run test:e2e:report` |

## Vitest Layout

```text
tests/
├── setup.ts
├── test-utils.tsx
└── msw/
    ├── handlers.ts
    └── server.ts

src/**/__tests__/*.test.{ts,tsx}
```

`tests/setup.ts` installs jest-dom, starts MSW, resets handlers after each
test, and mocks `next/navigation` and `next-intl/server`.

`tests/test-utils.tsx` exports `renderWithProviders()`, which wraps UI with
`NextIntlClientProvider` and a fresh TanStack Query client.

## MSW

Default MSW handlers cover auth, Quran, translation sources, search,
segmentation, and references. Use `server.use(...)` inside a test to override a
single response.

```ts
import { http, HttpResponse } from "msw"
import { API_URL } from "@/lib/env"
import { server } from "../../../../tests/msw/server"

server.use(
  http.get(`${API_URL}/api/v1/quran/surahs/`, () =>
    HttpResponse.json({ count: 0, next: null, previous: null, results: [] })
  )
)
```

Unhandled HTTP requests fail tests (`onUnhandledRequest: "error"`), which keeps
service contracts explicit.

## Server Components

Async server components can be rendered by awaiting the component first, then
passing the element to RTL:

```ts
const element = await QuranIndexPage()
renderWithProviders(element)
```

Keep async boundaries near the top of the test. For child components, prefer
passing resolved data as props.

## Coverage

`vitest.config.ts` enforces:

- statements >= 85%
- lines >= 85%
- functions >= 85%
- branches >= 75%

Coverage excludes generated/structural surfaces such as `src/components/ui/**`,
`types.ts`, `index.ts`, route `loading.tsx`, route `error.tsx`, and tests.

## Playwright

Playwright specs live in `tests/e2e/` and end in `.spec.ts`.

Current E2E coverage includes:

- landing page navigation into `/quran`
- Quran index to reader navigation
- sign-in failure and inactive-account auth states
- internal-only redirect sanitization
- account redirect behavior for unauthenticated users
- theme and locale persistence

`playwright.config.ts` starts two web servers:

- `node tests/e2e/mock-backend.mjs` on `127.0.0.1:18000`
- `npm run dev` on `127.0.0.1:3000`

The mock backend currently covers the E2E flows above, mostly auth and Quran.
Broaden it before adding search, segmentation, or references E2E tests.

## Artifacts

The default Playwright config keeps artifacts light:

- trace on first retry
- screenshot only on failure
- video retained on failure

For a local debugging run with traces:

```bash
npx playwright test --trace=on
npm run test:e2e:report
```

## Test Placement

- Pure helpers: sibling `__tests__/helper.test.ts`.
- Components: sibling `__tests__/component.test.tsx`.
- Hooks: sibling `__tests__/hook.test.tsx`.
- Services: `src/services/<app>/__tests__/*.test.ts`.
- Route pages: `src/app/**/__tests__/page.test.tsx`.

Test behavior and contracts. Avoid broad snapshots and implementation-detail
assertions.
