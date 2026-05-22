import { DndContext } from "@dnd-kit/core"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { EditorSegmentTags } from "@/features/segmentation/components/editor-segment-tags"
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

const JUDGMENT: Tag = {
  ...CREATION,
  id: 2,
  public_id: "tag-uuid-2",
  name: "judgment",
  color: "#a855f7",
}

function renderTags(props: {
  assigned: Tag[]
  availableTags: Tag[]
  onAssign?: (index: number, tag: Tag) => void
  onRemove?: (index: number, tagPublicId: string) => void
}) {
  const onAssign = props.onAssign ?? vi.fn()
  const onRemove = props.onRemove ?? vi.fn()
  renderWithProviders(
    <DndContext>
      <EditorSegmentTags
        segmentIndex={0}
        assigned={props.assigned}
        availableTags={props.availableTags}
        workspaceSlug="ws"
        onAssign={onAssign}
        onRemove={onRemove}
      />
    </DndContext>
  )
  return { onAssign, onRemove }
}

beforeEach(() => {
  toastSuccessMock.mockReset()
  toastErrorMock.mockReset()
  createWorkspaceTagMock.mockReset()
  listWorkspaceTagsMock.mockReset()
})

describe("EditorSegmentTags", () => {
  it("removes an assigned tag", async () => {
    const user = userEvent.setup()
    const { onRemove } = renderTags({
      assigned: [CREATION],
      availableTags: [CREATION, JUDGMENT],
    })

    await user.click(screen.getByRole("button", { name: "Remove creation" }))
    expect(onRemove).toHaveBeenCalledWith(0, "tag-uuid-1")
  })

  it("assigns an unassigned tag from the add popover", async () => {
    const user = userEvent.setup()
    const { onAssign } = renderTags({
      assigned: [CREATION],
      availableTags: [CREATION, JUDGMENT],
    })

    await user.click(screen.getByRole("button", { name: /add tag/i }))
    await user.click(screen.getByRole("button", { name: /judgment/i }))
    expect(onAssign).toHaveBeenCalledWith(0, JUDGMENT)
  })

  it("unassigns an already-assigned tag from the add popover", async () => {
    const user = userEvent.setup()
    const { onRemove } = renderTags({
      assigned: [CREATION],
      availableTags: [CREATION, JUDGMENT],
    })

    await user.click(screen.getByRole("button", { name: /add tag/i }))
    // The assigned tag appears both as a chip and as a toggle row; the toggle
    // row carries aria-pressed.
    const rows = screen.getAllByRole("button", { name: /creation/i })
    const toggleRow = rows.find((el) => el.getAttribute("aria-pressed") === "true")
    expect(toggleRow).toBeDefined()
    await user.click(toggleRow!)
    expect(onRemove).toHaveBeenCalledWith(0, "tag-uuid-1")
  })

  it("creates a tag inline and auto-assigns it to the segment", async () => {
    const NEW_TAG: Tag = {
      ...CREATION,
      id: 3,
      public_id: "tag-uuid-3",
      name: "warning",
      color: "#ef4444",
    }
    createWorkspaceTagMock.mockResolvedValue(NEW_TAG)
    const user = userEvent.setup()
    const { onAssign } = renderTags({
      assigned: [],
      availableTags: [CREATION],
    })

    await user.click(screen.getByRole("button", { name: /add tag/i }))
    await user.click(screen.getByRole("button", { name: /create a new tag/i }))
    await user.type(screen.getByLabelText("Tag name"), "warning")
    await user.keyboard("{Enter}")

    await waitFor(() => expect(createWorkspaceTagMock).toHaveBeenCalled())
    expect(onAssign).toHaveBeenCalledWith(0, NEW_TAG)
    expect(toastSuccessMock).toHaveBeenCalled()
  })
})
