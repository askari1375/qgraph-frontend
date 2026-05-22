# Segmentation

Segmentation lets users browse Quran ayahs grouped by backend segmentation
versions. It has a standard reader mode and a whole-surah overview mode.

## Routes

| Route | Purpose |
| --- | --- |
| `/segmentation` | Surah index that links to segmentation readers. |
| `/segmentation/[surah]` | Segmented reader for one surah. |
| `/segmentation/[surah]?v=<public_id>` | Selects a segmentation version. |
| `/segmentation/[surah]?view=overview` | Opens overview mode. |

Invalid surah route params call `notFound()`. Missing segmentation data renders
an empty state with a link back to the index.

## Main Files

| File | Role |
| --- | --- |
| `src/app/segmentation/page.tsx` | Segmentation index page. |
| `src/app/segmentation/[surah]/page.tsx` | Server entry for reader/overview modes. |
| `src/features/segmentation/lib/load-segmentation.ts` | Loads ayahs and segments in parallel. |
| `src/features/segmentation/lib/group-segments.ts` | Groups ayahs into segment and gap blocks. |
| `src/features/segmentation/lib/view-param.ts` | Parses `view=reader|overview`. |
| `src/features/segmentation/components/segmented-ayah-stream.tsx` | Reader-mode stream. |
| `src/features/segmentation/components/segment-card.tsx` | Collapsible segment card with tags, theme, and ayahs. |
| `src/features/segmentation/components/segmentation-editor.tsx` | Editor: DnD context, palette layout, and per-segment cards. |
| `src/features/segmentation/components/tag-palette.tsx` | Draggable workspace-tag palette (side rail + bottom sheet). |
| `src/features/segmentation/components/editor-segment-tags.tsx` | Per-segment droppable zone, sortable chips, and add-tag popover. |
| `src/features/segmentation/components/tag-chip.tsx` | Shared tinted tag pill primitive. |
| `src/features/segmentation/components/color-picker.tsx` | Reusable preset + custom hex color picker. |
| `src/features/segmentation/components/tag-create-form.tsx` | Shared create-tag form body (editor inline create). |
| `src/features/segmentation/hooks/use-workspace-tags.ts` | Shared workspace-tags query + create mutation. |
| `src/features/segmentation/lib/pick-segment-color.ts` | Centralized "which tag drives the color" rule. |
| `src/features/segmentation/components/theme-spine.tsx` | Scroll navigation spine for reader mode. |
| `src/features/segmentation/components/segmentation-toolbar.tsx` | Mode toggle, edit CTA, and overview controls. |
| `src/features/segmentation/components/segmentation-versions-sidebar.tsx` | Version list and per-row actions (the single version surface for owners). |
| `src/features/segmentation/components/overview-mode-shell.tsx` | Overview content-mode and translation-source orchestration. |
| `src/features/segmentation/components/overview-viewport.tsx` | Pan/zoom viewport and fit logic. |
| `src/features/segmentation/components/overview-board-client.tsx` | Fixed-area overview columns and cards. |
| `src/features/segmentation/components/overview-card.tsx` | Overview card content rendering. |
| `src/features/segmentation/lib/overview-content.ts` | Builds text/summary/title/translation card content. |
| `src/features/segmentation/lib/overview-fit.ts` | Geometry fit scale and area-refinement helpers. |
| `src/features/segmentation/lib/overview-solver.ts` | Dynamic-programming layout solver. |
| `src/features/segmentation/lib/overview-typography-fit.ts` | Global typography scale search. |
| `src/services/segmentation/*` | Typed segmentation API client. |

## Backend Endpoints Used

Segmentation paths live in `src/services/segmentation/paths.ts`:

- `GET /api/v1/segmentation/public/workspaces/featured/`
- `GET /api/v1/segmentation/public/workspaces/{slug}/segmentation-versions/`
- `GET /api/v1/segmentation/public/segmentation-versions/{publicId}/segments/`
- `GET /api/v1/segmentation/public/segmentation-versions/{publicId}/tags/`

