import { apiClient } from "@/lib/api"

import { SEGMENTATION_PATHS } from "./paths"
import type {
  Paginated,
  SavePersonalSnapshotPayload,
  SegmentationVersion,
  Workspace,
} from "./types"

/**
 * @deprecated Use `createWorkspaceSnapshot(slug, payload)` from
 * `./workspaces` instead. The workspace-aware save endpoint takes the
 * destination workspace from the route and accepts either
 * `base_version_public_id` or `surah_number`. This default-workspace-only
 * function will be removed once the workspace-aware migration completes.
 */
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

/**
 * @deprecated Use `listWorkspaceVersions(slug, { surah_number })` from
 * `./workspaces` once the caller knows the workspace slug from the route.
 * This default-workspace-only helper will be removed when the
 * workspace-aware migration completes.
 */
export async function listMyVersionsForSurah(
  surahNumber: number
): Promise<SegmentationVersion[]> {
  const workspace = await getMyWorkspace()
  const res = await apiClient.get<Paginated<SegmentationVersion>>(
    SEGMENTATION_PATHS.workspaceVersions(workspace.slug),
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
