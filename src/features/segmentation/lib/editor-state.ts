import type { SegmentBlock } from "./group-segments"

export type EditorSegment = {
  startAyahNumber: number
  endAyahNumber: number
  title: string
  summary: string
}

export function blocksToEditorSegments(
  blocks: SegmentBlock[],
  ayahCount: number
): EditorSegment[] {
  if (ayahCount <= 0) return []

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
      })
    } else {
      raw.push({
        startAyahNumber: start,
        endAyahNumber: end,
        title: "",
        summary: "",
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
      })
    }
    out.push({
      startAyahNumber: Math.max(seg.startAyahNumber, cursor),
      endAyahNumber: seg.endAyahNumber,
      title: seg.title,
      summary: seg.summary,
    })
    cursor = seg.endAyahNumber + 1
  }
  if (cursor <= ayahCount) {
    out.push({
      startAyahNumber: cursor,
      endAyahNumber: ayahCount,
      title: "",
      summary: "",
    })
  }

  return out
}
