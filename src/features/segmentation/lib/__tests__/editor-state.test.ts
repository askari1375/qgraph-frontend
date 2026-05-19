import { describe, expect, it } from "vitest"

import type { Ayah } from "@/services/quran"
import type { SegmentWithTags } from "@/services/segmentation"

import {
  blocksToEditorSegments,
  mergeWithNext,
  mergeWithPrevious,
  setSegmentSummary,
  setSegmentTitle,
  splitSegment,
  type EditorSegment,
} from "../editor-state"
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

function assertContiguous(segments: EditorSegment[], ayahCount: number) {
  expect(segments[0].startAyahNumber).toBe(1)
  expect(segments[segments.length - 1].endAyahNumber).toBe(ayahCount)
  for (let i = 1; i < segments.length; i += 1) {
    expect(segments[i].startAyahNumber).toBe(segments[i - 1].endAyahNumber + 1)
  }
}

describe("splitSegment", () => {
  it("splits a segment into two consecutive halves preserving title in the first half", () => {
    const seg: EditorSegment = {
      startAyahNumber: 1,
      endAyahNumber: 10,
      title: "Whole",
      summary: "all",
    }
    const out = splitSegment([seg], 0, 5)
    expect(out).toEqual([
      { startAyahNumber: 1, endAyahNumber: 5, title: "Whole", summary: "all" },
      { startAyahNumber: 6, endAyahNumber: 10, title: "", summary: "" },
    ])
    assertContiguous(out, 10)
  })

  it("splits in the middle of a multi-segment array", () => {
    const segments: EditorSegment[] = [
      { startAyahNumber: 1, endAyahNumber: 5, title: "a", summary: "" },
      { startAyahNumber: 6, endAyahNumber: 10, title: "b", summary: "" },
    ]
    const out = splitSegment(segments, 1, 7)
    expect(out).toHaveLength(3)
    expect(out[1]).toEqual({
      startAyahNumber: 6,
      endAyahNumber: 7,
      title: "b",
      summary: "",
    })
    expect(out[2]).toEqual({
      startAyahNumber: 8,
      endAyahNumber: 10,
      title: "",
      summary: "",
    })
    assertContiguous(out, 10)
  })

  it("returns the original array when atAyahNumber is at the segment end (no second half possible)", () => {
    const seg: EditorSegment = {
      startAyahNumber: 1,
      endAyahNumber: 10,
      title: "Whole",
      summary: "",
    }
    expect(splitSegment([seg], 0, 10)).toEqual([seg])
  })

  it("returns the original array when atAyahNumber is below the segment start", () => {
    const seg: EditorSegment = {
      startAyahNumber: 5,
      endAyahNumber: 10,
      title: "",
      summary: "",
    }
    expect(splitSegment([seg], 0, 3)).toEqual([seg])
  })

  it("returns the original array when index is out of bounds", () => {
    const seg: EditorSegment = {
      startAyahNumber: 1,
      endAyahNumber: 10,
      title: "",
      summary: "",
    }
    expect(splitSegment([seg], 5, 5)).toEqual([seg])
  })
})

describe("mergeWithPrevious", () => {
  it("merges segment[index] into segment[index-1] keeping the previous's title", () => {
    const segments: EditorSegment[] = [
      { startAyahNumber: 1, endAyahNumber: 5, title: "Keep", summary: "k" },
      { startAyahNumber: 6, endAyahNumber: 10, title: "Drop", summary: "" },
    ]
    const out = mergeWithPrevious(segments, 1)
    expect(out).toEqual([
      { startAyahNumber: 1, endAyahNumber: 10, title: "Keep", summary: "k" },
    ])
    assertContiguous(out, 10)
  })

  it("falls back to the target's title when the previous segment's title is empty", () => {
    const segments: EditorSegment[] = [
      { startAyahNumber: 1, endAyahNumber: 5, title: "", summary: "" },
      { startAyahNumber: 6, endAyahNumber: 10, title: "Use me", summary: "s" },
    ]
    const out = mergeWithPrevious(segments, 1)
    expect(out[0].title).toBe("Use me")
    expect(out[0].summary).toBe("s")
  })

  it("is a no-op for the first segment (no previous)", () => {
    const segments: EditorSegment[] = [
      { startAyahNumber: 1, endAyahNumber: 5, title: "a", summary: "" },
      { startAyahNumber: 6, endAyahNumber: 10, title: "b", summary: "" },
    ]
    expect(mergeWithPrevious(segments, 0)).toEqual(segments)
  })
})

describe("mergeWithNext", () => {
  it("merges segment[index] with the following segment", () => {
    const segments: EditorSegment[] = [
      { startAyahNumber: 1, endAyahNumber: 5, title: "Keep", summary: "k" },
      { startAyahNumber: 6, endAyahNumber: 10, title: "Drop", summary: "" },
    ]
    const out = mergeWithNext(segments, 0)
    expect(out).toEqual([
      { startAyahNumber: 1, endAyahNumber: 10, title: "Keep", summary: "k" },
    ])
    assertContiguous(out, 10)
  })

  it("is a no-op for the last segment (no next)", () => {
    const segments: EditorSegment[] = [
      { startAyahNumber: 1, endAyahNumber: 5, title: "a", summary: "" },
      { startAyahNumber: 6, endAyahNumber: 10, title: "b", summary: "" },
    ]
    expect(mergeWithNext(segments, 1)).toEqual(segments)
  })
})

describe("setSegmentTitle / setSegmentSummary", () => {
  it("updates the title of a single segment without touching others", () => {
    const segments: EditorSegment[] = [
      { startAyahNumber: 1, endAyahNumber: 5, title: "a", summary: "" },
      { startAyahNumber: 6, endAyahNumber: 10, title: "b", summary: "" },
    ]
    const out = setSegmentTitle(segments, 0, "renamed")
    expect(out[0].title).toBe("renamed")
    expect(out[1]).toBe(segments[1])
  })

  it("updates the summary of a single segment", () => {
    const segments: EditorSegment[] = [
      { startAyahNumber: 1, endAyahNumber: 5, title: "a", summary: "" },
    ]
    const out = setSegmentSummary(segments, 0, "new")
    expect(out[0].summary).toBe("new")
  })

  it("is a no-op for an out-of-bounds index", () => {
    const segments: EditorSegment[] = [
      { startAyahNumber: 1, endAyahNumber: 5, title: "a", summary: "" },
    ]
    expect(setSegmentTitle(segments, 9, "x")).toEqual(segments)
    expect(setSegmentSummary(segments, -1, "x")).toEqual(segments)
  })
})
