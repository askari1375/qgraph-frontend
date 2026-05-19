import { apiClient } from "@/lib/api"

import { SEGMENTATION_PATHS } from "./paths"
import type {
  SavePersonalSnapshotPayload,
  SegmentationVersion,
} from "./types"

export async function savePersonalSnapshot(
  payload: SavePersonalSnapshotPayload
): Promise<SegmentationVersion> {
  const res = await apiClient.post<SegmentationVersion>(
    SEGMENTATION_PATHS.savePersonalSnapshot,
    payload
  )
  return res.data
}
