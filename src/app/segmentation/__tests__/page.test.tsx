import { beforeEach, describe, expect, it, vi } from "vitest"

import SegmentationIndexPage, {
  generateMetadata,
} from "@/app/segmentation/page"
import type { Workspace } from "@/services/segmentation/types"

import { renderWithProviders, screen } from "../../../../tests/test-utils"

const getServerSessionMock = vi.fn()
vi.mock("@/lib/auth/session.server", () => ({
  getServerSession: () => getServerSessionMock(),
}))

const getMyWorkspaceServerMock = vi.fn()
const listMyWorkspacesServerMock = vi.fn()
vi.mock("@/services/segmentation/workspaces.server", () => ({
  getMyWorkspaceServer: () => getMyWorkspaceServerMock(),
  listMyWorkspacesServer: () => listMyWorkspacesServerMock(),
}))

const getFeaturedWorkspaceMock = vi.fn()
const listPublicWorkspacesMock = vi.fn()
vi.mock("@/services/segmentation", () => ({
  getFeaturedWorkspace: () => getFeaturedWorkspaceMock(),
  listPublicWorkspaces: (params: unknown) => listPublicWorkspacesMock(params),
}))

vi.mock("@/components/site-header", () => ({
  SiteHeader: () => <div data-testid="site-header" />,
}))

vi.mock("@/components/site-footer", () => ({
  SiteFooter: () => <div data-testid="site-footer" />,
}))

