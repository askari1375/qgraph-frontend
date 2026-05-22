"use client"

import { forwardRef, type CSSProperties, type ReactNode } from "react"

import { hexToSegmentColors } from "@/lib/color"
import { cn } from "@/lib/utils"
import type { Tag } from "@/services/segmentation"

export const TAG_CHIP_BASE =
  "inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-muted/40 px-2.5 py-0.5 text-[0.7rem] font-medium tracking-tight text-foreground/80"

type TagChipProps = {
  tag: Tag
  className?: string
  style?: CSSProperties
  leading?: ReactNode
  trailing?: ReactNode
} & Omit<React.HTMLAttributes<HTMLSpanElement>, "color">

/**
 * Tinted pill for a tag. Single source of the OKLCH tint treatment shared by
 * the read view, the editor's draggable palette, and assigned-tag chips. The
 * `--seg-*` vars + data attributes are consumed by globals.css per theme.
 */
export const TagChip = forwardRef<HTMLSpanElement, TagChipProps>(function TagChip(
  { tag, className, style, leading, trailing, ...rest },
  ref
) {
  const palette = hexToSegmentColors(tag.color)
  const tinted = palette !== null
  const mergedStyle: CSSProperties | undefined = palette
    ? ({
        "--seg-tint-light": palette.tintLight,
        "--seg-tint-dark": palette.tintDark,
        "--seg-border-light": palette.borderLight,
        "--seg-border-dark": palette.borderDark,
        ...style,
      } as CSSProperties)
    : style

  return (
    <span
      ref={ref}
      data-segment-card
      data-tinted={tinted ? "" : undefined}
      style={mergedStyle}
      className={cn(TAG_CHIP_BASE, className)}
      {...rest}
    >
      {leading}
      <span className="truncate">{tag.name}</span>
      {trailing}
    </span>
  )
})
