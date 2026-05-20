"use client"

import { useQueryClient } from "@tanstack/react-query"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import type { ReactNode } from "react"
import toast from "react-hot-toast"

import type { SegmentationVersion } from "@/services/segmentation"

import { useActivateSegmentationVersion } from "../hooks/use-activate-segmentation-version"
import { useSetVersionStatus } from "../hooks/use-set-version-status"
import {
  useWorkspaceVersions,
  workspaceVersionsQueryKey,
} from "../hooks/use-workspace-versions"
import { VIEW_READER } from "../lib/view-param"

import { SegmentationToolbar } from "./segmentation-toolbar"

export function SegmentationReaderShell({
  versions,
  currentVersion,
  source,
  isAuthenticated,
  workspaceSlug,
  readBody,
  onEnterEdit,
}: {
  versions: SegmentationVersion[]
  currentVersion: SegmentationVersion
  source?: "personal" | "featured"
  isAuthenticated: boolean
  workspaceSlug: string
  readBody: ReactNode
  onEnterEdit?: () => void
}) {
  const router = useRouter()
  const t = useTranslations("segmentation.toolbar")
  const queryClient = useQueryClient()

  const activateMutation = useActivateSegmentationVersion()
  const setStatusMutation = useSetVersionStatus()

  const myVersionsQuery = useWorkspaceVersions({
    workspaceSlug,
    surahNumber: currentVersion.surah_number,
    enabled: isAuthenticated,
  })
  const isOwnedCurrent =
    myVersionsQuery.data?.some(
      (v) => v.public_id === currentVersion.public_id
    ) ?? false
  const showUseThisVersion =
    isOwnedCurrent && currentVersion.status !== "active"

  const activePersonal = myVersionsQuery.data?.find(
    (v) => v.status === "active"
  )
  const showUseFeaturedAsDefault =
    source === "featured" && activePersonal !== undefined

  const canCustomize =
    isAuthenticated && currentVersion.status !== "archived"

  const handleActivate = () => {
    if (activateMutation.isPending) return
    activateMutation.mutate(currentVersion.public_id, {
      onSuccess: () => {
        toast.success(t("activatedToast"))
        queryClient.invalidateQueries({
          queryKey: workspaceVersionsQueryKey(
            workspaceSlug,
            currentVersion.surah_number
          ),
        })
        router.refresh()
      },
      onError: () => {
        toast.error(t("activateFailedToast"))
      },
    })
  }

  const handleUseFeaturedAsDefault = () => {
    if (!activePersonal || setStatusMutation.isPending) return
    setStatusMutation.mutate(
      { publicId: activePersonal.public_id, status: "draft" },
      {
        onSuccess: () => {
          toast.success(t("featuredAsDefaultToast"))
          queryClient.invalidateQueries({
          queryKey: workspaceVersionsQueryKey(
            workspaceSlug,
            currentVersion.surah_number
          ),
        })
          router.refresh()
        },
        onError: () => {
          toast.error(t("featuredAsDefaultFailedToast"))
        },
      }
    )
  }

  return (
    <>
      <SegmentationToolbar
        versions={versions}
        currentVersionPublicId={currentVersion.public_id}
        view={VIEW_READER}
        align="narrow"
        showCustomizeCta={canCustomize}
        onEnterEdit={onEnterEdit}
        showActivate={showUseThisVersion}
        onActivate={handleActivate}
        isActivating={activateMutation.isPending}
        showUseFeatured={showUseFeaturedAsDefault}
        onUseFeatured={handleUseFeaturedAsDefault}
        isUsingFeatured={setStatusMutation.isPending}
      />
      {readBody}
    </>
  )
}
