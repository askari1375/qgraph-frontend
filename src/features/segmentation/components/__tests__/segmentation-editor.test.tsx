import { describe, expect, it, vi } from "vitest"

import { SegmentationEditor } from "@/features/segmentation/components/segmentation-editor"
import type { EditorSegment } from "@/features/segmentation/lib/editor-state"
import type { Ayah } from "@/services/quran"
import type { Tag } from "@/services/segmentation/types"

import { renderWithProviders, screen } from "../../../../../tests/test-utils"

vi.mock("react-hot-toast", () => ({
  default: { success: vi.fn(), error: vi.fn() },
}))

vi.mock("@/services/segmentation", () => ({
  createWorkspaceTag: vi.fn(),
  listWorkspaceTags: vi.fn(),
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

function ayah(n: number): Ayah {
  return {
    number_global: n,
    surah_number: 1,
    number_in_surah: n,
    text_ar: `آية ${n}`,
  }
}

const segments: EditorSegment[] = [
  {
    startAyahNumber: 1,
    endAyahNumber: 2,
    title: "",
    summary: "",
    tags: [CREATION],
  },
  { startAyahNumber: 3, endAyahNumber: 3, title: "", summary: "", tags: [] },
]

const ayahsBySurahNumber = new Map<number, Ayah>([
  [1, ayah(1)],
  [2, ayah(2)],
  [3, ayah(3)],
])

const noopActions = {
  onSplit: vi.fn(),
  onMergeWithPrev: vi.fn(),
  onMergeWithNext: vi.fn(),
  onUpdateTitle: vi.fn(),
  onUpdateSummary: vi.fn(),
  onAssignTag: vi.fn(),
  onRemoveTag: vi.fn(),
  onReorderTags: vi.fn(),
}

describe("SegmentationEditor", () => {
  it("renders the palette, segments, assigned tags, and the mobile trigger", () => {
    renderWithProviders(
      <SegmentationEditor
        editorSegments={segments}
        ayahsBySurahNumber={ayahsBySurahNumber}
        actions={noopActions}
        availableTags={[CREATION]}
        workspaceSlug="ws"
      />
    )

    // Palette label appears in the side rail.
    expect(screen.getAllByText("Workspace tags").length).toBeGreaterThan(0)
    // Segment ayah text rendered.
    expect(screen.getByText(/آية 1/)).toBeInTheDocument()
    // Assigned tag chip renders for the first segment (palette + chip = 2+).
    expect(screen.getAllByText("creation").length).toBeGreaterThan(0)
    // Each segment exposes an "Add tag" affordance.
    expect(screen.getAllByRole("button", { name: /add tag/i })).toHaveLength(2)
    // Mobile palette trigger.
    expect(screen.getByRole("button", { name: /^tags$/i })).toBeInTheDocument()
  })
})
