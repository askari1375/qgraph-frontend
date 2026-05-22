import type { Tag } from "@/services/segmentation"

import type { SegmentBlock } from "./group-segments"

export type EditorSegment = {
  startAyahNumber: number
  endAyahNumber: number
  title: string
  summary: string
  tags: Tag[]
}

function unionTags(a: Tag[], b: Tag[]): Tag[] {
  const seen = new Set(a.map((t) => t.public_id))
  const merged = [...a]
  for (const tag of b) {
    if (!seen.has(tag.public_id)) {
      seen.add(tag.public_id)
      merged.push(tag)
    }
  }
  return merged
}

export function splitSegment(
  segments: EditorSegment[],
  index: number,
  atAyahNumber: number
): EditorSegment[] {
  if (index < 0 || index >= segments.length) return segments
  const target = segments[index]
  if (
    atAyahNumber < target.startAyahNumber ||
    atAyahNumber >= target.endAyahNumber
  ) {
    return segments
  }
  const first: EditorSegment = {
    startAyahNumber: target.startAyahNumber,
    endAyahNumber: atAyahNumber,
    title: target.title,
    summary: target.summary,
    tags: [...target.tags],
  }
  const second: EditorSegment = {
    startAyahNumber: atAyahNumber + 1,
    endAyahNumber: target.endAyahNumber,
    title: "",
    summary: "",
    tags: [...target.tags],
  }
  return [...segments.slice(0, index), first, second, ...segments.slice(index + 1)]
}

export function mergeWithPrevious(
  segments: EditorSegment[],
  index: number
): EditorSegment[] {
  if (index <= 0 || index >= segments.length) return segments
  const prev = segments[index - 1]
  const target = segments[index]
  const merged: EditorSegment = {
    startAyahNumber: prev.startAyahNumber,
    endAyahNumber: target.endAyahNumber,
    title: prev.title || target.title,
    summary: prev.summary || target.summary,
    tags: unionTags(prev.tags, target.tags),
  }
  return [...segments.slice(0, index - 1), merged, ...segments.slice(index + 1)]
}

export function mergeWithNext(
  segments: EditorSegment[],
  index: number
): EditorSegment[] {
  if (index < 0 || index >= segments.length - 1) return segments
  const target = segments[index]
  const next = segments[index + 1]
  const merged: EditorSegment = {
    startAyahNumber: target.startAyahNumber,
    endAyahNumber: next.endAyahNumber,
    title: target.title || next.title,
    summary: target.summary || next.summary,
    tags: unionTags(target.tags, next.tags),
  }
  return [...segments.slice(0, index), merged, ...segments.slice(index + 2)]
}

export function setSegmentTitle(
  segments: EditorSegment[],
  index: number,
  title: string
): EditorSegment[] {
  if (index < 0 || index >= segments.length) return segments
  const next = [...segments]
  next[index] = { ...segments[index], title }
  return next
}

export function setSegmentSummary(
  segments: EditorSegment[],
  index: number,
  summary: string
): EditorSegment[] {
  if (index < 0 || index >= segments.length) return segments
  const next = [...segments]
  next[index] = { ...segments[index], summary }
  return next
}

export function assignTagToSegment(
  segments: EditorSegment[],
  index: number,
  tag: Tag
): EditorSegment[] {
  if (index < 0 || index >= segments.length) return segments
  const current = segments[index]
  if (current.tags.some((t) => t.public_id === tag.public_id)) return segments
  const next = [...segments]
  next[index] = { ...current, tags: [...current.tags, tag] }
  return next
}

export function removeTagFromSegment(
  segments: EditorSegment[],
  index: number,
  tagPublicId: string
): EditorSegment[] {
  if (index < 0 || index >= segments.length) return segments
  const current = segments[index]
  if (!current.tags.some((t) => t.public_id === tagPublicId)) return segments
  const next = [...segments]
  next[index] = {
    ...current,
    tags: current.tags.filter((t) => t.public_id !== tagPublicId),
  }
  return next
}

export function reorderSegmentTags(
  segments: EditorSegment[],
  index: number,
  fromIdx: number,
  toIdx: number
): EditorSegment[] {
  if (index < 0 || index >= segments.length) return segments
  const current = segments[index]
  const { tags } = current
  if (
    fromIdx === toIdx ||
    fromIdx < 0 ||
    toIdx < 0 ||
    fromIdx >= tags.length ||
    toIdx >= tags.length
  ) {
    return segments
  }
  const reordered = [...tags]
  const [moved] = reordered.splice(fromIdx, 1)
  reordered.splice(toIdx, 0, moved)
  const next = [...segments]
  next[index] = { ...current, tags: reordered }
  return next
}

export function blocksToEditorSegments(
  blocks: SegmentBlock[],
  ayahCount: number,
  sourceTags?: Tag[]
): EditorSegment[] {
  if (ayahCount <= 0) return []

  const allowedTagIds = sourceTags
    ? new Set(sourceTags.map((t) => t.public_id))
    : null

  const carriedTags = (tags: Tag[]): Tag[] =>
    allowedTagIds ? tags.filter((t) => allowedTagIds.has(t.public_id)) : []

  const raw: EditorSegment[] = []
  for (const block of blocks) {
    if (block.ayahs.length === 0) continue
    const start = block.ayahs[0].number_in_surah
    const end = block.ayahs[block.ayahs.length - 1].number_in_surah
    if (block.kind === "segment") {
      raw.push({
        startAyahNumber: start,
        endAyahNumber: end,
        title: block.segment.title,
        summary: block.segment.summary,
        tags: carriedTags(block.segment.tags),
      })
    } else {
      raw.push({
        startAyahNumber: start,
        endAyahNumber: end,
        title: "",
        summary: "",
        tags: [],
      })
    }
  }

  if (raw.length === 0) {
    return [
      {
        startAyahNumber: 1,
        endAyahNumber: ayahCount,
        title: "",
        summary: "",
        tags: [],
      },
    ]
  }

  const sorted = raw.sort((a, b) => a.startAyahNumber - b.startAyahNumber)

  const out: EditorSegment[] = []
  let cursor = 1
  for (const seg of sorted) {
    if (seg.startAyahNumber > cursor) {
      out.push({
        startAyahNumber: cursor,
        endAyahNumber: seg.startAyahNumber - 1,
        title: "",
        summary: "",
        tags: [],
      })
    }
    out.push({
      startAyahNumber: Math.max(seg.startAyahNumber, cursor),
      endAyahNumber: seg.endAyahNumber,
      title: seg.title,
      summary: seg.summary,
      tags: seg.tags,
    })
    cursor = seg.endAyahNumber + 1
  }
  if (cursor <= ayahCount) {
    out.push({
      startAyahNumber: cursor,
      endAyahNumber: ayahCount,
      title: "",
      summary: "",
      tags: [],
    })
  }

  return out
}
