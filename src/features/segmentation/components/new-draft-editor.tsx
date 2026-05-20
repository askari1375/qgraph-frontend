"use client"

import { useQueryClient } from "@tanstack/react-query"
import { useRouter } from "next/navigation"
import { useLocale, useTranslations } from "next-intl"
import { useEffect, useMemo } from "react"
import toast from "react-hot-toast"

import { Button } from "@/components/ui/button"
import type { Ayah } from "@/services/quran"
import type { WorkspaceSnapshotPayload } from "@/services/segmentation"

import { useEditorSession } from "../hooks/use-editor-session"
import { useSaveWorkspaceSnapshot } from "../hooks/use-save-workspace-snapshot"
import { workspaceVersionsQueryKey } from "../hooks/use-workspace-versions"
import { autoDraftTitle } from "../lib/auto-draft-title"
import type { SegmentBlock } from "../lib/group-segments"

import { SegmentationEditor } from "./segmentation-editor"

export function NewDraftEditor({
  workspaceSlug,
  surahNumber,
  surahAyahCount,
  ayahs,
  initialBlocks,
  sourcePublicId,
  backHref,
}: {
  workspaceSlug: string
  surahNumber: number
  surahAyahCount: number
  ayahs: Ayah[]
  initialBlocks: SegmentBlock[]
  sourcePublicId: string | null
  backHref: string
}) {
  const router = useRouter()
  const locale = useLocale()
  const t = useTranslations("segmentation.editor")
  const tToolbar = useTranslations("segmentation.toolbar")
  const queryClient = useQueryClient()

  const ayahsBySurahNumber = useMemo(() => {
    const map = new Map<number, Ayah>()
    for (const a of ayahs) map.set(a.number_in_surah, a)
    return map
  }, [ayahs])

  const session = useEditorSession({
    blocks: initialBlocks,
    ayahCount: surahAyahCount,
  })

  useEffect(() => {
    session.enter()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const saveMutation = useSaveWorkspaceSnapshot(workspaceSlug)

  const segmentsPayload = useMemo(
    () =>
      session.editorSegments.map((seg) => ({
        start_ayah_number: seg.startAyahNumber,
        end_ayah_number: seg.endAyahNumber,
        title: seg.title || undefined,
        summary: seg.summary || undefined,
        tags: [],
      })),
    [session.editorSegments]
  )

  const handleSave = () => {
    if (saveMutation.isPending) return
    const title = autoDraftTitle({
      prefix: tToolbar("draftTitleAutoPrefix"),
      now: new Date(),
      locale,
    })
    const payload: WorkspaceSnapshotPayload = sourcePublicId
      ? {
          base_version_public_id: sourcePublicId,
          title,
          segments: segmentsPayload,
        }
      : {
          surah_number: surahNumber,
          title,
          segments: segmentsPayload,
        }
    saveMutation.mutate(payload, {
      onSuccess: (saved) => {
        toast.success(tToolbar("savedDraftToast"))
        queryClient.invalidateQueries({
          queryKey: workspaceVersionsQueryKey(workspaceSlug, surahNumber),
        })
        router.replace(`${backHref}/${surahNumber}?v=${saved.public_id}`)
        router.refresh()
      },
      onError: () => {
        toast.error(tToolbar("saveFailedToast"))
      },
    })
  }

  return (
    <>
      <div className="mx-auto mb-6 flex max-w-2xl flex-wrap items-center justify-between gap-3">
        <p className="text-[0.7rem] uppercase tracking-[0.22em] text-muted-foreground">
          {t("newDraftEditingStatus")}
        </p>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            disabled={saveMutation.isPending}
            onClick={() => router.replace(`${backHref}/${surahNumber}`)}
            className="text-xs"
          >
            {t("newDraftDiscard")}
          </Button>
          <Button
            variant="default"
            size="sm"
            onClick={handleSave}
            disabled={saveMutation.isPending}
            className="text-xs"
          >
            {t("newDraftSave")}
          </Button>
        </div>
      </div>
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
    </>
  )
}
