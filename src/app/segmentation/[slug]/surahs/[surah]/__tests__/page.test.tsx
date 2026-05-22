import { beforeEach, describe, expect, it, vi } from "vitest"

import WorkspaceSurahPage from "@/app/segmentation/[slug]/surahs/[surah]/page"
import type {
  SegmentationVersion,
  Workspace,
} from "@/services/segmentation/types"

import { renderWithProviders, screen } from "../../../../../../../tests/test-utils"

const resolveWorkspaceServerMock = vi.fn()
const listWorkspaceVersionsServerMock = vi.fn()
const listWorkspaceTagsServerMock = vi.fn()
vi.mock("@/services/segmentation/workspaces.server", () => ({
  resolveWorkspaceServer: (slug: string) => resolveWorkspaceServerMock(slug),
  listWorkspaceVersionsServer: (slug: string, params: unknown) =>
    listWorkspaceVersionsServerMock(slug, params),
  listWorkspaceTagsServer: (slug: string) => listWorkspaceTagsServerMock(slug),
}))

const listPublicWorkspaceVersionsMock = vi.fn()
vi.mock("@/services/segmentation", () => ({
  listPublicWorkspaceVersions: (slug: string, params: unknown) =>
    listPublicWorkspaceVersionsMock(slug, params),
}))

const getSurahMock = vi.fn()
vi.mock("@/services/quran", () => ({
  getSurah: (number: number) => getSurahMock(number),
  getAllSurahAyahs: (number: number) => getAllSurahAyahsMock(number),
}))

const loadSegmentationMock = vi.fn()
const loadOwnedSegmentationMock = vi.fn()
const loadSourceSegmentationMock = vi.fn()
vi.mock("@/features/segmentation/lib/load-segmentation", () => ({
  loadSegmentation: (surah: number, versionId: string) =>
    loadSegmentationMock(surah, versionId),
  loadOwnedSegmentation: (surah: number, versionId: string) =>
    loadOwnedSegmentationMock(surah, versionId),
  loadSourceSegmentation: (surah: number, sourceId: string) =>
    loadSourceSegmentationMock(surah, sourceId),
}))

const getAllSurahAyahsMock = vi.fn()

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
vi.mock("@/features/quran/components/surah-header", () => ({
  SurahHeader: ({ surah }: { surah: { number: number } }) => (
    <div data-testid="surah-header" data-number={surah.number} />
  ),
}))
vi.mock("@/features/quran/components/bismillah", () => ({
  Bismillah: () => <div data-testid="bismillah" />,
}))
vi.mock(
  "@/features/segmentation/components/segmented-ayah-stream",
  () => ({
    SegmentedAyahStream: () => <div data-testid="segmented-ayah-stream" />,
  })
)
vi.mock(
  "@/features/segmentation/components/segmentation-toolbar",
  () => ({
    SegmentationToolbar: (props: {
      currentVersionPublicId: string
      showCustomizeCta?: boolean
      showActivate?: boolean
      showUseFeatured?: boolean
    }) => (
      <div
        data-testid="segmentation-toolbar"
        data-current={props.currentVersionPublicId}
        data-show-customize={String(props.showCustomizeCta ?? false)}
        data-show-activate={String(props.showActivate ?? false)}
        data-show-use-featured={String(props.showUseFeatured ?? false)}
      />
    ),
  })
)
vi.mock(
  "@/features/segmentation/components/overview-mode-shell",
  () => ({
    OverviewModeShell: () => <div data-testid="overview-mode-shell" />,
  })
)
vi.mock(
  "@/features/segmentation/components/authenticated-segmentation-shell",
  () => ({
    AuthenticatedSegmentationShell: (props: {
      workspaceSlug: string
      currentVersion: { public_id: string }
    }) => (
      <div
        data-testid="authenticated-shell"
        data-workspace={props.workspaceSlug}
        data-current={props.currentVersion.public_id}
      />
    ),
  })
)
vi.mock("@/features/segmentation/components/new-draft-editor", () => ({
  NewDraftEditor: (props: {
    workspaceSlug: string
    surahNumber: number
    sourcePublicId: string | null
    initialBlocks: unknown[]
  }) => (
    <div
      data-testid="new-draft-editor"
      data-workspace={props.workspaceSlug}
      data-surah={props.surahNumber}
      data-source={props.sourcePublicId ?? ""}
      data-blocks={props.initialBlocks.length}
    />
  ),
}))
vi.mock("@/features/segmentation/components/new-draft-launcher", () => ({
  NewDraftLauncher: (props: {
    workspaceSlug: string
    surahNumber: number
    triggerVariant?: string
  }) => (
    <button
      data-testid="new-draft-launcher"
      data-workspace={props.workspaceSlug}
      data-surah={props.surahNumber}
      data-variant={props.triggerVariant ?? "primary"}
    >
      new draft
    </button>
  ),
}))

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

