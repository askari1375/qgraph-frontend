"use client"

import { useMutation } from "@tanstack/react-query"

import type { NormalizedApiError } from "@/lib/api"
import { logger } from "@/lib/observability/logger"
import {
  renameSegmentationVersion,
  type SegmentationVersion,
} from "@/services/segmentation"

type Variables = { publicId: string; title: string }

export function useRenameVersion() {
  return useMutation<SegmentationVersion, NormalizedApiError, Variables>({
    mutationFn: ({ publicId, title }) =>
      renameSegmentationVersion(publicId, title),
    onError: (err) => {
      logger.warn("Rename segmentation version failed", {
        status: err.status,
        code: err.code,
      })
    },
  })
}
