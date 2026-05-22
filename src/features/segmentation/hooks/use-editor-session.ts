"use client"

import { useCallback, useEffect, useMemo, useState } from "react"

import type { Tag } from "@/services/segmentation"

import type { SegmentBlock } from "../lib/group-segments"
import {
  assignTagToSegment,
  blocksToEditorSegments,
  mergeWithNext,
  mergeWithPrevious,
  removeTagFromSegment,
  reorderSegmentTags,
  setSegmentSummary,
  setSegmentTitle,
  splitSegment,
  type EditorSegment,
} from "../lib/editor-state"

export type EditorSession = {
  isEditing: boolean
  editorSegments: EditorSegment[]
  isDirty: boolean
  enter: () => void
  discard: () => void
  replaceSegments: (next: EditorSegment[]) => void
  splitAt: (index: number, atAyahNumber: number) => void
  mergeWithPrev: (index: number) => void
  mergeWithNext: (index: number) => void
  updateTitle: (index: number, title: string) => void
  updateSummary: (index: number, summary: string) => void
  assignTag: (index: number, tag: Tag) => void
  removeTag: (index: number, tagPublicId: string) => void
  reorderTags: (index: number, fromIdx: number, toIdx: number) => void
}

export function useEditorSession({
  blocks,
  ayahCount,
  sourceTags,
}: {
  blocks: SegmentBlock[]
  ayahCount: number
  sourceTags?: Tag[]
}): EditorSession {
  const initialSegments = useMemo(
    () => blocksToEditorSegments(blocks, ayahCount, sourceTags),
    [blocks, ayahCount, sourceTags]
  )
  const [isEditing, setIsEditing] = useState(false)
  const [editorSegments, setEditorSegments] =
    useState<EditorSegment[]>(initialSegments)
  const [isDirty, setIsDirty] = useState(false)

  const enter = useCallback(() => {
    setEditorSegments(initialSegments)
    setIsDirty(false)
    setIsEditing(true)
  }, [initialSegments])

  const discard = useCallback(() => {
    setEditorSegments(initialSegments)
    setIsDirty(false)
    setIsEditing(false)
  }, [initialSegments])

  const replaceSegments = useCallback((next: EditorSegment[]) => {
    setEditorSegments(next)
    setIsDirty(true)
  }, [])

  const splitAt = useCallback((index: number, atAyahNumber: number) => {
    setEditorSegments((prev) => {
      const next = splitSegment(prev, index, atAyahNumber)
      if (next !== prev) setIsDirty(true)
      return next
    })
  }, [])

  const mergeWithPrev = useCallback((index: number) => {
    setEditorSegments((prev) => {
      const next = mergeWithPrevious(prev, index)
      if (next !== prev) setIsDirty(true)
      return next
    })
  }, [])

  const mergeWithNextFn = useCallback((index: number) => {
    setEditorSegments((prev) => {
      const next = mergeWithNext(prev, index)
      if (next !== prev) setIsDirty(true)
      return next
    })
  }, [])

  const updateTitle = useCallback((index: number, title: string) => {
    setEditorSegments((prev) => {
      const next = setSegmentTitle(prev, index, title)
      if (next !== prev) setIsDirty(true)
      return next
    })
  }, [])

  const updateSummary = useCallback((index: number, summary: string) => {
    setEditorSegments((prev) => {
      const next = setSegmentSummary(prev, index, summary)
      if (next !== prev) setIsDirty(true)
      return next
    })
  }, [])

  const assignTag = useCallback((index: number, tag: Tag) => {
    setEditorSegments((prev) => {
      const next = assignTagToSegment(prev, index, tag)
      if (next !== prev) setIsDirty(true)
      return next
    })
  }, [])

  const removeTag = useCallback((index: number, tagPublicId: string) => {
    setEditorSegments((prev) => {
      const next = removeTagFromSegment(prev, index, tagPublicId)
      if (next !== prev) setIsDirty(true)
      return next
    })
  }, [])

  const reorderTags = useCallback(
    (index: number, fromIdx: number, toIdx: number) => {
      setEditorSegments((prev) => {
        const next = reorderSegmentTags(prev, index, fromIdx, toIdx)
        if (next !== prev) setIsDirty(true)
        return next
      })
    },
    []
  )

  useEffect(() => {
    if (!isDirty) return
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ""
    }
    window.addEventListener("beforeunload", handler)
    return () => window.removeEventListener("beforeunload", handler)
  }, [isDirty])

  return {
    isEditing,
    editorSegments,
    isDirty,
    enter,
    discard,
    replaceSegments,
    splitAt,
    mergeWithPrev,
    mergeWithNext: mergeWithNextFn,
    updateTitle,
    updateSummary,
    assignTag,
    removeTag,
    reorderTags,
  }
}
