export type SegmentationView = "reader" | "overview"

export const VIEW_PARAM = "view"
export const VIEW_OVERVIEW: SegmentationView = "overview"
export const VIEW_READER: SegmentationView = "reader"

export function parseView(value: string | undefined | null): SegmentationView {
  return value === VIEW_OVERVIEW ? VIEW_OVERVIEW : VIEW_READER
}
