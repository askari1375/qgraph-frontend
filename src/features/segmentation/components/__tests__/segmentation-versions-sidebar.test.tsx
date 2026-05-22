import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import {
  renderWithProviders,
  screen,
  within,
} from "../../../../../tests/test-utils"

import { SegmentationVersionsSidebar } from "../segmentation-versions-sidebar"

const h = vi.hoisted(() => {
  const base = {
    workspace: 1,
    surah: 2,
    surah_number: 2,
    origin: "user" as const,
    base_version: null,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  }
  return {
    versions: [
      { ...base, id: 1, public_id: "active-1", title: "Active version", status: "active" },
      { ...base, id: 2, public_id: "draft-1", title: "Draft one", status: "draft" },
      { ...base, id: 3, public_id: "archived-1", title: "Old one", status: "archived" },
    ],
    featured: { ...base, id: 9, public_id: "featured-1", title: "Featured reading", status: "active" },
    replaceMock: vi.fn(),
    refreshMock: vi.fn(),
    activateMutate: vi.fn(),
    setStatusMutate: vi.fn(),
    renameMutate: vi.fn(),
    deleteMutate: vi.fn(),
  }
})

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: h.replaceMock, refresh: h.refreshMock, push: vi.fn() }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}))
vi.mock("../../hooks/use-workspace-versions", () => ({
  useWorkspaceVersions: () => ({ data: h.versions, isLoading: false, isError: false }),
  workspaceVersionsQueryKey: (slug: string, surah: number) => [
    "segmentation",
    "versions",
    slug,
    surah,
  ],
}))
vi.mock("../../hooks/use-featured-active-version", () => ({
  useFeaturedActiveVersionForSurah: () => ({ data: h.featured }),
}))
vi.mock("../../hooks/use-activate-segmentation-version", () => ({
  useActivateSegmentationVersion: () => ({ mutate: h.activateMutate, isPending: false }),
}))
vi.mock("../../hooks/use-set-version-status", () => ({
  useSetVersionStatus: () => ({ mutate: h.setStatusMutate, isPending: false }),
}))
vi.mock("../../hooks/use-rename-version", () => ({
  useRenameVersion: () => ({ mutate: h.renameMutate, isPending: false }),
}))
vi.mock("../../hooks/use-delete-version", () => ({
  useDeleteVersion: () => ({ mutate: h.deleteMutate, isPending: false }),
}))
vi.mock("../new-draft-launcher", () => ({
  NewDraftLauncher: () => <div data-testid="new-draft-launcher" />,
}))
vi.mock("react-hot-toast", () => ({
  default: { success: vi.fn(), error: vi.fn() },
}))

function renderSidebar() {
  return renderWithProviders(
    <SegmentationVersionsSidebar
      workspaceSlug="my-workspace"
      surahNumber={2}
      currentVersionPublicId="active-1"
    />
  )
}

// Live rows render in order [active, draft]; archived rows live in a collapsed
// section, the featured source in its own section.
async function openRowMenu(user: ReturnType<typeof userEvent.setup>, index: number) {
  const triggers = screen.getAllByRole("button", { name: "Version actions" })
  await user.click(triggers[index])
}

describe("SegmentationVersionsSidebar", () => {
  it("marks only the active row with a single Active badge", () => {
    renderSidebar()
    expect(screen.getByText("Draft one")).toBeInTheDocument()
    expect(screen.getAllByText("Active")).toHaveLength(1)
    expect(screen.queryByText("Draft")).not.toBeInTheDocument()
  })

  it("navigates when a row is picked", async () => {
    const user = userEvent.setup()
    renderSidebar()
    await user.click(screen.getByRole("button", { name: /draft one/i }))
    expect(h.replaceMock).toHaveBeenCalledWith(expect.stringContaining("v=draft-1"))
  })

  it("activates a draft from its row menu (Make active)", async () => {
    const user = userEvent.setup()
    renderSidebar()
    await openRowMenu(user, 1)
    await user.click(await screen.findByRole("menuitem", { name: /make active/i }))
    expect(h.activateMutate).toHaveBeenCalledWith("draft-1", expect.any(Object))
  })

  it("stops using the active version from its row menu (Stop using)", async () => {
    const user = userEvent.setup()
    renderSidebar()
    await openRowMenu(user, 0)
    await user.click(await screen.findByRole("menuitem", { name: /stop using/i }))
    expect(h.setStatusMutate).toHaveBeenCalledWith(
      { publicId: "active-1", status: "draft" },
      expect.any(Object)
    )
  })

  it("archives a draft from its row menu", async () => {
    const user = userEvent.setup()
    renderSidebar()
    await openRowMenu(user, 1)
    await user.click(await screen.findByRole("menuitem", { name: /^archive$/i }))
    expect(h.setStatusMutate).toHaveBeenCalledWith(
      { publicId: "draft-1", status: "archived" },
      expect.any(Object)
    )
  })

  it("renames a version through the rename dialog", async () => {
    const user = userEvent.setup()
    renderSidebar()
    await openRowMenu(user, 1)
    await user.click(await screen.findByRole("menuitem", { name: /rename/i }))
    const input = await screen.findByRole("textbox")
    await user.clear(input)
    await user.type(input, "Renamed draft")
    await user.click(screen.getByRole("button", { name: /^save$/i }))
    expect(h.renameMutate).toHaveBeenCalledWith(
      { publicId: "draft-1", title: "Renamed draft" },
      expect.any(Object)
    )
  })

  it("deletes a version after confirming", async () => {
    const user = userEvent.setup()
    renderSidebar()
    await openRowMenu(user, 1)
    await user.click(await screen.findByRole("menuitem", { name: /delete/i }))
    const dialog = await screen.findByRole("alertdialog")
    await user.click(within(dialog).getByRole("button", { name: /delete/i }))
    expect(h.deleteMutate).toHaveBeenCalledWith("draft-1", expect.any(Object))
  })

  it("restores an archived version from the archived section", async () => {
    const user = userEvent.setup()
    renderSidebar()
    await user.click(screen.getByRole("button", { name: /toggle archived versions/i }))
    expect(screen.getByText("Old one")).toBeInTheDocument()
    // Archived row's menu is the last trigger.
    const triggers = screen.getAllByRole("button", { name: "Version actions" })
    await user.click(triggers[triggers.length - 1])
    await user.click(await screen.findByRole("menuitem", { name: /unarchive/i }))
    expect(h.setStatusMutate).toHaveBeenCalledWith(
      { publicId: "archived-1", status: "draft" },
      expect.any(Object)
    )
  })

  it("shows the featured source row and navigates to it", async () => {
    const user = userEvent.setup()
    renderSidebar()
    const featuredRow = screen.getByRole("button", { name: /featured reading/i })
    await user.click(featuredRow)
    expect(h.replaceMock).toHaveBeenCalledWith(
      expect.stringContaining("v=featured-1")
    )
  })
})
