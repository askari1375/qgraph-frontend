import { apiClient } from "@/lib/api"

import { SEGMENTATION_PATHS } from "./paths"
import type {
  Paginated,
  SavePersonalSnapshotPayload,
  SegmentationVersion,
  Workspace,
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

export async function getMyWorkspace(): Promise<Workspace> {
  const res = await apiClient.get<Workspace>(SEGMENTATION_PATHS.myWorkspace)
  return res.data
}

export async function activateSegmentationVersion(
  publicId: string
): Promise<SegmentationVersion> {
  const res = await apiClient.post<SegmentationVersion>(
    SEGMENTATION_PATHS.activateVersion(publicId)
  )
  return res.data
}

export async function setSegmentationVersionStatus(
  publicId: string,
  status: "draft" | "archived"
): Promise<SegmentationVersion> {
  const res = await apiClient.patch<SegmentationVersion>(
    SEGMENTATION_PATHS.updateVersion(publicId),
    { status }
  )
  return res.data
}

export async function renameSegmentationVersion(
  publicId: string,
  title: string
): Promise<SegmentationVersion> {
  const res = await apiClient.patch<SegmentationVersion>(
    SEGMENTATION_PATHS.updateVersion(publicId),
    { title }
  )
  return res.data
}

export async function deleteSegmentationVersion(
  publicId: string
): Promise<void> {
  await apiClient.delete(SEGMENTATION_PATHS.updateVersion(publicId))
}

export async function listMyVersionsForSurah(
  surahNumber: number
): Promise<SegmentationVersion[]> {
  const workspace = await getMyWorkspace()
  const res = await apiClient.get<Paginated<SegmentationVersion>>(
    SEGMENTATION_PATHS.ownerWorkspaceVersions(workspace.slug),
    {
      params: {
        surah_number: surahNumber,
        page_size: 200,
        ordering: "-updated_at",
      },
    }
  )
  return res.data.results
}
