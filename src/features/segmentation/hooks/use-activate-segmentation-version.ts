"use client"

import { useMutation } from "@tanstack/react-query"

import type { NormalizedApiError } from "@/lib/api"
import { logger } from "@/lib/observability/logger"
import {
  activateSegmentationVersion,
  type SegmentationVersion,
} from "@/services/segmentation"

export function useActivateSegmentationVersion() {
  return useMutation<SegmentationVersion, NormalizedApiError, string>({
    mutationFn: activateSegmentationVersion,
    onError: (err) => {
      logger.warn("Activate segmentation version failed", {
        status: err.status,
        code: err.code,
      })
    },
  })
}