const ACTIVE_VERSION: SegmentationVersion = {
  id: 1,
  public_id: "active-v1",
  workspace: 1,
  surah: 2,
  surah_number: 2,
  title: "Active",
  status: "active",
  origin: "ai",
  base_version: null,
  created_at: "2026-04-01T00:00:00Z",
  updated_at: "2026-04-01T00:00:00Z",
}

beforeEach(() => {
  resolveWorkspaceServerMock.mockReset()
  listPublicWorkspaceVersionsMock.mockReset()
  listWorkspaceVersionsServerMock.mockReset()
  listWorkspaceTagsServerMock.mockReset()
  listWorkspaceTagsServerMock.mockResolvedValue([])
  getSurahMock.mockReset()
  getAllSurahAyahsMock.mockReset()
  loadSegmentationMock.mockReset()
  loadOwnedSegmentationMock.mockReset()
  loadSourceSegmentationMock.mockReset()
})

describe("WorkspaceSurahPage — public read view", () => {
  it("renders the toolbar (no edit affordances) and the ayah stream", async () => {
    resolveWorkspaceServerMock.mockResolvedValue({
      workspace: PUBLIC_WORKSPACE,
      access: "public",
    })
    getSurahMock.mockResolvedValue({
      number: 2,
      arabic_name: "Baqarah",
      transliteration: "Al-Baqarah",
      ayah_count: 286,
    })
    listPublicWorkspaceVersionsMock.mockResolvedValue({
      count: 1,
      next: null,
      previous: null,
      results: [ACTIVE_VERSION],
    })
    loadSegmentationMock.mockResolvedValue({ blocks: [] })

    const element = await WorkspaceSurahPage({
      params: Promise.resolve({ slug: "the-quran-club", surah: "2" }),
      searchParams: Promise.resolve({}),
    })
    renderWithProviders(element)

    expect(screen.getByTestId("segmented-ayah-stream")).toBeInTheDocument()
    const toolbar = screen.getByTestId("segmentation-toolbar")
    expect(toolbar).toHaveAttribute("data-current", "active-v1")
    expect(toolbar).toHaveAttribute("data-show-customize", "false")
    expect(toolbar).toHaveAttribute("data-show-activate", "false")
    expect(toolbar).toHaveAttribute("data-show-use-featured", "false")

    const back = screen.getByRole("link", {
      name: /back to this workspace's surahs/i,
    })
    expect(back).toHaveAttribute(
      "href",
      "/segmentation/the-quran-club/surahs"
    )
  })

  it("renders OverviewModeShell when ?view=overview", async () => {
    resolveWorkspaceServerMock.mockResolvedValue({
      workspace: PUBLIC_WORKSPACE,
      access: "public",
    })
    getSurahMock.mockResolvedValue({
      number: 2,
      arabic_name: "Baqarah",
      transliteration: "Al-Baqarah",
      ayah_count: 286,
    })
    listPublicWorkspaceVersionsMock.mockResolvedValue({
      count: 1,
      next: null,
      previous: null,
      results: [ACTIVE_VERSION],
    })
    loadSegmentationMock.mockResolvedValue({ blocks: [] })

    const element = await WorkspaceSurahPage({
      params: Promise.resolve({ slug: "the-quran-club", surah: "2" }),
      searchParams: Promise.resolve({ view: "overview" }),
    })
    renderWithProviders(element)

    expect(screen.getByTestId("overview-mode-shell")).toBeInTheDocument()
    expect(screen.queryByTestId("segmented-ayah-stream")).not.toBeInTheDocument()
  })

  it("renders the empty state when there is no active version", async () => {
    resolveWorkspaceServerMock.mockResolvedValue({
      workspace: PUBLIC_WORKSPACE,
      access: "public",
    })
    getSurahMock.mockResolvedValue({
      number: 9,
      arabic_name: "Tawbah",
      transliteration: "At-Tawbah",
      ayah_count: 129,
    })
    listPublicWorkspaceVersionsMock.mockResolvedValue({
      count: 0,
      next: null,
      previous: null,
      results: [],
    })

    const element = await WorkspaceSurahPage({
      params: Promise.resolve({ slug: "the-quran-club", surah: "9" }),
      searchParams: Promise.resolve({}),
    })
    renderWithProviders(element)

    expect(
      screen.getByRole("heading", { name: /no active version here/i })
    ).toBeInTheDocument()
    expect(loadSegmentationMock).not.toHaveBeenCalled()
  })
})

