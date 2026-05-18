/**
 * Centralized solver for the whole-surah Overview layout.
 *
 * Given an ordered list of segments (one weight per segment, today derived from
 * character count) and the viewport's aspect ratio, this module decides:
 *   - how many columns K to use
 *   - which consecutive segments belong to which column
 *   - what fraction of the board width each column should occupy
 *   - a recommended absolute board width that targets the viewport aspect
 *
 * The renderer is free to ignore boardWidthHint and use width fractions only;
 * the hint exists so the viewport can size its transformed surface in a way
 * that "fits" the viewport at initial scale.
 *
 * Dynamic-programming objective:
 *   minimize  sum_{j=1..K} (S_j - T)^2,    T = A / K
 *   subject to: consecutive grouping, original order preserved, every group
 *               non-empty.
 *
 * Complexity is O(K^2 * n^2) across candidate K values. With n <= ~100
 * segments and K <= 7, this runs in microseconds and can be re-run on every
 * resize without throttling.
 */

export type SolverSegmentInput = {
  publicId: string
  charCount: number
  // Future-friendly: smarter solvers may consume these without changing the
  // public interface.
  measuredHeight?: number
  tokenCount?: number
}

export type SolverInput = {
  segments: ReadonlyArray<SolverSegmentInput>
  aspectRatio: number
  areaMultiplier?: number
}

export type SolverBlock = {
  segmentIndex: number
  heightFraction: number
  weight: number
}

export type SolverColumn = {
  index: number
  segmentIndices: ReadonlyArray<number>
  blocks: ReadonlyArray<SolverBlock>
  widthFraction: number
  weight: number
}

export type SolverOutput = {
  columnCount: number
  columns: ReadonlyArray<SolverColumn>
  boardWidthHint: number
  boardHeightHint: number
}

// Aspect-ratio buckets mapped to a max column count. The solver treats this as
// an upper bound, then evaluates candidate K values to avoid very narrow
// columns.
const ASPECT_BUCKETS: ReadonlyArray<{ maxAspect: number; maxK: number }> = [
  { maxAspect: 0.7, maxK: 1 },
  { maxAspect: 1.0, maxK: 2 },
  { maxAspect: 1.5, maxK: 3 },
  { maxAspect: 2.0, maxK: 5 },
  { maxAspect: Number.POSITIVE_INFINITY, maxK: 7 },
]

// Heuristic: rendered text area per character at the OverviewCard's font /
// line-height (md:text-base leading-[2.1], Amiri Arabic).
export const TEXT_AREA_PER_CHAR_PX2 = 330

// Fixed card chrome estimate (padding, border, minimum breathing room). This is
// deliberately separate from text area so many short cards are not treated as
// cheaper than one long card with the same total character count.
export const CARD_CHROME_AREA_PX2 = 100000

const MIN_ABSOLUTE_COLUMN_WIDTH_FRACTION = 0.12
const MIN_RELATIVE_COLUMN_WIDTH_FACTOR = 0.55
const EXTRA_COLUMN_PREFERENCE = 0.03
const MOBILE_PORTRAIT_MAX_ASPECT = 0.7
const MOBILE_TWO_COLUMN_CHAR_THRESHOLD = 2500

/**
 * Effective area weight for a single segment, used by the DP and the board
 * size hint. The DP only depends on the *relative* weights, so any monotone
 * non-decreasing function of `charCount` is valid.
 *
 * Default model (single linear piece + fixed chrome):
 *
 *   weight = chars * TEXT_AREA_PER_CHAR_PX2 + CARD_CHROME_AREA_PX2
 *
 * Why the fixed chrome term: short segments still need a minimum amount of
 * board area to render readably, otherwise the global typography scale ends
 * up being capped by one tiny card. A larger chrome ⇒ more uniform card
 * areas (less proportional to text length); a smaller chrome ⇒ areas more
 * proportional to text length but tiny cards risk constraining the font fit.
 *
 * To switch to a piecewise / saturating model, just edit this function. For
 * example, more breathing room for tiny segments and a flatter slope for
 * very long ones:
 *
 *     if (chars < 200)  return CARD_CHROME_AREA_PX2 + chars * 500
 *     if (chars < 1000) return CARD_CHROME_AREA_PX2 + 100000 + (chars - 200) * 330
 *     return            CARD_CHROME_AREA_PX2 + 100000 + 264000 + (chars - 1000) * 200
 *
 * (Make sure the pieces are continuous at the breakpoints so the DP's cost
 * function stays well-behaved.)
 */
