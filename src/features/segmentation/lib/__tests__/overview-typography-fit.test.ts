import { describe, expect, it } from "vitest"

import {
  fitOverviewTypography,
  OVERVIEW_MAX_TYPOGRAPHY_SCALE,
  OVERVIEW_MIN_TYPOGRAPHY_SCALE,
  type OverviewTypographyMeasurement,
} from "../overview-typography-fit"

function thresholdMeasure(
  threshold: number,
  key = "card-1"
): (scale: number) => OverviewTypographyMeasurement {
  return (scale) => ({
    fits: scale <= threshold,
    overflowRatio: scale <= threshold ? 1 : scale / threshold,
    overflowingKeys: scale <= threshold ? [] : [key],
  })
}

describe("fitOverviewTypography", () => {
  it("finds the largest fitting global scale", () => {
    const result = fitOverviewTypography({
      measure: thresholdMeasure(1.6),
      iterations: 10,
    })

    expect(result.lowDetailKeys).toEqual([])
    expect(result.scale).toBeGreaterThan(1.58)
    expect(result.scale).toBeLessThanOrEqual(1.6)
  })

  it("returns the maximum scale when all candidates fit", () => {
    const result = fitOverviewTypography({
      measure: thresholdMeasure(10),
    })

    expect(result.scale).toBe(OVERVIEW_MAX_TYPOGRAPHY_SCALE)
  })

  it("falls back to low-detail keys when the minimum scale overflows", () => {
    const result = fitOverviewTypography({
      measure: thresholdMeasure(0.5, "tiny-card"),
    })

    expect(result.scale).toBe(OVERVIEW_MIN_TYPOGRAPHY_SCALE)
    expect(result.lowDetailKeys).toEqual(["tiny-card"])
  })
})
