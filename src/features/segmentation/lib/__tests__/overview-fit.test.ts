import { describe, expect, it } from "vitest"

import {
  getOverviewFitScale,
  getNextOverviewFitState,
  OVERVIEW_MAX_AREA_MULTIPLIER,
  OVERVIEW_MIN_CONTENT_SCALE,
  type OverviewFitState,
} from "../overview-fit"

const initial: OverviewFitState = {
  areaMultiplier: 1,
  contentScale: 1,
  lowDetailKeys: [],
}

describe("getNextOverviewFitState", () => {
  it("keeps the current state when no card overflows", () => {
    const next = getNextOverviewFitState(initial, [
      { key: "a", overflowRatio: 1 },
      { key: "b", overflowRatio: 1.02 },
    ])

    expect(next).toBe(initial)
  })

  it("grows board area before scaling text", () => {
    const next = getNextOverviewFitState(initial, [
      { key: "a", overflowRatio: 1.4 },
    ])

    expect(next.areaMultiplier).toBeGreaterThan(1)
    expect(next.contentScale).toBe(1)
    expect(next.lowDetailKeys).toEqual([])
  })

  it("scales text after the area multiplier reaches its cap", () => {
    const current: OverviewFitState = {
      areaMultiplier: OVERVIEW_MAX_AREA_MULTIPLIER,
      contentScale: 1,
      lowDetailKeys: [],
    }

    const next = getNextOverviewFitState(current, [
      { key: "a", overflowRatio: 1.3 },
    ])

    expect(next.areaMultiplier).toBe(OVERVIEW_MAX_AREA_MULTIPLIER)
    expect(next.contentScale).toBeLessThan(1)
    expect(next.contentScale).toBeGreaterThanOrEqual(OVERVIEW_MIN_CONTENT_SCALE)
  })

  it("marks overflowing cards as low-detail after growth and scaling are exhausted", () => {
    const current: OverviewFitState = {
      areaMultiplier: OVERVIEW_MAX_AREA_MULTIPLIER,
      contentScale: OVERVIEW_MIN_CONTENT_SCALE,
      lowDetailKeys: [],
    }

    const next = getNextOverviewFitState(current, [
      { key: "b", overflowRatio: 1.5 },
      { key: "a", overflowRatio: 1.2 },
      { key: "c", overflowRatio: 1.01 },
    ])

    expect(next.lowDetailKeys).toEqual(["a", "b"])
  })
})

describe("getOverviewFitScale", () => {
  it("fits the board inside the viewport with a safe padding inset", () => {
    const scale = getOverviewFitScale({
      viewportWidth: 1000,
      viewportHeight: 600,
      boardWidth: 2000,
      boardHeight: 1000,
      padding: 50,
    })

    expect(scale).toBeCloseTo(0.45)
  })

  it("uses the padded height when it is the limiting dimension", () => {
    const scale = getOverviewFitScale({
      viewportWidth: 1000,
      viewportHeight: 600,
      boardWidth: 1000,
      boardHeight: 1000,
      padding: 50,
    })

    expect(scale).toBeCloseTo(0.5)
  })

  it("does not enlarge short boards past natural scale", () => {
    const scale = getOverviewFitScale({
      viewportWidth: 1000,
      viewportHeight: 600,
      boardWidth: 200,
      boardHeight: 120,
      padding: 50,
    })

    expect(scale).toBe(1)
  })
})
