export const OVERVIEW_MIN_TYPOGRAPHY_SCALE = 0.82
export const OVERVIEW_MAX_TYPOGRAPHY_SCALE = 5
export const OVERVIEW_TYPOGRAPHY_OVERFLOW_TOLERANCE = 1.02
export const OVERVIEW_TYPOGRAPHY_SEARCH_ITERATIONS = 8

export type OverviewTypographyMeasurement = {
  fits: boolean
  overflowRatio: number
  overflowingKeys: string[]
}

export type OverviewTypographyFitResult = {
  scale: number
  lowDetailKeys: string[]
  overflowRatio: number
}

export type FitOverviewTypographyInput = {
  measure: (scale: number) => OverviewTypographyMeasurement
  minScale?: number
  maxScale?: number
  iterations?: number
}

function normalizeScale(value: number, fallback: number): number {
  return Number.isFinite(value) && value > 0 ? value : fallback
}

export function fitOverviewTypography({
  measure,
  minScale = OVERVIEW_MIN_TYPOGRAPHY_SCALE,
  maxScale = OVERVIEW_MAX_TYPOGRAPHY_SCALE,
  iterations = OVERVIEW_TYPOGRAPHY_SEARCH_ITERATIONS,
}: FitOverviewTypographyInput): OverviewTypographyFitResult {
  const min = normalizeScale(minScale, OVERVIEW_MIN_TYPOGRAPHY_SCALE)
  const max = Math.max(min, normalizeScale(maxScale, OVERVIEW_MAX_TYPOGRAPHY_SCALE))
  const minMeasurement = measure(min)

  if (!minMeasurement.fits) {
    return {
      scale: min,
      lowDetailKeys: minMeasurement.overflowingKeys,
      overflowRatio: minMeasurement.overflowRatio,
    }
  }

  let low = min
  let high = max
  let probe = Math.max(1, min)
  let probeMeasurement = measure(probe)

  if (probeMeasurement.fits) {
    low = probe
    while (low < max) {
      probe = Math.min(max, low * 2)
      probeMeasurement = measure(probe)
      if (!probeMeasurement.fits) {
        high = probe
        break
      }
      low = probe
      if (probe === max) {
        return {
          scale: max,
          lowDetailKeys: [],
          overflowRatio: probeMeasurement.overflowRatio,
        }
      }
    }
  } else {
    high = probe
  }

  let lastFit = measure(low)
  for (let i = 0; i < iterations; i += 1) {
    const mid = (low + high) / 2
    const measurement = measure(mid)
    if (measurement.fits) {
      low = mid
      lastFit = measurement
    } else {
      high = mid
    }
  }

  return {
    scale: low,
    lowDetailKeys: [],
    overflowRatio: lastFit.overflowRatio,
  }
}