The page first loads the featured workspace, then active versions for the
current surah ordered by recency. If `?v=` matches a version `public_id`, that
version is used; otherwise the newest active version is used.

## Data Pipeline

1. Parse the surah number.
2. Load surah metadata and available versions in parallel.
3. Pick the current version.
4. `loadSegmentation()` loads:
   - all Quran ayahs for the surah
   - all backend segments for the selected version
5. `groupSegments()` produces ordered blocks:
   - `{ kind: "segment", segment, ayahs }`
   - `{ kind: "gap", ayahs }`
6. Render reader mode or overview mode from the same blocks.

Important: backend segment `start_ayah` and `end_ayah` are global ayah numbers,
matching `Ayah.number_global`, not surah-local `number_in_surah`.

## Reader Mode

Reader mode is the default. It renders:

- a small back-to-index link (`indexLinkLabel`) above the header
- `SurahHeader`
- Bismillah except for surahs `1` and `9`
- `SegmentationToolbar`
- `SegmentedAyahStream`
- `SurahPager`

Segment cards can show:

- one or more colored tag chips
- collapsible title/summary content
- ayahs with Arabic markers

Uncovered ranges render as neutral gap blocks.

`ThemeSpine` appears on desktop next to the segmented stream and lets users
jump to segments/gaps. It tracks the active block with `IntersectionObserver`.
The spine is positioned with `position: sticky` inside a relative wrapper
around the section, so its top aligns with the first block when the page is
scrolled to the top, its bottom aligns with the last block when scrolled to
the bottom, and it stays viewport-centered while scrolling through the
middle.

## Overview Mode

Overview mode is selected with `?view=overview`. It renders the whole surah in a
bounded, pan/zoomable board using `react-zoom-pan-pinch`.

Content modes:

- Arabic text
- segment summaries
- segment titles
- translations from selected Quran translation source

The content-mode toggle is client-local overview state. Switching between text,
summary, title, and translation must preserve the board geometry and current
pan/zoom position. The solver always uses Arabic `text_ar` character counts for
layout; summaries, titles, and translations only replace card contents.

Translation cards suffix each ayah with its surah-local number in
parentheses, using Arabic-Indic digits for RTL translation languages and
Latin digits otherwise.

Overview layout is planned by `planOverviewLayout()`:

- treats viewport aspect buckets as a maximum column count, then evaluates
  candidate column counts to avoid narrow columns
- allows two-column candidates in very portrait viewports only when Arabic
  text length exceeds the mobile threshold
- computes an effective area weight per segment via `computeSegmentAreaWeight()`
  (currently linear in Arabic character count plus a fixed card chrome offset;
  the helper is the single place to swap in a piecewise or saturating model)
- uses dynamic programming to split consecutive blocks for each candidate
  column count
- assigns column width and card height fractions from effective weights
- calculates board width/height hints for fit-to-screen scaling

`OverviewBoardClient` renders exact fixed boxes from solver output. Columns get
explicit widths, cards get explicit heights, and fixed gap budgets are subtracted
before applying fractions. The cards are not natural-height layout items.

`OverviewViewport` measures its container with `ResizeObserver`, computes a fit
scale, centers the board, and exposes zoom in/out/reset buttons. It also:

- grows the logical board area when Arabic text overflows the initial heuristic
- finds one global typography scale for the active content mode/source
- caches typography fit by content mode/source and board geometry
- keeps the transform canvas LTR while the board itself remains RTL

The viewport deliberately allows panning beyond the board bounds
(`limitToBounds={false}`) so users can move any part of the poster toward the
center after zooming.

## Versions And Drafts

For a workspace owner, the right-hand `SegmentationVersionsSidebar` (a sheet on
mobile) is the single place to switch versions and act on them — there is no
separate version dropdown in the toolbar. Picking a row navigates with `?v=`.

A version's `status` is `draft`, `active`, or `archived`. There is at most one
active version per `(workspace, surah)`. Per-row menu actions:

- `Make active` (draft rows) — activates the version; the backend demotes the
  previously active version back to `draft` (it is **not** archived).
