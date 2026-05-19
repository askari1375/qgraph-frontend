"use client"

import { useMutation } from "@tanstack/react-query"

import type { NormalizedApiError } from "@/lib/api"
import { logger } from "@/lib/observability/logger"
import {
  savePersonalSnapshot,
  type SavePersonalSnapshotPayload,
  type SegmentationVersion,
} from "@/services/segmentation"

export function useSavePersonalSnapshot() {
  return useMutation<
    SegmentationVersion,
    NormalizedApiError,
    SavePersonalSnapshotPayload
  >({
    mutationFn: savePersonalSnapshot,
    onError: (err) => {
      logger.warn("Save segmentation snapshot failed", {
        status: err.status,
        code: err.code,
      })
    },
  })
}
