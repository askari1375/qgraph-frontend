import type { Tag } from "@/services/segmentation"

import { TagChip } from "./tag-chip"

export function SegmentTagChip({ tag }: { tag: Tag }) {
  return <TagChip tag={tag} />
}
