import { beforeEach, describe, expect, it, vi } from "vitest"

import WorkspaceSurahsPage from "@/app/segmentation/[slug]/surahs/page"
import type { Workspace } from "@/services/segmentation/types"

import { renderWithProviders, screen } from "../../../../../../tests/test-utils"

const resolveWorkspaceServerMock = vi.fn()

const listPublicWorkspaceVersionsMock = vi.fn()
vi.mock("@/services/segmentation", () => ({
  listPublicWorkspaceVersions: (slug: string, params: unknown) =>
    listPublicWorkspaceVersionsMock(slug, params),
}))

const listWorkspaceVersionsServerMock = vi.fn()
vi.mock("@/services/segmentation/workspaces.server", () => ({
  resolveWorkspaceServer: (slug: string) => resolveWorkspaceServerMock(slug),
  listWorkspaceVersionsServer: (slug: string, params: unknown) =>
    listWorkspaceVersionsServerMock(slug, params),
}))

const listSurahsMock = vi.fn()
vi.mock("@/services/quran", () => ({
  listSurahs: (params: unknown) => listSurahsMock(params),
}))

vi.mock("@/components/site-header", () => ({
  SiteHeader: () => <div data-testid="site-header" />,
}))

vi.mock("@/components/site-footer", () => ({
  SiteFooter: () => <div data-testid="site-footer" />,
}))

vi.mock(
  "@/features/segmentation/components/workspace-not-found",
  () => ({
    WorkspaceNotFound: () => (
      <div role="heading" aria-level={1}>
        Workspace not found.
      </div>
    ),
  })
)

vi.mock(
  "@/features/segmentation/components/workspace-placeholder",
  () => ({
    WorkspacePlaceholder: ({
      title,
      body,
    }: {
      title: string
      body: string
    }) => (
      <div data-testid="workspace-placeholder">
        <h1>{title}</h1>
        <p>{body}</p>
      </div>
    ),
  })
)

vi.mock(
  "@/features/segmentation/components/workspace-surah-picker",
  () => ({
    WorkspaceSurahPicker: ({
      surahs,
      basePath,
      markedSurahNumbers,
    }: {
      surahs: Array<{ number: number; transliteration: string }>
      basePath: string
      markedSurahNumbers?: ReadonlySet<number>
    }) =>
      surahs.length === 0 ? (
        <div role="heading" aria-level={2}>
          No segmentations yet.
        </div>
      ) : (
        <ul>
          {surahs.map((s) => (
            <li
              key={s.number}
              data-has-version={
                markedSurahNumbers?.has(s.number) ? "true" : undefined
              }
            >
              <a href={`${basePath}/${s.number}`}>{s.transliteration}</a>
            </li>
          ))}
        </ul>
      ),
  })
)

const PUBLIC_WORKSPACE: Workspace = {
  id: 1,
  slug: "the-quran-club",
  title: "The Quran Club",
  description: "",
  visibility: "public",
  is_default: false,
  is_featured: true,
  created_at: "2026-03-01T00:00:00Z",
  updated_at: "2026-03-01T00:00:00Z",
}

const OWNED_WORKSPACE: Workspace = {
  ...PUBLIC_WORKSPACE,
  id: 42,
  slug: "my-study",
  title: "My Study",
  visibility: "private",
  is_default: true,
  is_featured: false,
}

beforeEach(() => {
  resolveWorkspaceServerMock.mockReset()
  listPublicWorkspaceVersionsMock.mockReset()
  listWorkspaceVersionsServerMock.mockReset()
  listSurahsMock.mockReset()
})

