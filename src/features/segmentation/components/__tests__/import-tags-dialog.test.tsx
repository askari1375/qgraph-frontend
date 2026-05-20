import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { ImportTagsDialog } from "@/features/segmentation/components/import-tags-dialog"
import type { Tag, Workspace } from "@/services/segmentation/types"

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

const listMyWorkspacesMock = vi.fn()
const listPublicWorkspacesMock = vi.fn()
const listWorkspaceTagsMock = vi.fn()
const listPublicWorkspaceTagsMock = vi.fn()
const importTagsToWorkspaceMock = vi.fn()
vi.mock("@/services/segmentation", () => ({
  listMyWorkspaces: () => listMyWorkspacesMock(),
  listPublicWorkspaces: () => listPublicWorkspacesMock(),
  listWorkspaceTags: (slug: string) => listWorkspaceTagsMock(slug),
  listPublicWorkspaceTags: (slug: string) => listPublicWorkspaceTagsMock(slug),
  importTagsToWorkspace: (slug: string, payload: unknown) =>
    importTagsToWorkspaceMock(slug, payload),
}))

const SOURCE_PUBLIC: Workspace = {
  id: 1,
  slug: "the-quran-club",
  title: "The Quran Club",
  description: "",
  visibility: "public",
  is_default: false,
  is_featured: true,
  created_at: "2026-05-01T00:00:00Z",
  updated_at: "2026-05-01T00:00:00Z",
}

const TAG_1: Tag = {
  id: 1,
  public_id: "tag-uuid-1",
  workspace: 1,
  name: "creation",
  color: "#22c55e",
  description: "",
  origin: "ai",
}

const TAG_2: Tag = {
  ...TAG_1,
  id: 2,
  public_id: "tag-uuid-2",
  name: "judgment",
  color: "#a855f7",
}

beforeEach(() => {
  toastSuccessMock.mockReset()
  toastErrorMock.mockReset()
  listMyWorkspacesMock.mockReset()
  listPublicWorkspacesMock.mockReset()
  listWorkspaceTagsMock.mockReset()
  listPublicWorkspaceTagsMock.mockReset()
  importTagsToWorkspaceMock.mockReset()
})

describe("ImportTagsDialog", () => {
  it("imports the selected tags and surfaces created + skipped counts in a single toast", async () => {
    listMyWorkspacesMock.mockResolvedValue({
      count: 0,
      next: null,
      previous: null,
      results: [],
    })
    listPublicWorkspacesMock.mockResolvedValue({
      count: 1,
      next: null,
      previous: null,
      results: [SOURCE_PUBLIC],
    })
    listPublicWorkspaceTagsMock.mockResolvedValue({
      count: 2,
      next: null,
      previous: null,
      results: [TAG_1, TAG_2],
    })
    importTagsToWorkspaceMock.mockResolvedValue({
      created: [{ ...TAG_1, workspace: 42 }],
      skipped: [
        { source_tag_public_id: TAG_2.public_id, reason: "duplicate_name" },
      ],
      errors: [],
    })

    const user = userEvent.setup()
    renderWithProviders(
      <ImportTagsDialog
        workspaceSlug="my-study"
        open
        onOpenChange={() => undefined}
        onImported={() => undefined}
      />
    )

    await waitFor(() =>
      expect(listMyWorkspacesMock).toHaveBeenCalledTimes(1)
    )

    const picker = await screen.findByRole("combobox", {
      name: /source workspace/i,
    })
    await user.click(picker)
    const option = await screen.findByRole("option", {
      name: /the quran club/i,
    })
    await user.click(option)

    await waitFor(() =>
      expect(listPublicWorkspaceTagsMock).toHaveBeenCalledWith(
        "the-quran-club"
      )
    )

    await screen.findByText("creation")
    await user.click(screen.getByRole("button", { name: /select all/i }))

    const submit = await screen.findByRole("button", {
      name: /import 2 tags/i,
    })
    await user.click(submit)

    await waitFor(() =>
      expect(importTagsToWorkspaceMock).toHaveBeenCalledWith("my-study", {
        source_tag_public_ids: [TAG_1.public_id, TAG_2.public_id],
      })
    )

    await waitFor(() => expect(toastSuccessMock).toHaveBeenCalledTimes(1))
    const message = toastSuccessMock.mock.calls[0][0] as string
    expect(message).toMatch(/Imported 1 tag\./)
    expect(message).toMatch(/1 skipped/)
  })

  it("renders an empty-source message when there are no accessible workspaces", async () => {
    listMyWorkspacesMock.mockResolvedValue({
      count: 0,
      next: null,
      previous: null,
      results: [],
    })
    listPublicWorkspacesMock.mockResolvedValue({
      count: 0,
      next: null,
      previous: null,
      results: [],
    })

    renderWithProviders(
      <ImportTagsDialog
        workspaceSlug="my-study"
        open
        onOpenChange={() => undefined}
        onImported={() => undefined}
      />
    )

    expect(
      await screen.findByText(/No other accessible workspaces/i)
    ).toBeInTheDocument()
    expect(listWorkspaceTagsMock).not.toHaveBeenCalled()
    expect(listPublicWorkspaceTagsMock).not.toHaveBeenCalled()
  })
})
