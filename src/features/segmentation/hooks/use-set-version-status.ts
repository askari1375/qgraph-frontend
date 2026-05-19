"use client"

import { useMutation } from "@tanstack/react-query"

import type { NormalizedApiError } from "@/lib/api"
import { logger } from "@/lib/observability/logger"
import {
  setSegmentationVersionStatus,
  type SegmentationVersion,
} from "@/services/segmentation"

type Variables = { publicId: string; status: "draft" | "archived" }

export function useSetVersionStatus() {
  return useMutation<SegmentationVersion, NormalizedApiError, Variables>({
    mutationFn: ({ publicId, status }) =>
      setSegmentationVersionStatus(publicId, status),
    onError: (err) => {
      logger.warn("Set segmentation version status failed", {
        status: err.status,
        code: err.code,
      })
    },
  })
}
