"use client"

import { useQuery } from "@tanstack/react-query"

import type { NormalizedApiError } from "@/lib/api"
import {
  listMyVersionsForSurah,
  type SegmentationVersion,
} from "@/services/segmentation"

export const MY_VERSIONS_QUERY_KEY = ["segmentation", "my-versions"] as const

/**
 * @deprecated Use a workspace-scoped versions query that ships in Phase 4 of
 * the workspace-aware segmentation migration. This hook wraps the
 * default-workspace-only `listMyVersionsForSurah` service.
 */
export function useMyVersions({
  surahNumber,
  enabled,
}: {
  surahNumber: number
  enabled: boolean
}) {
  return useQuery<SegmentationVersion[], NormalizedApiError>({
    queryKey: [...MY_VERSIONS_QUERY_KEY, surahNumber],
    queryFn: () => listMyVersionsForSurah(surahNumber),
    enabled,
    staleTime: 60_000,
  })
}
