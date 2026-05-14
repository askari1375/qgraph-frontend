import { describe, expect, it } from "vitest"

import type { Ayah } from "@/services/quran"

import type { SegmentBlock } from "../../lib/group-segments"
import type { SolverOutput } from "../../lib/overview-solver"
import {
  OVERVIEW_BLOCK_GAP_PX,
  OVERVIEW_COLUMN_GAP_PX,
  OverviewBoardClient,
} from "../overview-board-client"

import { renderWithProviders } from "../../../../../tests/test-utils"

function ayah(n: number): Ayah {
  return {
    number_global: 1000 + n,
    surah_number: 2,
    number_in_surah: n,
    text_ar: `آية ${n}`,
  }
}

const blocks: SegmentBlock[] = [
  { kind: "gap", ayahs: [ayah(1)] },
  { kind: "gap", ayahs: [ayah(2)] },
  { kind: "gap", ayahs: [ayah(3)] },
]

const layout: SolverOutput = {
  columnCount: 2,
  boardWidthHint: 1000,
  boardHeightHint: 500,
  columns: [
    {
      index: 0,
      segmentIndices: [0, 1],
      widthFraction: 0.4,
      weight: 40,
      blocks: [
        { segmentIndex: 0, heightFraction: 0.25, weight: 10 },
        { segmentIndex: 1, heightFraction: 0.75, weight: 30 },
      ],
    },
    {
      index: 1,
      segmentIndices: [2],
      widthFraction: 0.6,
      weight: 60,
      blocks: [{ segmentIndex: 2, heightFraction: 1, weight: 60 }],
    },
  ],
}

describe("OverviewBoardClient", () => {
  it("renders exact column widths and block heights from the solver geometry", () => {
    renderWithProviders(
      <OverviewBoardClient
        blocks={blocks}
        layout={layout}
        boardWidth={1000}
        boardHeight={500}
      />
    )

    const board = document.querySelector("[data-overview-board]") as HTMLElement
    expect(board.style.gap).toBe(`${OVERVIEW_COLUMN_GAP_PX}px`)

    const columns = Array.from(
      document.querySelectorAll<HTMLElement>("[data-overview-column]")
    )
    expect(columns).toHaveLength(2)
    expect(columns[0].className).not.toContain("justify-between")
    expect(parseFloat(columns[0].style.width)).toBeCloseTo(
      (1000 - OVERVIEW_COLUMN_GAP_PX) * 0.4,
      3
    )

    const cards = Array.from(
      document.querySelectorAll<HTMLElement>("[data-overview-card]")
    )
    expect(parseFloat(cards[0].style.height)).toBeCloseTo(
      (500 - OVERVIEW_BLOCK_GAP_PX) * 0.25,
      3
    )
    expect(parseFloat(cards[1].style.height)).toBeCloseTo(
      (500 - OVERVIEW_BLOCK_GAP_PX) * 0.75,
      3
    )
    expect(parseFloat(cards[2].style.height)).toBeCloseTo(500, 3)
  })

  it("passes display content and low-detail card keys to cards", () => {
    renderWithProviders(
      <OverviewBoardClient
        blocks={blocks}
        layout={layout}
        boardWidth={1000}
        boardHeight={500}
        contents={[
          { kind: "plain", text: "First", dir: "ltr" },
          { kind: "plain", text: "Second", dir: "ltr" },
          { kind: "plain", text: "Third", dir: "ltr" },
        ]}
        lowDetailKeys={["gap-1-1002"]}
      />
    )

    const cards = Array.from(
      document.querySelectorAll<HTMLElement>("[data-overview-card]")
    )
    expect(cards[0].textContent).toContain("First")
    expect(cards[1].getAttribute("data-low-detail")).toBe("")
    expect(cards[1].textContent).toContain("Second")
  })
})
