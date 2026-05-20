import { cache } from "react"

import { apiClient } from "@/lib/api"

import { SEGMENTATION_PATHS } from "./paths"
import type {
  CreateWorkspaceTagPayload,
  ImportTagsBulkResult,
  ImportTagsPayload,
  ListWorkspaceTagsParams,
  Paginated,
  Tag,
  UpdateTagPayload,
} from "./types"

export async function listWorkspaceTags(
  slug: string,
  params: ListWorkspaceTagsParams = {}
): Promise<Paginated<Tag>> {
  const res = await apiClient.get<Paginated<Tag>>(
    SEGMENTATION_PATHS.workspaceTags(slug),
    { params }
  )
  return res.data
}

export async function createWorkspaceTag(
  slug: string,
  payload: CreateWorkspaceTagPayload
): Promise<Tag> {
  const res = await apiClient.post<Tag>(
    SEGMENTATION_PATHS.workspaceTags(slug),
    payload
  )
  return res.data
}

export async function updateTag(
  publicId: string,
  payload: UpdateTagPayload
): Promise<Tag> {
  const res = await apiClient.patch<Tag>(
    SEGMENTATION_PATHS.tag(publicId),
    payload
  )
  return res.data
}

export async function deleteTag(publicId: string): Promise<void> {
  await apiClient.delete(SEGMENTATION_PATHS.tag(publicId))
}

export async function importTagsToWorkspace(
  slug: string,
  payload: ImportTagsPayload
): Promise<Tag | ImportTagsBulkResult> {
  const res = await apiClient.post<Tag | ImportTagsBulkResult>(
    SEGMENTATION_PATHS.workspaceTagsImport(slug),
    payload
  )
  return res.data
}

export const listPublicWorkspaceTags = cache(
  async (
    slug: string,
    params: ListWorkspaceTagsParams = {}
  ): Promise<Paginated<Tag>> => {
    const res = await apiClient.get<Paginated<Tag>>(
      SEGMENTATION_PATHS.publicWorkspaceTags(slug),
      { params }
    )
    return res.data
  }
)
