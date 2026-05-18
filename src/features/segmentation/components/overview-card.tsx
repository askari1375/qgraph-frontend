import { Fragment, type CSSProperties } from "react"

import { toArabicDigits } from "@/features/quran/lib/format"
import { hexToSegmentColors } from "@/lib/color"
import { cn } from "@/lib/utils"

import type { OverviewBlockContent } from "../lib/overview-content"

export type OverviewCardProps = {
  color: string | null
  content: OverviewBlockContent
  ariaLabel: string
  cardKey?: string
  heightPx?: number
  heightFraction?: number
  lowDetail?: boolean
  rangeLabel?: string
}

export function OverviewCard({
  color,
  content,
  ariaLabel,
  cardKey,
  heightPx,
  heightFraction,
  lowDetail = false,
  rangeLabel,
}: OverviewCardProps) {
  const palette = hexToSegmentColors(color)
  const tinted = palette !== null
  const showRangeOnly = lowDetail && content.kind === "ayahs"
  const contentFontSize =
    content.kind === "ayahs"
      ? "calc(clamp(0.95rem, 0.9rem + 0.14vw, 1rem) * var(--overview-content-scale))"
      : "calc(clamp(0.82rem, 0.74rem + 0.22vw, 0.9rem) * var(--overview-content-scale))"

  const style = {
    ...(heightPx !== undefined ? { height: `${heightPx}px` } : {}),
    ...(palette
      ? {
          "--seg-tint-light": palette.tintLight,
          "--seg-tint-dark": palette.tintDark,
          "--seg-border-light": palette.borderLight,
          "--seg-border-dark": palette.borderDark,
        }
      : {}),
  } as CSSProperties

  return (
    <article
      data-overview-card
      data-overview-card-key={cardKey}
      data-height-fraction={
        heightFraction !== undefined ? heightFraction.toFixed(4) : undefined
      }
      data-low-detail={lowDetail ? "" : undefined}
      data-tinted={tinted ? "" : undefined}
      style={style}
      aria-label={ariaLabel}
      className={cn(
        "break-inside-avoid overflow-hidden rounded-xl border px-3 py-2.5 md:px-4 md:py-3",
        // tinted variant uses the same OKLCH palette pattern as SegmentCard
        "data-[tinted]:bg-[var(--seg-tint-light)] data-[tinted]:border-[var(--seg-border-light)]/70",
        "dark:data-[tinted]:bg-[var(--seg-tint-dark)] dark:data-[tinted]:border-[var(--seg-border-dark)]/40",
        // gap variant: neutral, dashed
        "not-data-[tinted]:border-dashed not-data-[tinted]:border-border/50 not-data-[tinted]:bg-muted/20"
      )}
    >
      <div className="flex min-h-full items-center">
        <p
          dir={showRangeOnly ? "auto" : content.dir}
          lang={showRangeOnly ? undefined : content.lang}
          style={{ fontSize: contentFontSize }}
          className={cn(
            "w-full text-foreground break-words",
            content.kind === "ayahs"
              ? [
                  "font-[family-name:var(--font-arabic)] leading-[2.05] md:leading-[2.1]",
                ]
              : [
                  "whitespace-pre-line leading-relaxed",
                ],
            lowDetail ? "text-foreground/80" : "",
            showRangeOnly ? "text-center" : ""
          )}
        >
          {showRangeOnly ? (
            <span>{rangeLabel ? `۝ ${rangeLabel}` : ariaLabel}</span>
          ) : content.kind === "ayahs" ? (
            content.ayahs.map((ayah, idx) => (
              <Fragment key={ayah.number_global}>
                {idx > 0 ? " " : null}
                <span>{ayah.text_ar}</span>
                <span
                  aria-hidden
                  className="mx-1 inline-flex select-none items-center text-foreground/65"
                >
                  {"۝"}
                  {toArabicDigits(ayah.number_in_surah)}
                </span>
              </Fragment>
            ))
          ) : (
            content.text
          )}
        </p>
      </div>
    </article>
  )
}
