import { beforeEach, describe, expect, it, vi } from "vitest"

import WorkspaceTagsPage from "@/app/segmentation/[slug]/tags/page"
import type { Tag, Workspace } from "@/services/segmentation/types"

import { renderWithProviders, screen } from "../../../../../../tests/test-utils"

const resolveWorkspaceServerMock = vi.fn()
const listWorkspaceTagsServerMock = vi.fn()
const listPublicWorkspaceTagsServerMock = vi.fn()
vi.mock("@/services/segmentation/workspaces.server", () => ({
  resolveWorkspaceServer: (slug: string) => resolveWorkspaceServerMock(slug),
  listWorkspaceTagsServer: (slug: string) =>
    listWorkspaceTagsServerMock(slug),
  listPublicWorkspaceTagsServer: (slug: string) =>
    listPublicWorkspaceTagsServerMock(slug),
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
  "@/features/segmentation/components/workspace-tags-manager",
  () => ({
    WorkspaceTagsManager: (props: {
      workspaceSlug: string
      initialTags: Tag[]
    }) => (
      <div
        data-testid="tags-manager"
        data-workspace={props.workspaceSlug}
        data-count={props.initialTags.length}
      />
    ),
  })
)
vi.mock(
  "@/features/segmentation/components/workspace-tags-read-only",
  () => ({
    WorkspaceTagsReadOnly: (props: { tags: Tag[] }) => (
      <div
        data-testid="tags-readonly"
        data-count={props.tags.length}
      />
    ),
  })
)

const OWNED_WORKSPACE: Workspace = {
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

const PUBLIC_WORKSPACE: Workspace = {
  ...OWNED_WORKSPACE,
  id: 1,
  slug: "the-quran-club",
  title: "The Quran Club",
  visibility: "public",
  is_default: false,
  is_featured: true,
}

const SAMPLE_TAG: Tag = {
  id: 1,
  public_id: "tag-uuid-1",
  workspace: 42,
  name: "creation",
  color: "#22c55e",
  description: "",
  origin: "user",
}

beforeEach(() => {
  resolveWorkspaceServerMock.mockReset()
  listWorkspaceTagsServerMock.mockReset()
  listPublicWorkspaceTagsServerMock.mockReset()
})

describe("WorkspaceTagsPage", () => {
  it("renders the manager seeded with server-fetched tags for owners", async () => {
    resolveWorkspaceServerMock.mockResolvedValue({
      workspace: OWNED_WORKSPACE,
      access: "owner",
    })
    listWorkspaceTagsServerMock.mockResolvedValue([SAMPLE_TAG, SAMPLE_TAG])

    const element = await WorkspaceTagsPage({
      params: Promise.resolve({ slug: "my-study" }),
    })
    renderWithProviders(element)

    const manager = screen.getByTestId("tags-manager")
    expect(manager).toHaveAttribute("data-workspace", "my-study")
    expect(manager).toHaveAttribute("data-count", "2")
    expect(listPublicWorkspaceTagsServerMock).not.toHaveBeenCalled()
  })

  it("renders the read-only list for public workspaces", async () => {
    resolveWorkspaceServerMock.mockResolvedValue({
      workspace: PUBLIC_WORKSPACE,
      access: "public",
    })
    listPublicWorkspaceTagsServerMock.mockResolvedValue([SAMPLE_TAG])

    const element = await WorkspaceTagsPage({
      params: Promise.resolve({ slug: "the-quran-club" }),
    })
    renderWithProviders(element)

    const list = screen.getByTestId("tags-readonly")
    expect(list).toHaveAttribute("data-count", "1")
    expect(listWorkspaceTagsServerMock).not.toHaveBeenCalled()
  })

  it("renders workspace-not-found when the slug cannot be resolved", async () => {
    resolveWorkspaceServerMock.mockResolvedValue(null)

    const element = await WorkspaceTagsPage({
      params: Promise.resolve({ slug: "ghost" }),
    })
    renderWithProviders(element)

    expect(
      screen.getByRole("heading", { name: /workspace not found/i })
    ).toBeInTheDocument()
    expect(listWorkspaceTagsServerMock).not.toHaveBeenCalled()
    expect(listPublicWorkspaceTagsServerMock).not.toHaveBeenCalled()
  })
})
