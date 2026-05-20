"use client"

import { useQuery } from "@tanstack/react-query"

import type { NormalizedApiError } from "@/lib/api"
import {
  listWorkspaceVersions,
  type SegmentationVersion,
} from "@/services/segmentation"

export const WORKSPACE_VERSIONS_QUERY_KEY = [
  "segmentation",
  "workspace-versions",
] as const

export function workspaceVersionsQueryKey(
  workspaceSlug: string,
  surahNumber: number
) {
  return [...WORKSPACE_VERSIONS_QUERY_KEY, workspaceSlug, surahNumber] as const
}

export function useWorkspaceVersions({
  workspaceSlug,
  surahNumber,
  enabled,
}: {
  workspaceSlug: string
  surahNumber: number
  enabled: boolean
}) {
  return useQuery<SegmentationVersion[], NormalizedApiError>({
    queryKey: workspaceVersionsQueryKey(workspaceSlug, surahNumber),
    queryFn: async () => {
      const page = await listWorkspaceVersions(workspaceSlug, {
        surah_number: surahNumber,
        page_size: 200,
        ordering: "-updated_at",
      })
      return page.results
    },
    enabled,
    staleTime: 60_000,
  })
}