export function computeSegmentAreaWeight(charCount: number): number {
  const chars = Math.max(1, Math.floor(charCount))
  return chars * TEXT_AREA_PER_CHAR_PX2 + CARD_CHROME_AREA_PX2
}

function maxKForAspect(aspectRatio: number): number {
  // Treat invalid aspects (NaN, <=0, +Inf interpreted as ultrawide) by falling
  // back to a square-ish bucket.
  const finite =
    Number.isFinite(aspectRatio) && aspectRatio > 0 ? aspectRatio : 1.5
  for (const bucket of ASPECT_BUCKETS) {
    if (finite < bucket.maxAspect) return bucket.maxK
  }
  return ASPECT_BUCKETS[ASPECT_BUCKETS.length - 1].maxK
}

function maxCandidateKForInput({
  aspectRatio,
  segments,
}: {
  aspectRatio: number
  segments: ReadonlyArray<SolverSegmentInput>
}): number {
  const finiteAspect =
    Number.isFinite(aspectRatio) && aspectRatio > 0 ? aspectRatio : 1.5
  const totalCharCount = segments.reduce(
    (sum, segment) => sum + Math.max(0, Math.floor(segment.charCount)),
    0
  )
  const aspectMaxK = maxKForAspect(finiteAspect)
  const contentMaxK =
    finiteAspect < MOBILE_PORTRAIT_MAX_ASPECT &&
    totalCharCount >= MOBILE_TWO_COLUMN_CHAR_THRESHOLD
      ? Math.max(aspectMaxK, 2)
      : aspectMaxK
  return Math.min(contentMaxK, segments.length)
}

type DpResult = {
  cuts: number[] // inclusive-start boundaries [0, c1, c2, ..., n]
  cost: number
}

type LayoutCandidate = {
  k: number
  columns: SolverColumn[]
  score: number
  valid: boolean
}

/**
 * Solves: split weights into k consecutive non-empty groups, minimizing
 * sum_j (S_j - T)^2 where T = total / k. Returns the boundaries.
 *
 * boundaries are [0, b1, b2, ..., n] with k+1 entries; group j is the slice
 * weights[boundaries[j] .. boundaries[j+1]).
 */
function solveDp(weights: ReadonlyArray<number>, k: number): DpResult {
  const n = weights.length

  // Prefix sums: prefix[i] = sum of weights[0..i-1].
  const prefix = new Array<number>(n + 1)
  prefix[0] = 0
  for (let i = 0; i < n; i++) prefix[i + 1] = prefix[i] + weights[i]

  const total = prefix[n]
  const target = total / k

  // dp[c][i] = minimum cost for splitting the first i weights into exactly c
  // groups. parent[c][i] = previous cut (start of the cth group).
  const INF = Number.POSITIVE_INFINITY
  const dp: number[][] = Array.from({ length: k + 1 }, () =>
    new Array<number>(n + 1).fill(INF)
  )
  const parent: number[][] = Array.from({ length: k + 1 }, () =>
    new Array<number>(n + 1).fill(-1)
  )
  dp[0][0] = 0

  for (let columns = 1; columns <= k; columns++) {
    for (let end = columns; end <= n; end++) {
      // The cth group is weights[previousCut .. end). It must be non-empty,
      // so previousCut < end. The previous (c-1) groups need at least c-1
      // segments, so previousCut >= c-1.
      for (let previousCut = columns - 1; previousCut < end; previousCut++) {
        const prev = dp[columns - 1][previousCut]
        if (prev === INF) continue
        const groupWeight = prefix[end] - prefix[previousCut]
        const deviation = groupWeight - target
        const score = prev + deviation * deviation
        if (score < dp[columns][end]) {
          dp[columns][end] = score
          parent[columns][end] = previousCut
        }
      }
    }
  }

  // Reconstruct cuts.
  const cuts = new Array<number>(k + 1)
  cuts[k] = n
  let end = n
  for (let columns = k; columns >= 1; columns--) {
    const prev = parent[columns][end]
    cuts[columns - 1] = prev
    end = prev
  }
  return { cuts, cost: dp[k][n] }
}

