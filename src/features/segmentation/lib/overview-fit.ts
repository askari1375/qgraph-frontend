export const OVERVIEW_MAX_AREA_MULTIPLIER = 3
export const OVERVIEW_MIN_CONTENT_SCALE = 0.82
export const OVERVIEW_OVERFLOW_TOLERANCE = 1.04
export const OVERVIEW_AREA_GROWTH_PAD = 1.08
export const OVERVIEW_FIT_PADDING_PX = 28

export type OverviewFitState = {
  areaMultiplier: number
  contentScale: number
  lowDetailKeys: string[]
}

export type OverviewOverflowMeasurement = {
  key: string
  overflowRatio: number
}

export type OverviewFitScaleInput = {
  viewportWidth: number
  viewportHeight: number
  boardWidth: number
  boardHeight: number
  padding?: number
}

function sameKeys(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false
  return a.every((key, i) => key === b[i])
}

export function getNextOverviewFitState(
  current: OverviewFitState,
  measurements: ReadonlyArray<OverviewOverflowMeasurement>
): OverviewFitState {
  const overflowing = measurements
    .filter((m) => m.overflowRatio > OVERVIEW_OVERFLOW_TOLERANCE)
    .sort((a, b) => a.key.localeCompare(b.key))

  if (overflowing.length === 0) return current

  const maxOverflowRatio = Math.max(
    ...overflowing.map((m) => m.overflowRatio)
  )

  if (current.areaMultiplier < OVERVIEW_MAX_AREA_MULTIPLIER - 0.01) {
    const nextAreaMultiplier = Math.min(
      OVERVIEW_MAX_AREA_MULTIPLIER,
      current.areaMultiplier *
        maxOverflowRatio *
        maxOverflowRatio *
        OVERVIEW_AREA_GROWTH_PAD
    )
    if (nextAreaMultiplier > current.areaMultiplier + 0.01) {
      return {
        areaMultiplier: nextAreaMultiplier,
        contentScale: current.contentScale,
        lowDetailKeys: [],
      }
    }
  }

  if (current.contentScale > OVERVIEW_MIN_CONTENT_SCALE + 0.005) {
    const nextContentScale = Math.max(
      OVERVIEW_MIN_CONTENT_SCALE,
      current.contentScale / (maxOverflowRatio * 1.02)
    )
    if (nextContentScale < current.contentScale - 0.005) {
      return {
        areaMultiplier: current.areaMultiplier,
        contentScale: nextContentScale,
        lowDetailKeys: [],
      }
    }
  }

  const lowDetailKeys = [...new Set(overflowing.map((m) => m.key))]
  if (!sameKeys(current.lowDetailKeys, lowDetailKeys)) {
    return {
      ...current,
      lowDetailKeys,
    }
  }

  return current
}

export function getOverviewFitScale({
  viewportWidth,
  viewportHeight,
  boardWidth,
  boardHeight,
  padding = OVERVIEW_FIT_PADDING_PX,
}: OverviewFitScaleInput): number {
  if (
    viewportWidth <= 0 ||
    viewportHeight <= 0 ||
    boardWidth <= 0 ||
    boardHeight <= 0
  ) {
    return 1
  }

  const inset = Math.max(0, padding)
  const availableWidth = Math.max(1, viewportWidth - inset * 2)
  const availableHeight = Math.max(1, viewportHeight - inset * 2)
  return Math.min(1, availableWidth / boardWidth, availableHeight / boardHeight)
}
