"use client"

import { useCallback, useEffect, useMemo, useState } from "react"

import type { SegmentBlock } from "../lib/group-segments"
import {
  blocksToEditorSegments,
  mergeWithNext,
  mergeWithPrevious,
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
}

export function useEditorSession({
  blocks,
  ayahCount,
}: {
  blocks: SegmentBlock[]
  ayahCount: number
}): EditorSession {
  const initialSegments = useMemo(
    () => blocksToEditorSegments(blocks, ayahCount),
    [blocks, ayahCount]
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

  const splitAt = useCallback(
    (index: number, atAyahNumber: number) => {
      setEditorSegments((prev) => {
        const next = splitSegment(prev, index, atAyahNumber)
        if (next !== prev) setIsDirty(true)
        return next
      })
    },
    []
  )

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
  }
}
