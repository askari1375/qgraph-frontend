import type { SegmentWithTags, Tag } from "@/services/segmentation"

/**
 * Single source of truth for which tag a segment takes its color from: the
 * first assigned tag that carries a color. Order is meaningful — the editor
 * lets users reorder a segment's tags to choose the primary one.
 */
export function pickPrimaryTag(tags: Tag[]): Tag | null {
  return tags.find((t) => t.color) ?? null
}

export function pickTagsColor(tags: Tag[]): string | null {
  return pickPrimaryTag(tags)?.color ?? null
}

export function pickSegmentColor(segment: SegmentWithTags): string | null {
  return pickTagsColor(segment.tags)
}
