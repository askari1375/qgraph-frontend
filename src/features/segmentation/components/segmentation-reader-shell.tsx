"use client"

import { useMemo, type ReactNode } from "react"

import type { Ayah } from "@/services/quran"
import type { SegmentationVersion } from "@/services/segmentation"

import { useEditorSession } from "../hooks/use-editor-session"
import type { SegmentBlock } from "../lib/group-segments"
import { VIEW_READER } from "../lib/view-param"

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

  const canCustomize =
    isAuthenticated && currentVersion.status !== "archived"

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
      />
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