describe("WorkspaceSurahsPage — public", () => {
  it("lists only surahs that have an active version", async () => {
    resolveWorkspaceServerMock.mockResolvedValue({
      workspace: PUBLIC_WORKSPACE,
      access: "public",
    })
    listPublicWorkspaceVersionsMock.mockResolvedValue({
      count: 2,
      next: null,
      previous: null,
      results: [
        { id: 1, public_id: "v1", surah_number: 2, surah: 2, workspace: 1 },
        { id: 2, public_id: "v2", surah_number: 114, surah: 114, workspace: 1 },
      ],
    })
    listSurahsMock.mockResolvedValue({
      count: 4,
      next: null,
      previous: null,
      results: [
        {
          number: 1,
          arabic_name: "Fatiha",
          transliteration: "Al-Fātiḥah",
          ayah_count: 7,
        },
        {
          number: 2,
          arabic_name: "Baqarah",
          transliteration: "Al-Baqarah",
          ayah_count: 286,
        },
        {
          number: 9,
          arabic_name: "Tawbah",
          transliteration: "At-Tawbah",
          ayah_count: 129,
        },
        {
          number: 114,
          arabic_name: "Naas",
          transliteration: "An-Nās",
          ayah_count: 6,
        },
      ],
    })

    const element = await WorkspaceSurahsPage({
      params: Promise.resolve({ slug: "the-quran-club" }),
    })
    renderWithProviders(element)

    const links = screen.getAllByRole("link")
    const surahHrefs = links
      .map((l) => l.getAttribute("href"))
      .filter((h): h is string =>
        Boolean(h?.startsWith("/segmentation/the-quran-club/surahs/"))
      )
    expect(surahHrefs).toEqual([
      "/segmentation/the-quran-club/surahs/2",
      "/segmentation/the-quran-club/surahs/114",
    ])
  })

  it("renders the empty state when the workspace has no active versions", async () => {
    resolveWorkspaceServerMock.mockResolvedValue({
      workspace: PUBLIC_WORKSPACE,
      access: "public",
    })
    listPublicWorkspaceVersionsMock.mockResolvedValue({
      count: 0,
      next: null,
      previous: null,
      results: [],
    })
    listSurahsMock.mockResolvedValue({
      count: 0,
      next: null,
      previous: null,
      results: [],
    })

    const element = await WorkspaceSurahsPage({
      params: Promise.resolve({ slug: "the-quran-club" }),
    })
    renderWithProviders(element)

    expect(
      screen.getByRole("heading", { name: /no segmentations yet/i })
    ).toBeInTheDocument()
  })
})

describe("WorkspaceSurahsPage — owner", () => {
  it("lists all surahs with a marker on the ones that have a version", async () => {
    resolveWorkspaceServerMock.mockResolvedValue({
      workspace: OWNED_WORKSPACE,
      access: "owner",
    })
    listWorkspaceVersionsServerMock.mockResolvedValue([
      { id: 1, public_id: "v1", surah_number: 2, workspace: 42 },
      { id: 2, public_id: "v2", surah_number: 9, workspace: 42 },
    ])
    listSurahsMock.mockResolvedValue({
      count: 3,
      next: null,
      previous: null,
      results: [
        {
          number: 1,
          arabic_name: "Fatiha",
          transliteration: "Al-Fātiḥah",
          ayah_count: 7,
        },
        {
          number: 2,
          arabic_name: "Baqarah",
          transliteration: "Al-Baqarah",
          ayah_count: 286,
        },
        {
          number: 9,
          arabic_name: "Tawbah",
          transliteration: "At-Tawbah",
          ayah_count: 129,
        },
      ],
    })

    const element = await WorkspaceSurahsPage({
      params: Promise.resolve({ slug: "my-study" }),
    })
    renderWithProviders(element)

    expect(listPublicWorkspaceVersionsMock).not.toHaveBeenCalled()
    const links = screen.getAllByRole("link")
    const surahHrefs = links
      .map((l) => l.getAttribute("href"))
      .filter((h): h is string =>
        Boolean(h?.startsWith("/segmentation/my-study/surahs/"))
      )
    expect(surahHrefs).toEqual([
      "/segmentation/my-study/surahs/1",
      "/segmentation/my-study/surahs/2",
      "/segmentation/my-study/surahs/9",
    ])
    const marked = document.querySelectorAll("[data-has-version]")
    expect(marked).toHaveLength(2)
  })
})

describe("WorkspaceSurahsPage — unknown workspace", () => {
  it("renders the workspace-not-found page", async () => {
    resolveWorkspaceServerMock.mockResolvedValue(null)

    const element = await WorkspaceSurahsPage({
      params: Promise.resolve({ slug: "ghost" }),
    })
    renderWithProviders(element)

    expect(
      screen.getByRole("heading", { name: /workspace not found/i })
    ).toBeInTheDocument()
  })
})
