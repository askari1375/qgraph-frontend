"use client"

import { useMutation } from "@tanstack/react-query"

import type { NormalizedApiError } from "@/lib/api"
import { logger } from "@/lib/observability/logger"
import {
  savePersonalSnapshot,
  type SavePersonalSnapshotPayload,
  type SegmentationVersion,
} from "@/services/segmentation"

/**
 * @deprecated Use the workspace-aware save-snapshot mutation that ships in
 * Phase 4 of the workspace-aware segmentation migration. This hook wraps
 * the default-workspace-only `savePersonalSnapshot` service.
 */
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
