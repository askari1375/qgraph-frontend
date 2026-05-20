"use client"

import { useMutation } from "@tanstack/react-query"

import type { NormalizedApiError } from "@/lib/api"
import { logger } from "@/lib/observability/logger"
import {
  createWorkspaceSnapshot,
  type SegmentationVersion,
  type WorkspaceSnapshotPayload,
} from "@/services/segmentation"

export function useSaveWorkspaceSnapshot(workspaceSlug: string) {
  return useMutation<
    SegmentationVersion,
    NormalizedApiError,
    WorkspaceSnapshotPayload
  >({
    mutationFn: (payload) => createWorkspaceSnapshot(workspaceSlug, payload),
    onError: (err) => {
      logger.warn("Save workspace segmentation snapshot failed", {
        status: err.status,
        code: err.code,
      })
    },
  })
}
