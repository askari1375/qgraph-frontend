import { describe, expect, it } from "vitest"

import type { Ayah } from "@/services/quran"
import type { SegmentWithTags } from "@/services/segmentation"

import { blocksToEditorSegments } from "../editor-state"
import type { SegmentBlock } from "../group-segments"

function ayah(n: number): Ayah {
  return {
    number_global: n,
    surah_number: 13,
    number_in_surah: n,
    text_ar: `آية ${n}`,
  }
}

function makeSegment(
  start: number,
  end: number,
  partial: Partial<SegmentWithTags> = {}
): SegmentWithTags {
  return {
    id: start,
    public_id: `seg-${start}`,
    start_ayah: start,
    end_ayah: end,
    start_ayah_number: start,
    end_ayah_number: end,
    title: "",
    summary: "",
    origin: "ai",
    tags: [],
    ...partial,
  }
}

function segmentBlock(
  start: number,
  end: number,
  partial: Partial<SegmentWithTags> = {}
): SegmentBlock {
  const ayahs: Ayah[] = []
  for (let i = start; i <= end; i += 1) ayahs.push(ayah(i))
  return {
    kind: "segment",
    segment: makeSegment(start, end, partial),
    ayahs,
  }
}

function gapBlock(start: number, end: number): SegmentBlock {
  const ayahs: Ayah[] = []
  for (let i = start; i <= end; i += 1) ayahs.push(ayah(i))
  return { kind: "gap", ayahs }
}

describe("blocksToEditorSegments", () => {
  it("returns a single empty editor segment when blocks are empty", () => {
    const out = blocksToEditorSegments([], 5)
    expect(out).toEqual([
      { startAyahNumber: 1, endAyahNumber: 5, title: "", summary: "" },
    ])
  })

  it("returns an empty array when ayahCount is zero", () => {
    expect(blocksToEditorSegments([], 0)).toEqual([])
  })

  it("flattens segment blocks while preserving title and summary", () => {
    const blocks = [
      segmentBlock(1, 5, { title: "Opening", summary: "open" }),
      segmentBlock(6, 10, { title: "Middle", summary: "" }),
    ]
    const out = blocksToEditorSegments(blocks, 10)
    expect(out).toEqual([
      { startAyahNumber: 1, endAyahNumber: 5, title: "Opening", summary: "open" },
      { startAyahNumber: 6, endAyahNumber: 10, title: "Middle", summary: "" },
    ])
  })

  it("converts gaps into untitled editor segments", () => {
    const blocks = [
      segmentBlock(1, 3, { title: "First" }),
      gapBlock(4, 6),
      segmentBlock(7, 10, { title: "Last" }),
    ]
    const out = blocksToEditorSegments(blocks, 10)
    expect(out).toEqual([
      { startAyahNumber: 1, endAyahNumber: 3, title: "First", summary: "" },
      { startAyahNumber: 4, endAyahNumber: 6, title: "", summary: "" },
      { startAyahNumber: 7, endAyahNumber: 10, title: "Last", summary: "" },
    ])
  })

  it("fills a leading gap if the first block starts above ayah 1", () => {
    const blocks = [segmentBlock(3, 5, { title: "Late" })]
    const out = blocksToEditorSegments(blocks, 5)
    expect(out[0]).toEqual({
      startAyahNumber: 1,
      endAyahNumber: 2,
      title: "",
      summary: "",
    })
    expect(out[1]).toEqual({
      startAyahNumber: 3,
      endAyahNumber: 5,
      title: "Late",
      summary: "",
    })
  })

  it("fills a trailing gap up to ayahCount if the last block ends early", () => {
    const blocks = [segmentBlock(1, 3, { title: "Early" })]
    const out = blocksToEditorSegments(blocks, 5)
    expect(out[out.length - 1]).toEqual({
      startAyahNumber: 4,
      endAyahNumber: 5,
      title: "",
      summary: "",
    })
  })

  it("produces a contiguous full-coverage array for any input", () => {
    const blocks = [
      segmentBlock(2, 4, { title: "Mid" }),
      gapBlock(7, 8),
    ]
    const out = blocksToEditorSegments(blocks, 10)
    expect(out[0].startAyahNumber).toBe(1)
    expect(out[out.length - 1].endAyahNumber).toBe(10)
    for (let i = 1; i < out.length; i += 1) {
      expect(out[i].startAyahNumber).toBe(out[i - 1].endAyahNumber + 1)
    }
  })
})
