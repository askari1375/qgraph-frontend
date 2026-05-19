"use client"

import { useQuery } from "@tanstack/react-query"

import type { NormalizedApiError } from "@/lib/api"
import {
  listMyVersionsForSurah,
  type SegmentationVersion,
} from "@/services/segmentation"

export const MY_VERSIONS_QUERY_KEY = ["segmentation", "my-versions"] as const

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
