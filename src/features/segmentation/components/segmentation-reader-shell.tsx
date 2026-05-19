"use client"

import { useQueryClient } from "@tanstack/react-query"
import { usePathname, useRouter } from "next/navigation"
import { useLocale, useTranslations } from "next-intl"
import { useMemo, type ReactNode } from "react"
import toast from "react-hot-toast"

import type { Ayah } from "@/services/quran"
import type {
  SavePersonalSnapshotPayload,
  SegmentationVersion,
} from "@/services/segmentation"

import { useActivateSegmentationVersion } from "../hooks/use-activate-segmentation-version"
import { useEditorSession } from "../hooks/use-editor-session"
import { MY_VERSIONS_QUERY_KEY, useMyVersions } from "../hooks/use-my-versions"
import { useSavePersonalSnapshot } from "../hooks/use-save-personal-snapshot"
import { useSetVersionStatus } from "../hooks/use-set-version-status"
import { autoDraftTitle } from "../lib/auto-draft-title"
import type { SegmentBlock } from "../lib/group-segments"
import { VIEW_READER } from "../lib/view-param"

import { MyVersionsMenu } from "./my-versions-menu"
import { SegmentationEditor } from "./segmentation-editor"
import { SegmentationToolbar } from "./segmentation-toolbar"

export function SegmentationReaderShell({
  blocks,
  surahAyahCount,
  versions,
  currentVersion,
  source,
  isAuthenticated,
  readBody,
}: {
  blocks: SegmentBlock[]
  surahAyahCount?: number | null
  versions: SegmentationVersion[]
  currentVersion: SegmentationVersion
  source?: "personal" | "featured"
  isAuthenticated: boolean
  readBody: ReactNode
}) {
  const router = useRouter()
  const pathname = usePathname()
  const locale = useLocale()
  const t = useTranslations("segmentation.toolbar")
  const queryClient = useQueryClient()

  const ayahsBySurahNumber = useMemo(() => {
    const map = new Map<number, Ayah>()
    for (const block of blocks) {
      for (const ayah of block.ayahs) {
        map.set(ayah.number_in_surah, ayah)
      }
    }
    return map
  }, [blocks])

  const ayahCount = useMemo(() => {
    if (typeof surahAyahCount === "number" && surahAyahCount > 0) {
      return surahAyahCount
    }
    let max = 0
    for (const n of ayahsBySurahNumber.keys()) {
      if (n > max) max = n
    }
    return max
  }, [surahAyahCount, ayahsBySurahNumber])

  const session = useEditorSession({ blocks, ayahCount })
  const saveMutation = useSavePersonalSnapshot()
  const activateMutation = useActivateSegmentationVersion()
  const setStatusMutation = useSetVersionStatus()

  const myVersionsQuery = useMyVersions({
    surahNumber: currentVersion.surah_number,
    enabled: isAuthenticated,
  })
  const isOwnedCurrent =
    myVersionsQuery.data?.some(
      (v) => v.public_id === currentVersion.public_id
    ) ?? false
  const showUseThisVersion =
    !session.isEditing &&
    isOwnedCurrent &&
    currentVersion.status !== "active"

  const activePersonal = myVersionsQuery.data?.find(
    (v) => v.status === "active"
  )
  const showUseFeaturedAsDefault =
    !session.isEditing &&
    source === "featured" &&
    activePersonal !== undefined

  const canCustomize =
    isAuthenticated && currentVersion.status !== "archived"

  const handleActivate = () => {
    if (activateMutation.isPending) return
    activateMutation.mutate(currentVersion.public_id, {
      onSuccess: () => {
        toast.success(t("activatedToast"))
        queryClient.invalidateQueries({ queryKey: MY_VERSIONS_QUERY_KEY })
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
          queryClient.invalidateQueries({ queryKey: MY_VERSIONS_QUERY_KEY })
          router.refresh()
        },
        onError: () => {
          toast.error(t("featuredAsDefaultFailedToast"))
        },
      }
    )
  }

  const handleSave = () => {
    if (!session.isDirty || saveMutation.isPending) return
    const payload: SavePersonalSnapshotPayload = {
      base_version_public_id: currentVersion.public_id,
      title: autoDraftTitle({
        prefix: t("draftTitleAutoPrefix"),
        now: new Date(),
        locale,
      }),
      segments: session.editorSegments.map((seg) => ({
        start_ayah_number: seg.startAyahNumber,
        end_ayah_number: seg.endAyahNumber,
        title: seg.title || undefined,
        summary: seg.summary || undefined,
        tags: [],
      })),
    }
    saveMutation.mutate(payload, {
      onSuccess: (saved) => {
        toast.success(t("savedDraftToast"))
        session.discard()
        queryClient.invalidateQueries({ queryKey: MY_VERSIONS_QUERY_KEY })
        router.replace(`${pathname}?v=${saved.public_id}`)
        router.refresh()
      },
      onError: () => {
        toast.error(t("saveFailedToast"))
      },
    })
  }

  return (
    <>
      <SegmentationToolbar
        versions={versions}
        currentVersionPublicId={currentVersion.public_id}
        view={VIEW_READER}
        align="narrow"
        source={source}
        showCustomizeCta={canCustomize && !session.isEditing}
        isEditing={session.isEditing}
        onEnterEdit={session.enter}
        onDiscard={session.discard}
        onSave={handleSave}
        isSaving={saveMutation.isPending}
        canSave={session.isDirty}
        showActivate={showUseThisVersion}
        onActivate={handleActivate}
        isActivating={activateMutation.isPending}
        showUseFeatured={showUseFeaturedAsDefault}
        onUseFeatured={handleUseFeaturedAsDefault}
        isUsingFeatured={setStatusMutation.isPending}
      >
        {isAuthenticated && !session.isEditing ? (
          <MyVersionsMenu
            surahNumber={currentVersion.surah_number}
            currentVersionPublicId={currentVersion.public_id}
          />
        ) : null}
      </SegmentationToolbar>
      {session.isEditing ? (
        <SegmentationEditor
          editorSegments={session.editorSegments}
          ayahsBySurahNumber={ayahsBySurahNumber}
          actions={{
            onSplit: session.splitAt,
            onMergeWithPrev: session.mergeWithPrev,
            onMergeWithNext: session.mergeWithNext,
            onUpdateTitle: session.updateTitle,
            onUpdateSummary: session.updateSummary,
          }}
        />
      ) : (
        readBody
      )}
    </>
  )
}
