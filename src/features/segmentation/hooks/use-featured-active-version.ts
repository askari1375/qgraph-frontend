"use client"

import { useQuery } from "@tanstack/react-query"

import type { NormalizedApiError } from "@/lib/api"
import {
  getFeaturedWorkspace,
  listPublicWorkspaceVersions,
  type SegmentationVersion,
} from "@/services/segmentation"

async function fetchFeaturedActive(
  surahNumber: number
): Promise<SegmentationVersion | null> {
  const workspace = await getFeaturedWorkspace()
  const page = await listPublicWorkspaceVersions(workspace.slug, {
    surah_number: surahNumber,
    status: "active",
    ordering: "-updated_at",
    page_size: 1,
  })
  return page.results[0] ?? null
}

export function useFeaturedActiveVersionForSurah({
  surahNumber,
  enabled,
}: {
  surahNumber: number
  enabled: boolean
}) {
  return useQuery<SegmentationVersion | null, NormalizedApiError>({
    queryKey: ["segmentation", "featured-active", surahNumber],
    queryFn: () => fetchFeaturedActive(surahNumber),
    enabled,
    staleTime: 60_000,
  })
}
