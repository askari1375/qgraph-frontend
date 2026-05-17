# References

References is a public page that lists source and citation metadata supplied by
the Django backend.

## Route

| Route | Purpose |
| --- | --- |
| `/references` | Lists backend source references. |

The footer links to this page. The route generates translated metadata and a
canonical URL.

## Main Files

| File | Role |
| --- | --- |
| `src/app/references/page.tsx` | Server page that loads and renders sources. |
| `src/features/references/components/source-card.tsx` | Source/reference card UI. |
| `src/services/sources/sources.ts` | `listSources()` service function. |
| `src/services/sources/types.ts` | Source wire types. |
| `src/services/sources/paths.ts` | `/api/v1/sources/` path constant. |

## Backend Endpoint

```text
GET /api/v1/sources/
```

The service accepts either a paginated response or a raw array:

```ts
Paginated<SourceReference> | SourceReference[]
```

It returns a flat `SourceReference[]` to the page.

## Source Fields

`SourceReference` includes:

- title
- source type
- authors or organization
- year
- URL
- publisher
- identifier
- description
- usage note
- license name and URL
- accessed date
- display order

Source types are:

- `website`
- `dataset`
- `book`
- `paper`
- `article`
- `software`
- `api`
- `other`

## UI Behavior

The page shows:

- heading and explanatory copy
- count when sources are present
- one `SourceCard` per source
- empty state when the backend returns no sources

The source card is responsible for presenting optional metadata gracefully.

## Tests

Important tests:

- `src/services/sources/__tests__/sources.test.ts`
- `src/features/references/components/__tests__/source-card.test.tsx`
- `src/app/references/__tests__/page.test.tsx`

MSW source fixtures live in `tests/msw/handlers.ts`.

## Gotchas

- References are backend-owned. Do not hardcode production citation data in the
  frontend.
- Keep optional fields optional in the UI; many sources may not have publisher,
  identifier, license, or accessed date.
- If `/references` should be indexed as a durable public route, add it to
  `src/app/sitemap.ts`.
