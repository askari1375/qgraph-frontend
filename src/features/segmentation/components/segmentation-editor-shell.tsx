"use client"

import { useQueryClient } from "@tanstack/react-query"
import { usePathname, useRouter } from "next/navigation"
import { useLocale, useTranslations } from "next-intl"
import { useState } from "react"
import toast from "react-hot-toast"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { Ayah } from "@/services/quran"
import type {
  SegmentationVersion,
  Tag,
  WorkspaceSnapshotPayload,
} from "@/services/segmentation"

import type { EditorSession } from "../hooks/use-editor-session"
import { useSaveWorkspaceSnapshot } from "../hooks/use-save-workspace-snapshot"
import { workspaceVersionsQueryKey } from "../hooks/use-workspace-versions"
import { autoDraftTitle } from "../lib/auto-draft-title"

import { SegmentationEditor } from "./segmentation-editor"

export function SegmentationEditorShell({
  session,
  currentVersion,
  ayahsBySurahNumber,
  workspaceSlug,
  availableTags,
}: {
  session: EditorSession
  currentVersion: SegmentationVersion
  ayahsBySurahNumber: Map<number, Ayah>
  workspaceSlug: string
  availableTags: Tag[]
}) {
  const router = useRouter()
  const pathname = usePathname()
  const locale = useLocale()
  const t = useTranslations("segmentation.toolbar")
  const queryClient = useQueryClient()

  const saveMutation = useSaveWorkspaceSnapshot(workspaceSlug)

  const [title, setTitle] = useState(() =>
    autoDraftTitle({ prefix: t("draftTitleAutoPrefix"), now: new Date(), locale })
  )

  const handleSave = () => {
    if (!session.isDirty || saveMutation.isPending) return
    const resolvedTitle =
      title.trim() ||
      autoDraftTitle({ prefix: t("draftTitleAutoPrefix"), now: new Date(), locale })
    const payload: WorkspaceSnapshotPayload = {
      base_version_public_id: currentVersion.public_id,
      title: resolvedTitle,
      segments: session.editorSegments.map((seg) => ({
        start_ayah_number: seg.startAyahNumber,
        end_ayah_number: seg.endAyahNumber,
        title: seg.title || undefined,
        summary: seg.summary || undefined,
        tags: seg.tags.map((tag) => tag.public_id),
      })),
    }
    saveMutation.mutate(payload, {
      onSuccess: (saved) => {
        toast.success(t("savedDraftToast"))
        session.discard()
        queryClient.invalidateQueries({
          queryKey: workspaceVersionsQueryKey(
            workspaceSlug,
            currentVersion.surah_number
          ),
        })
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
      <div className="mx-auto mb-6 flex max-w-2xl flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="segmentation-draft-name" className="text-xs text-muted-foreground">
            {t("draftNameLabel")}
          </Label>
          <Input
            id="segmentation-draft-name"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t("draftNamePlaceholder")}
            disabled={saveMutation.isPending}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[0.7rem] uppercase tracking-[0.22em] text-muted-foreground">
            {t("editingStatus")}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={session.discard}
              disabled={saveMutation.isPending}
              className="text-xs"
            >
              {t("discardEdits")}
            </Button>
            <Button
              variant="default"
              size="sm"
              onClick={handleSave}
              disabled={!session.isDirty || saveMutation.isPending}
              className="text-xs"
            >
              {t("saveDraft")}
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
