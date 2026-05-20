"use client"

import { useMutation } from "@tanstack/react-query"

import type { NormalizedApiError } from "@/lib/api"
import { logger } from "@/lib/observability/logger"
import { deleteSegmentationVersion } from "@/services/segmentation"

export function useDeleteVersion() {
  return useMutation<void, NormalizedApiError, string>({
    mutationFn: deleteSegmentationVersion,
    onError: (err) => {
      logger.warn("Delete segmentation version failed", {
        status: err.status,
        code: err.code,
      })
    },
  })
}