describe("WorkspaceSurahPage — owner access", () => {
  const OWNED_WORKSPACE = {
    ...PUBLIC_WORKSPACE,
    slug: "my-study",
    title: "My Study",
    visibility: "private" as const,
    is_featured: false,
    is_default: true,
  }

  it("renders AuthenticatedSegmentationShell threaded with workspaceSlug", async () => {
    resolveWorkspaceServerMock.mockResolvedValue({
      workspace: OWNED_WORKSPACE,
      access: "owner",
    })
    getSurahMock.mockResolvedValue({
      number: 2,
      arabic_name: "Baqarah",
      transliteration: "Al-Baqarah",
      ayah_count: 286,
    })
    listWorkspaceVersionsServerMock.mockResolvedValue([
      { ...ACTIVE_VERSION, workspace: 42 },
    ])
    loadOwnedSegmentationMock.mockResolvedValue({ blocks: [] })

    const element = await WorkspaceSurahPage({
      params: Promise.resolve({ slug: "my-study", surah: "2" }),
      searchParams: Promise.resolve({}),
    })
    renderWithProviders(element)

    expect(listPublicWorkspaceVersionsMock).not.toHaveBeenCalled()
    const shell = screen.getByTestId("authenticated-shell")
    expect(shell).toHaveAttribute("data-workspace", "my-study")
    expect(shell).toHaveAttribute("data-current", "active-v1")
  })

  it("renders the New Draft empty state when the workspace has no versions", async () => {
    resolveWorkspaceServerMock.mockResolvedValue({
      workspace: OWNED_WORKSPACE,
      access: "owner",
    })
    getSurahMock.mockResolvedValue({
      number: 2,
      arabic_name: "Baqarah",
      transliteration: "Al-Baqarah",
      ayah_count: 286,
    })
    listWorkspaceVersionsServerMock.mockResolvedValue([])

    const element = await WorkspaceSurahPage({
      params: Promise.resolve({ slug: "my-study", surah: "2" }),
      searchParams: Promise.resolve({}),
    })
    renderWithProviders(element)

    expect(
      screen.getByRole("heading", { name: /nothing yet in my study/i })
    ).toBeInTheDocument()
    const launcher = screen.getByTestId("new-draft-launcher")
    expect(launcher).toHaveAttribute("data-workspace", "my-study")
    expect(launcher).toHaveAttribute("data-surah", "2")
    expect(loadOwnedSegmentationMock).not.toHaveBeenCalled()
  })

  it("renders NewDraftEditor on ?new=scratch with empty initial blocks", async () => {
    resolveWorkspaceServerMock.mockResolvedValue({
      workspace: OWNED_WORKSPACE,
      access: "owner",
    })
    getSurahMock.mockResolvedValue({
      number: 2,
      arabic_name: "Baqarah",
      transliteration: "Al-Baqarah",
      ayah_count: 286,
    })
    getAllSurahAyahsMock.mockResolvedValue([])

    const element = await WorkspaceSurahPage({
      params: Promise.resolve({ slug: "my-study", surah: "2" }),
      searchParams: Promise.resolve({ new: "scratch" }),
    })
    renderWithProviders(element)

    const editor = screen.getByTestId("new-draft-editor")
    expect(editor).toHaveAttribute("data-workspace", "my-study")
    expect(editor).toHaveAttribute("data-surah", "2")
    expect(editor).toHaveAttribute("data-source", "")
    expect(editor).toHaveAttribute("data-blocks", "0")
    expect(listWorkspaceVersionsServerMock).not.toHaveBeenCalled()
    expect(loadSourceSegmentationMock).not.toHaveBeenCalled()
  })

  it("renders NewDraftEditor on ?source=ID seeded from the source's blocks", async () => {
    resolveWorkspaceServerMock.mockResolvedValue({
      workspace: OWNED_WORKSPACE,
      access: "owner",
    })
    getSurahMock.mockResolvedValue({
      number: 2,
      arabic_name: "Baqarah",
      transliteration: "Al-Baqarah",
      ayah_count: 286,
    })
    getAllSurahAyahsMock.mockResolvedValue([])
    loadSourceSegmentationMock.mockResolvedValue({
      blocks: [{ kind: "segment", segment: {}, ayahs: [] }],
    })

    const element = await WorkspaceSurahPage({
      params: Promise.resolve({ slug: "my-study", surah: "2" }),
      searchParams: Promise.resolve({ source: "src-uuid" }),
    })
    renderWithProviders(element)

    const editor = screen.getByTestId("new-draft-editor")
    expect(editor).toHaveAttribute("data-source", "src-uuid")
    expect(editor).toHaveAttribute("data-blocks", "1")
    expect(loadSourceSegmentationMock).toHaveBeenCalledWith(2, "src-uuid")
  })
})
