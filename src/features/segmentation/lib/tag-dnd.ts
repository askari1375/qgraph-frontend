import type { Tag } from "@/services/segmentation"

/**
 * Shared drag-and-drop identifiers and payload shapes for assigning tags in the
 * editor. Two flavors of draggable: palette chips (assign onto a segment) and a
 * segment's own chips (reorder within that segment).
 */
export type PaletteDragData = { kind: "palette-tag"; tag: Tag }
export type SegmentTagDragData = {
  kind: "segment-tag"
  segmentIndex: number
  tagIndex: number
  tag: Tag
}
export type SegmentDropData = { kind: "segment"; segmentIndex: number }

export type TagDragData = PaletteDragData | SegmentTagDragData
export type TagDropData = SegmentDropData | SegmentTagDragData

export const paletteDraggableId = (tagPublicId: string) =>
  `palette:${tagPublicId}`
export const segmentDroppableId = (segmentIndex: number) =>
  `segment-drop:${segmentIndex}`
export const segmentTagSortableId = (segmentIndex: number, tagPublicId: string) =>
  `seg:${segmentIndex}:tag:${tagPublicId}`

/** Resolve the segment a drop landed on, whether over the zone or one of its chips. */
export function resolveSegmentIndex(data: TagDropData | undefined): number | null {
  if (!data) return null
  if (data.kind === "segment") return data.segmentIndex
  if (data.kind === "segment-tag") return data.segmentIndex
  return null
}
