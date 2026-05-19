import { fireEvent, renderWithProviders, screen, waitFor } from "../../../../../tests/test-utils"
import { beforeEach, describe, expect, it, vi } from "vitest"

import type { Ayah } from "@/services/quran"
import type { SegmentationVersion } from "@/services/segmentation"

import type { SegmentBlock } from "../../lib/group-segments"

vi.mock("../overview-viewport", () => ({
  OverviewViewport: ({
    blocks,
    contents,
    contentFitKey,
    contentReady,
  }: {
    blocks: SegmentBlock[]
    contents: Array<{ kind: string; text?: string; ayahs?: Ayah[] }>
    contentFitKey: string
    contentReady?: boolean
  }) => (
    <div
      data-testid="overview-viewport"
      data-block-count={blocks.length}
      data-content-fit-key={contentFitKey}
      data-content-ready={contentReady ? "true" : "false"}
    >
      {contents.map((content, i) => (
        <div key={i}>
          {content.kind === "ayahs"
            ? content.ayahs?.map((ayah) => ayah.text_ar).join(" ")
            : content.text}
        </div>
      ))}
    </div>
  ),
}))

import { OverviewModeShell } from "../overview-mode-shell"

function ayah(n: number): Ayah {
  return {
    number_global: 2000 + n,
    surah_number: 2,
    number_in_surah: n,
    text_ar: `آية ${n}`,
  }
}

const blocks: SegmentBlock[] = [
  {
    kind: "segment",
    ayahs: [ayah(1), ayah(2)],
    segment: {
      id: 1,
      public_id: "seg-a",
      start_ayah: 2001,
      end_ayah: 2002,
      start_ayah_number: 1,
      end_ayah_number: 2,
      title: "A title",
      summary: "A summary",
      origin: "ai",
      tags: [],
    },
  },
]

const versions: SegmentationVersion[] = [
  {
    id: 1,
    public_id: "version-a",
    workspace: 1,
    surah: 2,
    surah_number: 2,
    title: "Version A",
    status: "active",
    origin: "ai",
    base_version: null,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  },
]

describe("OverviewModeShell", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("switches content modes without changing the block set", () => {
    renderWithProviders(
      <OverviewModeShell
        blocks={blocks}
        surahNumber={2}
        versions={versions}
        currentVersionPublicId="version-a"
      />
    )

    const viewport = screen.getByTestId("overview-viewport")
    expect(viewport.getAttribute("data-block-count")).toBe("1")
    expect(viewport.getAttribute("data-content-fit-key")).toBe("text")
    expect(viewport.textContent).toContain("آية 1")

    fireEvent.click(screen.getByRole("button", { name: /summary/i }))

    expect(viewport.getAttribute("data-block-count")).toBe("1")
    expect(viewport.getAttribute("data-content-fit-key")).toBe("summary")
    expect(viewport.textContent).toContain("A summary")
  })

  it("loads translations for the selected source", async () => {
    renderWithProviders(
      <OverviewModeShell
        blocks={blocks}
        surahNumber={2}
        versions={versions}
        currentVersionPublicId="version-a"
      />
    )

    fireEvent.click(screen.getByRole("button", { name: /translation/i }))

    expect(screen.getByTestId("overview-viewport")).toHaveAttribute(
      "data-content-ready",
      "false"
    )

    await waitFor(() => {
      expect(screen.getByTestId("overview-viewport").textContent).toContain(
        "Translation 1"
      )
    })
    expect(screen.getByTestId("overview-viewport")).toHaveAttribute(
      "data-content-fit-key",
      "translation:10"
    )
    expect(screen.getByTestId("overview-viewport")).toHaveAttribute(
      "data-content-ready",
      "true"
    )
  })
})
