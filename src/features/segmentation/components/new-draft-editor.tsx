"use client"

import { useQueryClient } from "@tanstack/react-query"
import { useRouter } from "next/navigation"
import { useLocale, useTranslations } from "next-intl"
import { useEffect, useMemo, useState } from "react"
import toast from "react-hot-toast"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { Ayah } from "@/services/quran"
import type { Tag, WorkspaceSnapshotPayload } from "@/services/segmentation"

import { useEditorSession } from "../hooks/use-editor-session"
import { useSaveWorkspaceSnapshot } from "../hooks/use-save-workspace-snapshot"
import { useWorkspaceTags } from "../hooks/use-workspace-tags"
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
  initialTags,
  sourcePublicId,
  backHref,
}: {
  workspaceSlug: string
  surahNumber: number
  surahAyahCount: number
  ayahs: Ayah[]
  initialBlocks: SegmentBlock[]
  initialTags: Tag[]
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

  // New drafts intentionally start without tags (a source from another
  // workspace/version is not carried), but assignment is available in-editor.
  const session = useEditorSession({
    blocks: initialBlocks,
    ayahCount: surahAyahCount,
  })

  const tagsQuery = useWorkspaceTags(workspaceSlug, initialTags)
  const availableTags = tagsQuery.data ?? []

  useEffect(() => {
    session.enter()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const saveMutation = useSaveWorkspaceSnapshot(workspaceSlug)

  const [title, setTitle] = useState(() =>
    autoDraftTitle({
      prefix: tToolbar("draftTitleAutoPrefix"),
      now: new Date(),
      locale,
    })
  )

  const segmentsPayload = useMemo(
    () =>
      session.editorSegments.map((seg) => ({
        start_ayah_number: seg.startAyahNumber,
        end_ayah_number: seg.endAyahNumber,
        title: seg.title || undefined,
        summary: seg.summary || undefined,
        tags: seg.tags.map((tag) => tag.public_id),
      })),
    [session.editorSegments]
  )

  const handleSave = () => {
    if (saveMutation.isPending) return
    const resolvedTitle =
      title.trim() ||
      autoDraftTitle({
        prefix: tToolbar("draftTitleAutoPrefix"),
        now: new Date(),
        locale,
      })
    const payload: WorkspaceSnapshotPayload = sourcePublicId
      ? {
          base_version_public_id: sourcePublicId,
          title: resolvedTitle,
          segments: segmentsPayload,
        }
      : {
          surah_number: surahNumber,
          title: resolvedTitle,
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
      <div className="mx-auto mb-6 flex max-w-2xl flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="segmentation-draft-name" className="text-xs text-muted-foreground">
            {tToolbar("draftNameLabel")}
          </Label>
          <Input
            id="segmentation-draft-name"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={tToolbar("draftNamePlaceholder")}
            disabled={saveMutation.isPending}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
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
      </div>
      <SegmentationEditor
        editorSegments={session.editorSegments}
        ayahsBySurahNumber={ayahsBySurahNumber}
        availableTags={availableTags}
        workspaceSlug={workspaceSlug}
        actions={{
          onSplit: session.splitAt,
          onMergeWithPrev: session.mergeWithPrev,
          onMergeWithNext: session.mergeWithNext,
          onUpdateTitle: session.updateTitle,
          onUpdateSummary: session.updateSummary,
          onAssignTag: session.assignTag,
          onRemoveTag: session.removeTag,
          onReorderTags: session.reorderTags,
        }}
      />
    </>
  )
}
