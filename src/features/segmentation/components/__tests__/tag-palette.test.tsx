import { DndContext } from "@dnd-kit/core"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { TagPalette } from "@/features/segmentation/components/tag-palette"
import type { Tag } from "@/services/segmentation/types"

import {
  renderWithProviders,
  screen,
  waitFor,
} from "../../../../../tests/test-utils"

const toastSuccessMock = vi.fn()
const toastErrorMock = vi.fn()
vi.mock("react-hot-toast", () => ({
  default: {
    success: (msg: string) => toastSuccessMock(msg),
    error: (msg: string) => toastErrorMock(msg),
  },
}))

const createWorkspaceTagMock = vi.fn()
const listWorkspaceTagsMock = vi.fn()
vi.mock("@/services/segmentation", () => ({
  createWorkspaceTag: (slug: string, payload: unknown) =>
    createWorkspaceTagMock(slug, payload),
  listWorkspaceTags: (slug: string, params: unknown) =>
    listWorkspaceTagsMock(slug, params),
}))

const CREATION: Tag = {
  id: 1,
  public_id: "tag-uuid-1",
  workspace: 1,
  name: "creation",
  color: "#22c55e",
  description: "",
  origin: "user",
}

function renderPalette(tags: Tag[], showDragHint = true) {
  renderWithProviders(
    <DndContext>
      <TagPalette tags={tags} workspaceSlug="ws" showDragHint={showDragHint} />
    </DndContext>
  )
}

beforeEach(() => {
  toastSuccessMock.mockReset()
  toastErrorMock.mockReset()
  createWorkspaceTagMock.mockReset()
  listWorkspaceTagsMock.mockReset()
})

describe("TagPalette", () => {
  it("lists workspace tags, the create entry, and the drag hint", () => {
    renderPalette([CREATION])
    expect(screen.getByText("creation")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /new tag/i })).toBeInTheDocument()
    expect(
      screen.getByText(/drag a tag onto a segment/i)
    ).toBeInTheDocument()
  })

  it("shows an empty state and hides the drag hint when asked", () => {
    renderPalette([], false)
    expect(screen.getByText(/no tags yet/i)).toBeInTheDocument()
    expect(
      screen.queryByText(/drag a tag onto a segment/i)
    ).not.toBeInTheDocument()
  })

  it("creates a workspace tag from the inline popover", async () => {
    createWorkspaceTagMock.mockResolvedValue({
      ...CREATION,
      id: 9,
      public_id: "tag-uuid-9",
      name: "warning",
    })
    const user = userEvent.setup()
    renderPalette([CREATION])

    await user.click(screen.getByRole("button", { name: /new tag/i }))
    await user.type(screen.getByLabelText("Tag name"), "warning")
    await user.keyboard("{Enter}")

    await waitFor(() =>
      expect(createWorkspaceTagMock).toHaveBeenCalledWith("ws", {
        name: "warning",
        color: expect.any(String),
        description: undefined,
      })
    )
    expect(toastSuccessMock).toHaveBeenCalled()
  })
})
