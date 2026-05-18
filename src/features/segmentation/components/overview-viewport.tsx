"use client"

import { MaximizeIcon, MinusIcon, PlusIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react"
import {
  TransformComponent,
  TransformWrapper,
  useControls,
  type ReactZoomPanPinchContentRef,
} from "react-zoom-pan-pinch"

import { cn } from "@/lib/utils"

import type { SegmentBlock } from "../lib/group-segments"
import {
  makeArabicOverviewContent,
  type OverviewBlockContent,
} from "../lib/overview-content"
import {
  getNextOverviewFitState,
  getOverviewFitScale,
  OVERVIEW_FIT_PADDING_PX,
  type OverviewFitState,
  type OverviewOverflowMeasurement,
} from "../lib/overview-fit"
import { planOverviewLayout } from "../lib/overview-solver"
import {
  fitOverviewTypography,
  OVERVIEW_MAX_TYPOGRAPHY_SCALE,
  OVERVIEW_MIN_TYPOGRAPHY_SCALE,
  OVERVIEW_TYPOGRAPHY_OVERFLOW_TOLERANCE,
  type OverviewTypographyFitResult,
} from "../lib/overview-typography-fit"

import { OverviewBoardClient } from "./overview-board-client"

const MIN_SCALE = 0.1
const MAX_SCALE = 4
const ZOOM_STEP = 0.2
const ANIMATION_MS = 180
// Floor for column width — keeps very short surahs from getting unreadable.
const MIN_COL_WIDTH_PX = 200
const INITIAL_FIT_STATE: OverviewFitState = {
  areaMultiplier: 1,
  contentScale: 1,
  lowDetailKeys: [],
}

function collectOverflowMeasurements(
  root: HTMLElement
): OverviewOverflowMeasurement[] {
  const cards = Array.from(
    root.querySelectorAll<HTMLElement>("[data-overview-card]")
  )
  return cards.map((card, i) => {
    const key = card.dataset.overviewCardKey ?? `card-${i}`
    const widthRatio = card.scrollWidth / Math.max(1, card.clientWidth)
    const heightRatio = card.scrollHeight / Math.max(1, card.clientHeight)
    return {
      key,
      overflowRatio: Math.max(widthRatio, heightRatio),
    }
  })
}

function toTypographyMeasurement(
  measurements: OverviewOverflowMeasurement[]
) {
  const overflowing = measurements
    .filter((m) => m.overflowRatio > OVERVIEW_TYPOGRAPHY_OVERFLOW_TOLERANCE)
    .sort((a, b) => a.key.localeCompare(b.key))
  return {
    fits: overflowing.length === 0,
    overflowRatio: Math.max(1, ...measurements.map((m) => m.overflowRatio)),
    overflowingKeys: overflowing.map((m) => m.key),
  }
}

function typographyBoundsForContent(
  contentFitKey: string
): { minScale: number; maxScale: number } {
  if (contentFitKey.startsWith("translation")) {
    return { minScale: 0.5, maxScale: 3.8 }
  }
  if (contentFitKey === "summary") {
    return { minScale: 0.6, maxScale: 4.2 }
  }
  if (contentFitKey === "title") {
    return { minScale: 0.7, maxScale: 4.8 }
  }
  return {
    minScale: OVERVIEW_MIN_TYPOGRAPHY_SCALE,
    maxScale: OVERVIEW_MAX_TYPOGRAPHY_SCALE,
  }
}

function ViewportControls({ fitScale }: { fitScale: number }) {
  const t = useTranslations("segmentation.overview")
  const { zoomIn, zoomOut, centerView } = useControls()

  const buttonClass = cn(
    "inline-flex size-9 items-center justify-center rounded-full",
    "border border-border/60 bg-background/85 text-foreground shadow-sm backdrop-blur",
    "transition-colors hover:bg-background hover:text-foreground",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1"
  )

  return (
    <div
      data-overview-controls
      className="pointer-events-none absolute bottom-3 end-3 z-10 flex items-center gap-1.5 opacity-80 transition-opacity hover:opacity-100 focus-within:opacity-100"
    >
      <button
        type="button"
        aria-label={t("zoomOut")}
        title={t("zoomOut")}
        onClick={() => zoomOut(ZOOM_STEP, ANIMATION_MS)}
        className={cn(buttonClass, "pointer-events-auto")}
      >
        <MinusIcon aria-hidden className="size-4" />
      </button>
      <button
        type="button"
        aria-label={t("resetZoom")}
        title={t("resetZoom")}
        onClick={() => centerView(fitScale, ANIMATION_MS)}
        className={cn(buttonClass, "pointer-events-auto")}
      >
        <MaximizeIcon aria-hidden className="size-4" />
      </button>
      <button
        type="button"
        aria-label={t("zoomIn")}
        title={t("zoomIn")}
        onClick={() => zoomIn(ZOOM_STEP, ANIMATION_MS)}
        className={cn(buttonClass, "pointer-events-auto")}
      >
        <PlusIcon aria-hidden className="size-4" />
      </button>
    </div>
  )
}

export function OverviewViewport({
  blocks,
  contents,
  contentFitKey = "text",
  contentReady = true,
}: {
  blocks: SegmentBlock[]
  contents?: readonly OverviewBlockContent[]
  contentFitKey?: string
  contentReady?: boolean
}) {
  const t = useTranslations("segmentation.overview")
  const wrapperRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const apiRef = useRef<ReactZoomPanPinchContentRef | null>(null)
  const [size, setSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 })
  const [fitState, setFitState] =
    useState<OverviewFitState>(INITIAL_FIT_STATE)
  const [geometrySettled, setGeometrySettled] = useState(false)
  const [typographyFits, setTypographyFits] = useState<
    Record<string, OverviewTypographyFitResult>
  >({})

  useEffect(() => {
    const el = wrapperRef.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setSize((prev) =>
        prev.w === width && prev.h === height ? prev : { w: width, h: height }
      )
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const aspectRatio = size.h > 0 ? size.w / size.h : 1.5
  const finiteAspect =
    Number.isFinite(aspectRatio) && aspectRatio > 0 ? aspectRatio : 1.5

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      setFitState(INITIAL_FIT_STATE)
      setGeometrySettled(false)
      setTypographyFits({})
    })
    return () => cancelAnimationFrame(id)
  }, [blocks, finiteAspect])

  const layout = useMemo(() => {
    if (blocks.length === 0 || size.w <= 0 || size.h <= 0) return null
    return planOverviewLayout({
      aspectRatio,
      areaMultiplier: fitState.areaMultiplier,
      segments: blocks.map((block, i) => ({
        publicId:
          block.kind === "segment"
            ? `seg-${block.segment.public_id}`
            : `gap-${i}-${block.ayahs[0]?.number_global ?? "x"}`,
        charCount: block.ayahs.reduce(
          (sum, a) => sum + (a.text_ar?.length ?? 0),
          0
        ),
      })),
    })
  }, [blocks, aspectRatio, fitState.areaMultiplier, size.w, size.h])

  // Board's logical width: the solver's hint, with a floor so very short surahs
  // don't end up with unreadably narrow columns. We do NOT clamp to viewport_w
  // — letting the hint stay smaller than viewport for short surahs (board
  // centered, scale 1) and larger for long surahs (board overflows, fit-scale
  // shrinks it). The previous max(hint, viewport_w) clamp was what re-created
  // the "tall vertical strip" bug for long surahs when the hint was small.
  const boardWidth = layout
    ? Math.max(layout.boardWidthHint, layout.columnCount * MIN_COL_WIDTH_PX)
    : Math.round(size.w)
  const boardHeight = layout
    ? Math.max(layout.boardHeightHint, Math.round(boardWidth / finiteAspect), 100)
    : Math.round(size.h)

  // Fit-to-screen scale that the transform should be set to whenever the
  // layout or viewport changes. Clamped to <= 1 so short surahs aren't zoomed
  // in past their natural size. The safe inset keeps fitted boards clear of the
  // viewport's rounded clipping corners.
  const fitScale =
    layout && size.w > 0 && size.h > 0
      ? getOverviewFitScale({
          viewportWidth: size.w,
          viewportHeight: size.h,
          boardWidth,
          boardHeight,
        })
      : 1

  const typographyCacheKey = [
    contentFitKey,
    boardWidth,
    boardHeight,
    fitState.areaMultiplier.toFixed(3),
    fitState.contentScale.toFixed(3),
  ].join(":")
  const typographyBounds = useMemo(
    () => typographyBoundsForContent(contentFitKey),
    [contentFitKey]
  )
  const typographyFit = geometrySettled
    ? typographyFits[typographyCacheKey]
    : undefined
  const displayContentScale = geometrySettled && contentReady
    ? (typographyFit?.scale ?? fitState.contentScale)
    : fitState.contentScale
  const displayLowDetailKeys = geometrySettled && contentReady
    ? (typographyFit?.lowDetailKeys ?? [])
    : fitState.lowDetailKeys
  const displayContents = useMemo(
    () =>
      contents ??
      blocks.map((block) => makeArabicOverviewContent(block.ayahs)),
    [blocks, contents]
  )

  useEffect(() => {
    // Use centerView with an explicit scale so the board both centers AND fits
    // the viewport. centerView with undefined scale (what we had before) only
    // re-centers; it doesn't change scale, so initialScale=1 stayed forever and
    // big boards spilled off the bottom.
    apiRef.current?.centerView(fitScale, 0)
  }, [aspectRatio, size.w, size.h, layout, boardWidth, boardHeight, fitScale])

  useEffect(() => {
    if (!layout || !contentRef.current || geometrySettled) return
    if (contentFitKey !== "text") return
    const root = contentRef.current
    let cancelled = false
    let raf = 0

    const measure = () => {
      if (cancelled) return
      raf = requestAnimationFrame(() => {
        if (cancelled) return
        const measurements = collectOverflowMeasurements(root)
        // Compute next state synchronously against the closure's fitState so we
        // can both decide what to do AND know whether geometry has settled
        // without depending on React batching the state updater synchronously
        // (React 18+ batches `setState` updaters from rAF callbacks, so any
        // flag set inside the updater is not yet visible to code that runs
        // right after the `setState` call).
        const next = getNextOverviewFitState(fitState, measurements)
        if (next === fitState) {
          setGeometrySettled(true)
        } else {
          setFitState(next)
        }
      })
    }

    if (document.fonts?.ready) {
      document.fonts.ready.then(measure)
    } else {
      measure()
    }

    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
    }
  }, [
    layout,
    boardWidth,
    boardHeight,
    fitState,
    geometrySettled,
    contentFitKey,
  ])

  useLayoutEffect(() => {
    if (!layout || !contentRef.current || !geometrySettled || !contentReady) {
      return
    }
    if (typographyFits[typographyCacheKey]) return
    const root = contentRef.current
    let cancelled = false

    const restoreScale = (previous: string) => {
      if (previous.trim().length > 0) {
        root.style.setProperty("--overview-content-scale", previous)
      } else {
        root.style.removeProperty("--overview-content-scale")
      }
    }

    const measureAtScale = (scale: number) => {
      root.style.setProperty("--overview-content-scale", String(scale))
      return toTypographyMeasurement(collectOverflowMeasurements(root))
    }

    const measure = () => {
      if (cancelled) return
      const previous = root.style.getPropertyValue("--overview-content-scale")
      const next = fitOverviewTypography({
        measure: measureAtScale,
        ...typographyBounds,
      })
      restoreScale(previous)
      setTypographyFits((current) => {
        if (current[typographyCacheKey]) return current
        return { ...current, [typographyCacheKey]: next }
      })
    }

    if (document.fonts && document.fonts.status !== "loaded") {
      document.fonts.ready.then(measure)
    } else {
      measure()
    }

    return () => {
      cancelled = true
    }
  }, [
    layout,
    boardWidth,
    boardHeight,
    geometrySettled,
    typographyFits,
    typographyCacheKey,
    typographyBounds,
    contentFitKey,
    contentReady,
    displayContents,
    fitState.contentScale,
  ])

  const cssVars: CSSProperties = {
    ["--overview-aspect" as string]: aspectRatio.toFixed(3),
    ["--overview-board-width" as string]: `${boardWidth}px`,
  }

  return (
    <div
      ref={wrapperRef}
      role="region"
      aria-label={t("boardLabel")}
      data-overview-viewport
      data-viewport-w={Math.round(size.w)}
      data-viewport-h={Math.round(size.h)}
      data-aspect-ratio={aspectRatio.toFixed(3)}
      data-block-count={blocks.length}
      data-column-count={layout?.columnCount ?? 0}
      data-board-width={boardWidth}
      data-board-height={boardHeight}
      data-board-width-hint={layout?.boardWidthHint ?? 0}
      data-board-height-hint={layout?.boardHeightHint ?? 0}
      data-fit-scale={fitScale.toFixed(3)}
      data-fit-padding={OVERVIEW_FIT_PADDING_PX}
      data-area-multiplier={fitState.areaMultiplier.toFixed(3)}
      data-content-fit-key={contentFitKey}
      data-content-ready={contentReady ? "" : undefined}
      data-geometry-settled={geometrySettled ? "" : undefined}
      data-content-scale={displayContentScale.toFixed(3)}
      style={cssVars}
      className={cn(
        "relative isolate w-full overflow-hidden rounded-3xl border border-border/60 bg-card/30",
        "h-[70svh] md:h-[78svh]",
        "shadow-[inset_0_1px_0_oklch(1_0_0/0.04)]",
        "dark:shadow-[inset_0_1px_0_oklch(1_0_0/0.03)]"
      )}
    >
      <TransformWrapper
        ref={apiRef}
        initialScale={1}
        minScale={MIN_SCALE}
        maxScale={MAX_SCALE}
        centerOnInit
        centerZoomedOut={false}
        limitToBounds={false}
        autoAlignment={{ disabled: true }}
        wheel={{ step: 0.12, activationKeys: ["Control", "Meta"] }}
        panning={{ velocityDisabled: true }}
        pinch={{ step: 5 }}
        doubleClick={{ disabled: false, step: 0.5, mode: "toggle" }}
      >
        <ViewportControls fitScale={fitScale} />
        <TransformComponent
          wrapperClass="!w-full !h-full !cursor-grab active:!cursor-grabbing"
          wrapperProps={{ dir: "ltr" }}
          contentProps={{ dir: "ltr" }}
        >
          <div
            ref={contentRef}
            data-overview-content
            className="overflow-visible"
            style={{
              width: `${boardWidth}px`,
              height: `${boardHeight}px`,
              ["--overview-content-scale" as string]: String(displayContentScale),
            } as CSSProperties}
          >
            {layout ? (
              <OverviewBoardClient
                blocks={blocks}
                layout={layout}
                boardWidth={boardWidth}
                boardHeight={boardHeight}
                contents={displayContents}
                lowDetailKeys={displayLowDetailKeys}
              />
            ) : null}
          </div>
        </TransformComponent>
      </TransformWrapper>
    </div>
  )
}
