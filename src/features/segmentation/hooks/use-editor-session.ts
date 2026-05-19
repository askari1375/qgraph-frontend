"use client"

import { useCallback, useEffect, useMemo, useState } from "react"

import type { SegmentBlock } from "../lib/group-segments"
import {
  blocksToEditorSegments,
  type EditorSegment,
} from "../lib/editor-state"

export type EditorSession = {
  isEditing: boolean
  editorSegments: EditorSegment[]
  isDirty: boolean
  enter: () => void
  discard: () => void
  replaceSegments: (next: EditorSegment[]) => void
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
  }
}
