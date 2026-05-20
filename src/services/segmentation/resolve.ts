import { apiClient, type NormalizedApiError } from "@/lib/api"

import { SEGMENTATION_PATHS } from "./paths"
import type { ResolvedWorkspace, Workspace } from "./types"

const FALLBACK_STATUSES = new Set([401, 403, 404])

export async function resolveWorkspace(
  slug: string
): Promise<ResolvedWorkspace> {
  try {
    const res = await apiClient.get<Workspace>(
      SEGMENTATION_PATHS.workspaceBySlug(slug)
    )
    return { workspace: res.data, access: "owner" }
  } catch (err) {
    const status = (err as NormalizedApiError | undefined)?.status
    if (status === null || status === undefined || !FALLBACK_STATUSES.has(status)) {
      throw err
    }
  }

  const res = await apiClient.get<Workspace>(
    SEGMENTATION_PATHS.publicWorkspaceBySlug(slug)
  )
  return { workspace: res.data, access: "public" }
}