const FEATURED: Workspace = {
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

const DEFAULT_PERSONAL: Workspace = {
  id: 42,
  slug: "my-study",
  title: "My Study",
  description: "",
  visibility: "private",
  is_default: true,
  is_featured: false,
  created_at: "2026-05-01T00:00:00Z",
  updated_at: "2026-05-01T00:00:00Z",
}

beforeEach(() => {
  getServerSessionMock.mockReset()
  getMyWorkspaceServerMock.mockReset()
  listMyWorkspacesServerMock.mockReset()
  getFeaturedWorkspaceMock.mockReset()
  listPublicWorkspacesMock.mockReset()
})

describe("Segmentation index page — metadata", () => {
  it("generates localized metadata", async () => {
    const metadata = await generateMetadata()
    expect(metadata.title).toBe("Segmentation")
    expect(metadata.alternates?.canonical).toBe("/segmentation")
  })
})

describe("Segmentation index page — anonymous", () => {
  it("shows featured workspace selected with public-workspace cards", async () => {
    getServerSessionMock.mockResolvedValue(null)
    getFeaturedWorkspaceMock.mockResolvedValue(FEATURED)
    listPublicWorkspacesMock.mockResolvedValue({
      count: 1,
      next: null,
      previous: null,
      results: [FEATURED],
    })

    const element = await SegmentationIndexPage({ searchParams: Promise.resolve({}) })
    renderWithProviders(element)

    expect(
      screen.getByRole("heading", { name: /choose a workspace/i })
    ).toBeInTheDocument()

    const surahsLink = screen.getByRole("link", { name: /open surahs/i })
    expect(surahsLink).toHaveAttribute(
      "href",
      "/segmentation/the-quran-club/surahs"
    )
    const tagsLink = screen.getByRole("link", { name: /open tags/i })
    expect(tagsLink).toHaveAttribute(
      "href",
      "/segmentation/the-quran-club/tags"
    )

    expect(getMyWorkspaceServerMock).not.toHaveBeenCalled()
    expect(listMyWorkspacesServerMock).not.toHaveBeenCalled()

    // A single accessible workspace hides the Switch control.
    expect(
      screen.queryByRole("button", { name: /switch/i })
    ).not.toBeInTheDocument()
  })

  it("renders the empty state when no public workspaces are available", async () => {
    getServerSessionMock.mockResolvedValue(null)
    getFeaturedWorkspaceMock.mockRejectedValue(new Error("not configured"))
    listPublicWorkspacesMock.mockResolvedValue({
      count: 0,
      next: null,
      previous: null,
      results: [],
    })

    const element = await SegmentationIndexPage({ searchParams: Promise.resolve({}) })
    renderWithProviders(element)

    expect(
      screen.getByRole("heading", { name: /no workspace yet/i })
    ).toBeInTheDocument()
  })
})

describe("Segmentation index page — authenticated", () => {
  it("selects the user's default personal workspace and lists public workspaces", async () => {
    getServerSessionMock.mockResolvedValue({
      id: 1,
      email: "u@example.com",
      first_name: "",
      last_name: "",
    })
    getMyWorkspaceServerMock.mockResolvedValue(DEFAULT_PERSONAL)
    listMyWorkspacesServerMock.mockResolvedValue([DEFAULT_PERSONAL])
    getFeaturedWorkspaceMock.mockResolvedValue(FEATURED)
    listPublicWorkspacesMock.mockResolvedValue({
      count: 1,
      next: null,
      previous: null,
      results: [FEATURED],
    })

    const element = await SegmentationIndexPage({ searchParams: Promise.resolve({}) })
    renderWithProviders(element)

    const surahsLink = screen.getByRole("link", { name: /open surahs/i })
    expect(surahsLink).toHaveAttribute(
      "href",
      "/segmentation/my-study/surahs"
    )
    const tagsLink = screen.getByRole("link", { name: /open tags/i })
    expect(tagsLink).toHaveAttribute("href", "/segmentation/my-study/tags")

    // The selected workspace is shown as an identity card with a Switch
    // control (two accessible workspaces).
    expect(screen.getByText("My Study")).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: /switch/i })
    ).toBeInTheDocument()
  })

  it("shows the workspace description on the identity card when present", async () => {
    getServerSessionMock.mockResolvedValue({
      id: 1,
      email: "u@example.com",
      first_name: "",
      last_name: "",
    })
    const described = {
      ...DEFAULT_PERSONAL,
      description: "My main study space for the Meccan surahs.",
    }
    getMyWorkspaceServerMock.mockResolvedValue(described)
    listMyWorkspacesServerMock.mockResolvedValue([described])
    getFeaturedWorkspaceMock.mockRejectedValue(new Error("not configured"))
    listPublicWorkspacesMock.mockResolvedValue({
      count: 0,
      next: null,
      previous: null,
      results: [],
    })

    const element = await SegmentationIndexPage({
      searchParams: Promise.resolve({}),
    })
    renderWithProviders(element)

    expect(
      screen.getByText("My main study space for the Meccan surahs.")
    ).toBeInTheDocument()
    // Only one accessible workspace → no Switch control.
    expect(
      screen.queryByRole("button", { name: /switch/i })
    ).not.toBeInTheDocument()
  })

  it("honors ?workspace= when it matches an accessible workspace", async () => {
    getServerSessionMock.mockResolvedValue({
      id: 1,
      email: "u@example.com",
      first_name: "",
      last_name: "",
    })
    getMyWorkspaceServerMock.mockResolvedValue(DEFAULT_PERSONAL)
    listMyWorkspacesServerMock.mockResolvedValue([DEFAULT_PERSONAL])
    getFeaturedWorkspaceMock.mockResolvedValue(FEATURED)
    listPublicWorkspacesMock.mockResolvedValue({
      count: 1,
      next: null,
      previous: null,
      results: [FEATURED],
    })

    const element = await SegmentationIndexPage({
      searchParams: Promise.resolve({ workspace: FEATURED.slug }),
    })
    renderWithProviders(element)

    const surahsLink = screen.getByRole("link", { name: /open surahs/i })
    expect(surahsLink).toHaveAttribute(
      "href",
      `/segmentation/${FEATURED.slug}/surahs`
    )
  })

  it("ignores ?workspace= when the slug isn't accessible", async () => {
    getServerSessionMock.mockResolvedValue({
      id: 1,
      email: "u@example.com",
      first_name: "",
      last_name: "",
    })
    getMyWorkspaceServerMock.mockResolvedValue(DEFAULT_PERSONAL)
    listMyWorkspacesServerMock.mockResolvedValue([DEFAULT_PERSONAL])
    getFeaturedWorkspaceMock.mockResolvedValue(FEATURED)
    listPublicWorkspacesMock.mockResolvedValue({
      count: 1,
      next: null,
      previous: null,
      results: [FEATURED],
    })

    const element = await SegmentationIndexPage({
      searchParams: Promise.resolve({ workspace: "ghost-slug" }),
    })
    renderWithProviders(element)

    const surahsLink = screen.getByRole("link", { name: /open surahs/i })
    expect(surahsLink).toHaveAttribute(
      "href",
      "/segmentation/my-study/surahs"
    )
  })
})
