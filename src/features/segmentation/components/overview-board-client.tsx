"use client"

import { useTranslations } from "next-intl"

import type { SegmentBlock } from "../lib/group-segments"
import {
  getOverviewBlockKey,
  getOverviewBlockRangeLabel,
  makeArabicOverviewContent,
  type OverviewBlockContent,
} from "../lib/overview-content"
import type { SolverOutput } from "../lib/overview-solver"
import { pickSegmentColor } from "../lib/pick-segment-color"

import { OverviewCard } from "./overview-card"

export const OVERVIEW_COLUMN_GAP_PX = 12
export const OVERVIEW_BLOCK_GAP_PX = 12

function blockColor(block: SegmentBlock): string | null {
  return block.kind === "segment" ? pickSegmentColor(block.segment) : null
}

export function OverviewBoardClient({
  blocks,
  layout,
  boardWidth,
  boardHeight,
  contents,
  lowDetailKeys = [],
}: {
  blocks: SegmentBlock[]
  layout: SolverOutput
  boardWidth: number
  boardHeight: number
  contents?: readonly OverviewBlockContent[]
  lowDetailKeys?: readonly string[]
}) {
  const t = useTranslations("segmentation.overview")
  const gapLabel = t("gapBlockLabel")
  const lowDetail = new Set(lowDetailKeys)
  const availableColumnWidth = Math.max(
    0,
    boardWidth - OVERVIEW_COLUMN_GAP_PX * Math.max(0, layout.columnCount - 1)
  )

  return (
    <div
      dir="rtl"
      lang="ar"
      aria-label={t("boardLabel")}
      data-overview-board
      data-block-count={blocks.length}
      data-column-count={layout.columnCount}
      data-board-width-hint={layout.boardWidthHint}
      className="flex h-full w-full items-stretch"
      style={{ gap: `${OVERVIEW_COLUMN_GAP_PX}px` }}
    >
      {layout.columns.map((col) => (
        <div
          key={col.index}
          data-overview-column
          data-column-index={col.index}
          data-column-weight={col.weight}
          data-column-width-fraction={col.widthFraction.toFixed(4)}
          className="flex h-full min-w-0 flex-col"
          style={{
            gap: `${OVERVIEW_BLOCK_GAP_PX}px`,
            width: `${availableColumnWidth * col.widthFraction}px`,
          }}
        >
          {col.blocks.map((spec) => {
            const block = blocks[spec.segmentIndex]
            const range = getOverviewBlockRangeLabel(block)
            const isSegment = block.kind === "segment"
            const key = getOverviewBlockKey(block, spec.segmentIndex)
            const availableBlockHeight = Math.max(
              0,
              boardHeight -
                OVERVIEW_BLOCK_GAP_PX * Math.max(0, col.blocks.length - 1)
            )
            return (
              <OverviewCard
                key={key}
                cardKey={key}
                color={blockColor(block)}
                content={
                  contents?.[spec.segmentIndex] ??
                  makeArabicOverviewContent(block.ayahs)
                }
                heightPx={availableBlockHeight * spec.heightFraction}
                heightFraction={spec.heightFraction}
                lowDetail={lowDetail.has(key)}
                rangeLabel={range}
                ariaLabel={
                  isSegment
                    ? range
                      ? `Ayahs ${range}`
                      : "Segment"
                    : range
                      ? `${gapLabel} (${range})`
                      : gapLabel
                }
              />
            )
          })}
        </div>
      ))}
    </div>
  )
}
