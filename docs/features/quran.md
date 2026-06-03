# Quran

The Quran feature provides the public surah index and per-surah reader. It is
also a foundational data source for search filters and segmentation.

## Routes

| Route | Purpose |
| --- | --- |
| `/quran` | Surah index. |
| `/quran/[surah]` | Reader for one surah, where `[surah]` is `1..114`. |

Both routes generate translated metadata and canonical URLs.

## Main Files

| File | Role |
| --- | --- |
| `src/app/quran/page.tsx` | Index page shell and metadata. |
| `src/app/quran/[surah]/page.tsx` | Reader page, dynamic metadata, validation, not-found handling. |
| `src/features/quran/components/surah-index.tsx` | Server component that lists all surahs. |
| `src/features/quran/components/surah-row.tsx` | Index row/link. |
| `src/features/quran/components/surah-header.tsx` | Arabic heading and metadata. |
| `src/features/quran/components/ayah-stream.tsx` | Server component that loads all ayahs. |
| `src/features/quran/components/ayah-block.tsx` | Arabic ayah rendering and screen-reader label. |
| `src/features/quran/components/surah-pager.tsx` | Previous/next surah navigation. |
| `src/features/quran/lib/parse.ts` | Validates route param to `1..114`. |
| `src/features/quran/lib/format.ts` | Arabic digits and padded surah numbers. |
| `src/services/quran/*` | Typed Quran API client. |

## Backend Endpoints

Quran paths live in `src/services/quran/paths.ts`:

- `GET /api/v1/quran/surahs/`
- `GET /api/v1/quran/surahs/{number}/`
- `GET /api/v1/quran/surahs/{number}/ayahs/`
- `GET /api/v1/quran/translations/sources/`
- `GET /api/v1/quran/translations/sources/{id}/`

`listSurahs()`, `getSurah()`, `listSurahAyahs()`,
`getAllSurahAyahs()`, and translation-source functions are wrapped in React
`cache()` for server-render deduping.

## Reader Flow

1. Parse `[surah]` with `parseSurahNumber()`.
2. `notFound()` if the value is invalid.
3. Load surah metadata with `getSurah(number)`.
4. Render a small back-to-index link (`indexLinkLabel`) above the header so
   users can return to `/quran` without going through the brand mark.
5. Show Bismillah unless the surah is Al-Fatihah (`1`) or At-Tawbah (`9`).
6. Load all ayahs with `getAllSurahAyahs(number)`.
7. Render Arabic text with `dir="rtl"` and `lang="ar"`.
8. Render previous/next navigation with `SurahPager`.

`getAllSurahAyahs()` paginates until the backend returns `next: null`, using
`page_size` 300 by default and ordering by `number_in_surah`.

## Text Rendering Rules

- Arabic Quran text uses `var(--font-arabic)`.
- Ayah markers (`AyahMarker`) are drawn as a thin inline SVG circle with the
  Arabic-Indic verse number centred inside, so the marker renders the same
  on every device regardless of font OpenType-substitution support.
- Screen-reader labels are translated via `quran.reader`.
- Route headings use the Arabic surah name as the visible `h1`.
- Use logical CSS for layout so the same components work under Farsi RTL UI.

## Shared Use

Other features depend on Quran services:

- Search filters call `listSurahs()` client-side to build the surah checklist.
- Search chart tooltips resolve surah names through Quran data.
- Segmentation loads Quran ayahs and groups them with backend segment ranges.
- Segmentation overview translation mode calls `getAllSurahAyahs()` with a
  `translation_source_id`.

## Tests

Important tests:

- `src/services/quran/__tests__/surahs.test.ts`
- `src/app/quran/[surah]/__tests__` if route-specific coverage is added
- `src/features/quran/components/__tests__/`
- `src/features/quran/lib/__tests__/`
- Quran E2E coverage in `tests/e2e/landing.spec.ts`

MSW Quran fixtures live in `tests/msw/handlers.ts`.

## Gotchas

- Segment ranges in the segmentation backend use global ayah numbers, while the
  Quran reader displays `number_in_surah`.
- If adding translations to the Quran reader, reuse the existing translation
  source API and keep Arabic text semantics intact.
- `parseSurahNumber()` only accepts decimal digits and bounds `1..114`.
