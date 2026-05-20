import { cache } from "react"

import { apiClient } from "@/lib/api"

import { SEGMENTATION_PATHS } from "./paths"
import type {
  ListSegmentationVersionsParams,
  ListWorkspacesParams,
  Paginated,
  SegmentationVersion,
  Workspace,
  WorkspaceSnapshotPayload,
} from "./types"

export const getFeaturedWorkspace = cache(async (): Promise<Workspace> => {
  const res = await apiClient.get<Workspace>(SEGMENTATION_PATHS.featuredWorkspace)
  return res.data
})

/**
 * @deprecated Use {@link listPublicWorkspaceVersions} for public workspaces or
 * {@link listWorkspaceVersions} for the user's own workspaces. This function
 * will be removed once the workspace-aware migration completes.
 */
export const listSegmentationVersions = cache(
  async (
    slug: string,
    params: ListSegmentationVersionsParams = {}
  ): Promise<Paginated<SegmentationVersion>> => {
    const res = await apiClient.get<Paginated<SegmentationVersion>>(
      SEGMENTATION_PATHS.publicWorkspaceVersions(slug),
      { params }
    )
    return res.data
  }
)

export const listPublicWorkspaces = cache(
  async (
    params: ListWorkspacesParams = {}
  ): Promise<Paginated<Workspace>> => {
    const res = await apiClient.get<Paginated<Workspace>>(
      SEGMENTATION_PATHS.publicWorkspaces,
      { params }
    )
    return res.data
  }
)

export const getPublicWorkspaceBySlug = cache(
  async (slug: string): Promise<Workspace> => {
    const res = await apiClient.get<Workspace>(
      SEGMENTATION_PATHS.publicWorkspaceBySlug(slug)
    )
    return res.data
  }
)

export const listPublicWorkspaceVersions = cache(
  async (
    slug: string,
    params: ListSegmentationVersionsParams = {}
  ): Promise<Paginated<SegmentationVersion>> => {
    const res = await apiClient.get<Paginated<SegmentationVersion>>(
      SEGMENTATION_PATHS.publicWorkspaceVersions(slug),
      { params }
    )
    return res.data
  }
)

export async function listMyWorkspaces(
  params: ListWorkspacesParams = {}
): Promise<Paginated<Workspace>> {
  const res = await apiClient.get<Paginated<Workspace>>(
    SEGMENTATION_PATHS.myWorkspaces,
    { params }
  )
  return res.data
}

export async function getWorkspaceBySlug(slug: string): Promise<Workspace> {
  const res = await apiClient.get<Workspace>(
    SEGMENTATION_PATHS.workspaceBySlug(slug)
  )
  return res.data
}

export async function listWorkspaceVersions(
  slug: string,
  params: ListSegmentationVersionsParams = {}
): Promise<Paginated<SegmentationVersion>> {
  const res = await apiClient.get<Paginated<SegmentationVersion>>(
    SEGMENTATION_PATHS.workspaceVersions(slug),
    { params }
  )
  return res.data
}

export async function createWorkspaceSnapshot(
  slug: string,
  payload: WorkspaceSnapshotPayload
): Promise<SegmentationVersion> {
  const res = await apiClient.post<SegmentationVersion>(
    SEGMENTATION_PATHS.workspaceSaveSnapshot(slug),
    payload
  )
  return res.data
}
