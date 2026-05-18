import { describe, expect, it } from "vitest"

import {
  computeSegmentAreaWeight,
  planOverviewLayout,
  type SolverSegmentInput,
} from "../overview-solver"

function segs(...weights: number[]): SolverSegmentInput[] {
  return weights.map((w, i) => ({ publicId: `s-${i}`, charCount: w }))
}

describe("planOverviewLayout — K bucketing", () => {
  it("uses max-K of 1 for very portrait aspects", () => {
    const out = planOverviewLayout({
      segments: segs(10, 10, 10, 10),
      aspectRatio: 0.5,
    })
    expect(out.columnCount).toBe(1)
  })

  it("allows two columns for large mobile-portrait inputs", () => {
    const out = planOverviewLayout({
      segments: segs(700, 700, 700, 700),
      aspectRatio: 0.5,
    })

    expect(out.columnCount).toBe(2)
  })

  it("keeps small mobile-portrait inputs in one column", () => {
    const out = planOverviewLayout({
      segments: segs(400, 400, 400, 400),
      aspectRatio: 0.5,
    })

    expect(out.columnCount).toBe(1)
  })

  it("uses max-K of 2 for portrait-ish tablet aspects", () => {
    const out = planOverviewLayout({
      segments: segs(10, 10, 10, 10),
      aspectRatio: 0.85,
    })
    expect(out.columnCount).toBe(2)
  })

  it("uses max-K of 3 for balanced square-ish landscape aspects", () => {
    const out = planOverviewLayout({
      segments: segs(10, 10, 10, 10, 10, 10),
      aspectRatio: 1.2,
    })
    expect(out.columnCount).toBe(3)
  })

  it("uses max-K of 5 for balanced laptop-landscape aspects", () => {
    const out = planOverviewLayout({
      segments: segs(...Array(10).fill(10)),
      aspectRatio: 1.7,
    })
    expect(out.columnCount).toBe(5)
  })

  it("uses max-K of 7 for balanced ultrawide aspects", () => {
    const out = planOverviewLayout({
      segments: segs(...Array(14).fill(5)),
      aspectRatio: 2.5,
    })
    expect(out.columnCount).toBe(7)
  })

  it("caps K at the number of segments", () => {
    const out = planOverviewLayout({ segments: segs(10), aspectRatio: 2.5 })
    expect(out.columnCount).toBe(1)
  })

  it("falls back to a square-ish bucket for non-finite aspect ratios", () => {
    const out = planOverviewLayout({
      segments: segs(10, 10, 10),
      aspectRatio: NaN,
    })
    // The square-ish bucket (1.5) maps to maxK=3, and this balanced input
    // keeps all three candidate columns healthy.
    expect(out.columnCount).toBe(3)
  })

  it("can choose fewer columns than the aspect bucket to avoid narrow strips", () => {
    const out = planOverviewLayout({
      segments: segs(3000, 3000, 1),
      aspectRatio: 1.7,
    })

    expect(out.columnCount).toBe(2)
    expect(out.columns.map((c) => Array.from(c.segmentIndices))).toEqual([
      [0],
      [1, 2],
    ])
    expect(Math.min(...out.columns.map((c) => c.widthFraction))).toBeGreaterThan(
      0.12
    )
  })

  it("does not let the one-column fallback beat a valid multi-column layout", () => {
    const out = planOverviewLayout({
      segments: segs(10, 10, 10, 10),
      aspectRatio: 0.85,
    })

    expect(out.columnCount).toBe(2)
  })

  it("falls back to one column when every multi-column candidate is too narrow", () => {
    const out = planOverviewLayout({
      segments: segs(1_000_000, 1, 1),
      aspectRatio: 1.7,
    })

    expect(out.columnCount).toBe(1)
    expect(out.columns[0].widthFraction).toBeCloseTo(1, 6)
  })
})

describe("planOverviewLayout — DP optimality", () => {
  it("groups [1,1,1,9] with K=2 using effective area weights", () => {
    // Fixed card chrome makes the three tiny cards more expensive than raw
    // character counts would suggest, so the optimal cut moves earlier than
    // the raw-weight-only model.
    const out = planOverviewLayout({
      segments: segs(1, 1, 1, 9),
      aspectRatio: 0.85, // → maxK=2
    })
    expect(out.columnCount).toBe(2)
    expect(out.columns.map((c) => Array.from(c.segmentIndices))).toEqual([
      [0, 1],
      [2, 3],
    ])
  })

  it("groups [5,5,5] with K=3 into one segment per column", () => {
    const out = planOverviewLayout({ segments: segs(5, 5, 5), aspectRatio: 1.2 })
    expect(out.columnCount).toBe(3)
    expect(out.columns.map((c) => Array.from(c.segmentIndices))).toEqual([
      [0],
      [1],
      [2],
    ])
  })

  it("preserves segment order across all columns", () => {
    const out = planOverviewLayout({
      segments: segs(2, 1, 4, 2, 5, 1, 3),
      aspectRatio: 1.7, // → maxK=5
    })
    const flat = out.columns.flatMap((c) => Array.from(c.segmentIndices))
    expect(flat).toEqual([0, 1, 2, 3, 4, 5, 6])
  })

  it("never produces an empty column", () => {
    const out = planOverviewLayout({
      segments: segs(1, 1, 1, 100, 1, 1, 1),
      aspectRatio: 1.7,
    })
    for (const c of out.columns) {
      expect(c.segmentIndices.length).toBeGreaterThan(0)
    }
  })
})