function buildColumnsFromCuts({
  cuts,
  k,
  totalWeight,
  weights,
}: {
  cuts: ReadonlyArray<number>
  k: number
  totalWeight: number
  weights: ReadonlyArray<number>
}): SolverColumn[] {
  const columns: SolverColumn[] = []
  for (let j = 0; j < k; j++) {
    const start = cuts[j]
    const end = cuts[j + 1]
    const segmentIndices: number[] = []
    const blocks: SolverBlock[] = []
    let weight = 0
    for (let i = start; i < end; i++) {
      segmentIndices.push(i)
      weight += weights[i]
    }
    for (const segmentIndex of segmentIndices) {
      blocks.push({
        segmentIndex,
        heightFraction: weights[segmentIndex] / weight,
        weight: weights[segmentIndex],
      })
    }
    columns.push({
      index: j,
      segmentIndices,
      blocks,
      widthFraction: weight / totalWeight,
      weight,
    })
  }
  return columns
}

function minimumColumnWidthFraction(k: number): number {
  return Math.max(
    MIN_ABSOLUTE_COLUMN_WIDTH_FRACTION,
    MIN_RELATIVE_COLUMN_WIDTH_FACTOR / k
  )
}

function normalizedWidthVariance(
  columns: ReadonlyArray<SolverColumn>,
  k: number
): number {
  const ideal = 1 / k
  return (
    columns.reduce((sum, column) => {
      const normalizedDeviation = (column.widthFraction - ideal) / ideal
      return sum + normalizedDeviation * normalizedDeviation
    }, 0) / k
  )
}

function makeLayoutCandidate({
  k,
  maxCandidateK,
  totalWeight,
  weights,
}: {
  k: number
  maxCandidateK: number
  totalWeight: number
  weights: ReadonlyArray<number>
}): LayoutCandidate {
  const { cuts } = solveDp(weights, k)
  const columns = buildColumnsFromCuts({ cuts, k, totalWeight, weights })
  const minWidth = minimumColumnWidthFraction(k)
  const valid =
    k === 1 || columns.every((column) => column.widthFraction >= minWidth)
  const score =
    normalizedWidthVariance(columns, k) +
    EXTRA_COLUMN_PREFERENCE * (maxCandidateK - k)

  return {
    k,
    columns,
    score,
    valid,
  }
}

function chooseLayoutCandidate({
  maxCandidateK,
  totalWeight,
  weights,
}: {
  maxCandidateK: number
  totalWeight: number
  weights: ReadonlyArray<number>
}): LayoutCandidate {
  const candidates: LayoutCandidate[] = []
  for (let k = 1; k <= maxCandidateK; k++) {
    candidates.push(
      makeLayoutCandidate({ k, maxCandidateK, totalWeight, weights })
    )
  }

  const validMultiColumnCandidates = candidates.filter(
    (candidate) => candidate.k > 1 && candidate.valid
  )
  const pool =
    validMultiColumnCandidates.length > 0
      ? validMultiColumnCandidates
      : candidates.filter((candidate) => candidate.k === 1)

  return pool.reduce((best, candidate) => {
    if (candidate.score < best.score) return candidate
    if (candidate.score === best.score && candidate.k > best.k) return candidate
    return best
  })
}

export function planOverviewLayout(input: SolverInput): SolverOutput {
  const { segments, aspectRatio } = input
  const n = segments.length
  if (n === 0) {
    throw new Error("planOverviewLayout: segments must be non-empty")
  }

  const maxCandidateK = maxCandidateKForInput({ aspectRatio, segments })

  const areaMultiplier =
    Number.isFinite(input.areaMultiplier) && (input.areaMultiplier ?? 1) > 0
      ? input.areaMultiplier ?? 1
      : 1
  const weights = segments.map((s) => computeSegmentAreaWeight(s.charCount))
  const totalWeight = weights.reduce((sum, w) => sum + w, 0)
  const chosen = chooseLayoutCandidate({
    maxCandidateK,
    totalWeight,
    weights,
  })

  // boardWidthHint targets the viewport aspect under an area model:
  //   total content area ≈ total effective area × areaMultiplier
  //   board_w × board_h ≈ that area
  //   board_w / board_h = aspect
  // ⇒ board_w = sqrt(aspect × totalArea)
  //   board_h = totalArea / board_w = sqrt(totalArea / aspect)
  const finiteAspect =
    Number.isFinite(aspectRatio) && aspectRatio > 0 ? aspectRatio : 1.5
  const totalContentArea = totalWeight * areaMultiplier
  const boardWidthHint = Math.round(
    Math.sqrt(finiteAspect * totalContentArea)
  )
  const boardHeightHint = Math.round(totalContentArea / boardWidthHint)

  return {
    columnCount: chosen.k,
    columns: chosen.columns,
    boardWidthHint,
    boardHeightHint,
  }
}