- `Stop using` (active row) — sets the version back to `draft`. With no active
  version left, the reader falls back to the featured reading by default.
- `Archive` (draft rows) / `Restore` (archived rows), `Rename`, `Delete`.

Archiving is always a deliberate manual step, never automatic. Only the active
row shows a status badge (`Active`); drafts and archived rows are distinguished
by their list/section placement rather than a marker.

Drafts are immutable snapshots: every save creates a **new** draft version
rather than mutating an existing one. Both edit flows — editing an existing
version (`segmentation-editor-shell.tsx`) and the new-draft editor
(`new-draft-editor.tsx`) — expose an inline draft-name field in the top bar,
prefilled via `autoDraftTitle` and used directly on save.

## Styling And Color

Segment color comes from the first colored tag. The rule lives in one place,
`src/features/segmentation/lib/pick-segment-color.ts`:

- `pickPrimaryTag(tags)` — the first tag carrying a color (order is meaningful).
- `pickTagsColor(tags)` — that tag's hex, or `null`.
- `pickSegmentColor(segment)` — convenience wrapper over `segment.tags`.

Reader cards, overview cards, the spine, and the editor all derive color through
these helpers, so changing the "which tag wins" rule changes it everywhere.
`hexToSegmentColors()` (`src/lib/color.ts`) converts a backend hex color into the
light/dark `--seg-*` CSS variables consumed by `globals.css`. The shared
`TagChip` (`components/tag-chip.tsx`) is the single tinted-pill primitive.

If a segment has no valid tag color, it falls back to neutral styling.

## Editor: Tag Assignment

In owner workspaces the segment editor (`segmentation-editor.tsx`) lets users
assign workspace tags to segments while creating or editing. Assignment is local
editor state until save — there is no per-segment assign endpoint; the chosen tag
`public_id`s ship in the `save-snapshot` payload (`SnapshotSegment.tags`).

- **Palette:** `tag-palette.tsx` lists the workspace's tags as a sticky side rail
  on large screens and a bottom `Sheet` on small ones, with an inline create
  entry (`create-tag-popover.tsx` → shared `tag-create-form.tsx`).
- **Assign:** drag a palette chip onto a segment (`@dnd-kit/core`), or use a
  segment's "Add tag" popover (`editor-segment-tags.tsx`) — the keyboard- and
  mobile-friendly path that also offers inline create with auto-assign.
- **Reorder / remove:** a segment's chips are sortable (`@dnd-kit/sortable`);
  the first chip drives the segment color. Each chip has a remove control.
- **Tag carry-over:** customizing the current version preserves its existing
  tags (filtered to tags still in the workspace via `blocksToEditorSegments`'s
  `sourceTags`). New drafts start untagged, matching the new-draft copy.
- Workspace tags load through `useWorkspaceTags` (shared query key with the tags
  page, so inline-created tags appear in both); editor routes server-prefetch
  them as `initialTags`. Editing a tagged version now preserves its tags on save
  (previously the editor sent an empty `tags` array).

## Tests

Important tests:

- `src/services/segmentation/__tests__/`
- `src/features/segmentation/lib/__tests__/`
- `src/features/segmentation/components/__tests__/`
- `src/app/segmentation/__tests__/page.test.tsx`

MSW includes segmentation handlers for unit/component tests. Playwright's mock
backend does not yet cover segmentation E2E.

## Gotchas

- Preserve segment order; do not sort by tag/theme for reader or overview mode.
- Defensive grouping intentionally skips overlapping segments after the current
  cursor.
- Overview text fit depends on rendered measurements and font readiness.
- Overview has passive `data-*` inspection attributes; noisy lifecycle logs
  should not be committed.
- Public reader/overview routes are read-only; editing/tag assignment exists only
  in owner workspace routes (`/segmentation/[slug]/surahs/[surah]`) and saves via
  `save-snapshot` (immutable new version), never a per-segment mutation endpoint.
- Tag assignment order is meaningful (first tag = color); never silently reorder.
- Keep all controls translated and usable in Farsi RTL, including drag handles,
  remove buttons, and the mobile palette sheet.