describe("planOverviewLayout — width fractions", () => {
  it("returns fractions that sum to ~1", () => {
    const out = planOverviewLayout({
      segments: segs(3, 5, 8, 2, 7, 4),
      aspectRatio: 1.7,
    })
    const sum = out.columns.reduce((s, c) => s + c.widthFraction, 0)
    expect(sum).toBeCloseTo(1, 6)
  })

  it("gives wider columns to heavier groups", () => {
    const out = planOverviewLayout({
      segments: segs(1, 1, 1, 9),
      aspectRatio: 0.85,
    })
    expect(out.columns[1].widthFraction).toBeGreaterThan(
      out.columns[0].widthFraction
    )
  })
})

describe("planOverviewLayout — block geometry", () => {
  it("returns block height fractions that sum to ~1 per column", () => {
    const out = planOverviewLayout({
      segments: segs(3, 5, 8, 2, 7, 4),
      aspectRatio: 1.7,
    })

    for (const column of out.columns) {
      const sum = column.blocks.reduce((s, block) => s + block.heightFraction, 0)
      expect(sum).toBeCloseTo(1, 6)
      expect(column.blocks.map((block) => block.segmentIndex)).toEqual(
        Array.from(column.segmentIndices)
      )
    }
  })

  it("includes fixed card chrome in effective area weights", () => {
    const out = planOverviewLayout({
      segments: segs(10),
      aspectRatio: 1.7,
    })

    expect(out.columns[0].weight).toBe(computeSegmentAreaWeight(10))
  })

  it("applies areaMultiplier to board hints without changing fractions", () => {
    const base = planOverviewLayout({
      segments: segs(10, 20, 30, 40),
      aspectRatio: 1.7,
    })
    const grown = planOverviewLayout({
      segments: segs(10, 20, 30, 40),
      aspectRatio: 1.7,
      areaMultiplier: 2.25,
    })

    expect(grown.boardWidthHint / base.boardWidthHint).toBeCloseTo(1.5, 1)
    expect(grown.columns.map((c) => c.widthFraction)).toEqual(
      base.columns.map((c) => c.widthFraction)
    )
  })
})

describe("planOverviewLayout — boardWidthHint / boardHeightHint", () => {
  it("is positive", () => {
    const out = planOverviewLayout({ segments: segs(10), aspectRatio: 1.7 })
    expect(out.boardWidthHint).toBeGreaterThan(0)
    expect(out.boardHeightHint).toBeGreaterThan(0)
  })

  it("hint aspect matches the input aspect", () => {
    const out = planOverviewLayout({
      segments: segs(...Array(10).fill(20)),
      aspectRatio: 1.7,
    })
    const hintAspect = out.boardWidthHint / out.boardHeightHint
    // Within 5% of target (rounding only).
    expect(hintAspect).toBeGreaterThan(1.7 * 0.95)
    expect(hintAspect).toBeLessThan(1.7 * 1.05)
  })

  it("scales roughly as sqrt(totalWeight)", () => {
    const small = planOverviewLayout({
      segments: segs(...Array(10).fill(10)),
      aspectRatio: 1.7,
    })
    const big = planOverviewLayout({
      segments: segs(...Array(10).fill(40)),
      aspectRatio: 1.7,
    })
    const smallEffective = 10 * computeSegmentAreaWeight(10)
    const bigEffective = 10 * computeSegmentAreaWeight(40)
    const expected = Math.sqrt(bigEffective / smallEffective)
    const ratio = big.boardWidthHint / small.boardWidthHint
    expect(ratio).toBeGreaterThan(expected * 0.95)
    expect(ratio).toBeLessThan(expected * 1.05)
  })

  it("scales roughly as sqrt(aspect)", () => {
    const narrow = planOverviewLayout({
      segments: segs(...Array(10).fill(10)),
      aspectRatio: 1.0,
    })
    const wide = planOverviewLayout({
      segments: segs(...Array(10).fill(10)),
      aspectRatio: 4.0,
    })
    const ratio = wide.boardWidthHint / narrow.boardWidthHint
    // sqrt(4) = 2.
    expect(ratio).toBeGreaterThan(1.8)
    expect(ratio).toBeLessThan(2.2)
  })
})

describe("planOverviewLayout — edge cases", () => {
  it("throws on empty segments", () => {
    expect(() =>
      planOverviewLayout({ segments: [], aspectRatio: 1.7 })
    ).toThrow(/non-empty/)
  })

  it("clamps non-positive weights to 1 rather than throwing", () => {
    const out = planOverviewLayout({
      segments: [
        { publicId: "a", charCount: 0 },
        { publicId: "b", charCount: -5 },
        { publicId: "c", charCount: 10 },
      ],
      aspectRatio: 1.2,
    })
    expect(out.columnCount).toBe(3)
    expect(out.columns.every((c) => c.weight > 0)).toBe(true)
  })

  it("handles a single-segment surah by producing a single 100%-wide column", () => {
    const out = planOverviewLayout({
      segments: segs(50),
      aspectRatio: 1.7,
    })
    expect(out.columnCount).toBe(1)
    expect(out.columns[0].widthFraction).toBeCloseTo(1, 6)
    expect(Array.from(out.columns[0].segmentIndices)).toEqual([0])
  })
})
