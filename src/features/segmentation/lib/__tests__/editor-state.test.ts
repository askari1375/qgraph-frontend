import { describe, expect, it } from "vitest"

import type { Ayah } from "@/services/quran"
import type { SegmentWithTags, Tag } from "@/services/segmentation"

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

function tag(id: string, color = "#22c55e"): Tag {
  return {
    id: Number.parseInt(id.replace(/\D/g, ""), 10) || 1,
    public_id: id,
    workspace: 1,
    name: id,
    color,
    description: "",
    origin: "user",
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
      { startAyahNumber: 1, endAyahNumber: 5, title: "", summary: "", tags: [] },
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
      {
        startAyahNumber: 1,
        endAyahNumber: 5,
        title: "Opening",
        summary: "open",
        tags: [],
      },
      {
        startAyahNumber: 6,
        endAyahNumber: 10,
        title: "Middle",
        summary: "",
        tags: [],
      },
    ])
  })

  it("drops source tags when no sourceTags allow-list is provided", () => {
    const blocks = [segmentBlock(1, 5, { tags: [tag("creation")] })]
    const out = blocksToEditorSegments(blocks, 5)
    expect(out[0].tags).toEqual([])
  })

  it("carries only source tags present in the workspace allow-list", () => {
    const creation = tag("creation")
    const foreign = tag("foreign")
    const blocks = [
      segmentBlock(1, 5, { tags: [creation, foreign] }),
    ]
    const out = blocksToEditorSegments(blocks, 5, [creation])
    expect(out[0].tags).toEqual([creation])
  })

  it("converts gaps into untitled editor segments", () => {
    const blocks = [
      segmentBlock(1, 3, { title: "First" }),
      gapBlock(4, 6),
      segmentBlock(7, 10, { title: "Last" }),
    ]
    const out = blocksToEditorSegments(blocks, 10)
    expect(out).toEqual([
      {
        startAyahNumber: 1,
        endAyahNumber: 3,
        title: "First",
        summary: "",
        tags: [],
      },
      { startAyahNumber: 4, endAyahNumber: 6, title: "", summary: "", tags: [] },
      {
        startAyahNumber: 7,
        endAyahNumber: 10,
        title: "Last",
        summary: "",
        tags: [],
      },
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
      tags: [],
    })
    expect(out[1]).toEqual({
      startAyahNumber: 3,
      endAyahNumber: 5,
      title: "Late",
      summary: "",
      tags: [],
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
      tags: [],
    })
  })

  it("produces a contiguous full-coverage array for any input", () => {
    const blocks = [segmentBlock(2, 4, { title: "Mid" }), gapBlock(7, 8)]
    const out = blocksToEditorSegments(blocks, 10)
    expect(out[0].startAyahNumber).toBe(1)
    expect(out[out.length - 1].endAyahNumber).toBe(10)
    for (let i = 1; i < out.length; i += 1) {
      expect(out[i].startAyahNumber).toBe(out[i - 1].endAyahNumber + 1)
    }
  })
})

function emptyTags(): Tag[] {
  return []
}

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
      tags: emptyTags(),
    }
    const out = splitSegment([seg], 0, 5)
    expect(out).toEqual([
      {
        startAyahNumber: 1,
        endAyahNumber: 5,
        title: "Whole",
        summary: "all",
        tags: [],
      },
      { startAyahNumber: 6, endAyahNumber: 10, title: "", summary: "", tags: [] },
    ])
    assertContiguous(out, 10)
  })

  it("copies the segment's tags onto both halves", () => {
    const creation = tag("creation")
    const seg: EditorSegment = {
      startAyahNumber: 1,
      endAyahNumber: 10,
      title: "",
      summary: "",
      tags: [creation],
    }
    const out = splitSegment([seg], 0, 5)
    expect(out[0].tags).toEqual([creation])
    expect(out[1].tags).toEqual([creation])
  })

  it("splits in the middle of a multi-segment array", () => {
    const segments: EditorSegment[] = [
      { startAyahNumber: 1, endAyahNumber: 5, title: "a", summary: "", tags: [] },
      { startAyahNumber: 6, endAyahNumber: 10, title: "b", summary: "", tags: [] },
    ]
    const out = splitSegment(segments, 1, 7)
    expect(out).toHaveLength(3)
    expect(out[1]).toEqual({
      startAyahNumber: 6,
      endAyahNumber: 7,
      title: "b",
      summary: "",
      tags: [],
    })
    expect(out[2]).toEqual({
      startAyahNumber: 8,
      endAyahNumber: 10,
      title: "",
      summary: "",
      tags: [],
    })
    assertContiguous(out, 10)
  })

  it("returns the original array when atAyahNumber is at the segment end", () => {
    const seg: EditorSegment = {
      startAyahNumber: 1,
      endAyahNumber: 10,
      title: "Whole",
      summary: "",
      tags: [],
    }
    expect(splitSegment([seg], 0, 10)).toEqual([seg])
  })

  it("returns the original array when atAyahNumber is below the segment start", () => {
    const seg: EditorSegment = {
      startAyahNumber: 5,
      endAyahNumber: 10,
      title: "",
      summary: "",
      tags: [],
    }
    expect(splitSegment([seg], 0, 3)).toEqual([seg])
  })

  it("returns the original array when index is out of bounds", () => {
    const seg: EditorSegment = {
      startAyahNumber: 1,
      endAyahNumber: 10,
      title: "",
      summary: "",
      tags: [],
    }
    expect(splitSegment([seg], 5, 5)).toEqual([seg])
  })
})

describe("mergeWithPrevious", () => {
  it("merges segment[index] into segment[index-1] keeping the previous's title", () => {
    const segments: EditorSegment[] = [
      {
        startAyahNumber: 1,
        endAyahNumber: 5,
        title: "Keep",
        summary: "k",
        tags: [],
      },
      {
        startAyahNumber: 6,
        endAyahNumber: 10,
        title: "Drop",
        summary: "",
        tags: [],
      },
    ]
    const out = mergeWithPrevious(segments, 1)
    expect(out).toEqual([
      {
        startAyahNumber: 1,
        endAyahNumber: 10,
        title: "Keep",
        summary: "k",
        tags: [],
      },
    ])
    assertContiguous(out, 10)
  })

  it("unions the two segments' tags, deduping by public_id and keeping order", () => {
    const a = tag("a")
    const b = tag("b")
    const segments: EditorSegment[] = [
      { startAyahNumber: 1, endAyahNumber: 5, title: "", summary: "", tags: [a] },
      {
        startAyahNumber: 6,
        endAyahNumber: 10,
        title: "",
        summary: "",
        tags: [a, b],
      },
    ]
    const out = mergeWithPrevious(segments, 1)
    expect(out[0].tags).toEqual([a, b])
  })

  it("falls back to the target's title when the previous segment's title is empty", () => {
    const segments: EditorSegment[] = [
      { startAyahNumber: 1, endAyahNumber: 5, title: "", summary: "", tags: [] },
      {
        startAyahNumber: 6,
        endAyahNumber: 10,
        title: "Use me",
        summary: "s",
        tags: [],
      },
    ]
    const out = mergeWithPrevious(segments, 1)
    expect(out[0].title).toBe("Use me")
    expect(out[0].summary).toBe("s")
  })

  it("is a no-op for the first segment (no previous)", () => {
    const segments: EditorSegment[] = [
      { startAyahNumber: 1, endAyahNumber: 5, title: "a", summary: "", tags: [] },
      { startAyahNumber: 6, endAyahNumber: 10, title: "b", summary: "", tags: [] },
    ]
    expect(mergeWithPrevious(segments, 0)).toEqual(segments)
  })
})

describe("mergeWithNext", () => {
  it("merges segment[index] with the following segment", () => {
    const segments: EditorSegment[] = [
      {
        startAyahNumber: 1,
        endAyahNumber: 5,
        title: "Keep",
        summary: "k",
        tags: [],
      },
      {
        startAyahNumber: 6,
        endAyahNumber: 10,
        title: "Drop",
        summary: "",
        tags: [],
      },
    ]
    const out = mergeWithNext(segments, 0)
    expect(out).toEqual([
      {
        startAyahNumber: 1,
        endAyahNumber: 10,
        title: "Keep",
        summary: "k",
        tags: [],
      },
    ])
    assertContiguous(out, 10)
  })

  it("is a no-op for the last segment (no next)", () => {
    const segments: EditorSegment[] = [
      { startAyahNumber: 1, endAyahNumber: 5, title: "a", summary: "", tags: [] },
      { startAyahNumber: 6, endAyahNumber: 10, title: "b", summary: "", tags: [] },
    ]
    expect(mergeWithNext(segments, 1)).toEqual(segments)
  })
})

describe("setSegmentTitle / setSegmentSummary", () => {
  it("updates the title of a single segment without touching others", () => {
    const segments: EditorSegment[] = [
      { startAyahNumber: 1, endAyahNumber: 5, title: "a", summary: "", tags: [] },
      { startAyahNumber: 6, endAyahNumber: 10, title: "b", summary: "", tags: [] },
    ]
    const out = setSegmentTitle(segments, 0, "renamed")
    expect(out[0].title).toBe("renamed")
    expect(out[1]).toBe(segments[1])
  })

  it("updates the summary of a single segment", () => {
    const segments: EditorSegment[] = [
      { startAyahNumber: 1, endAyahNumber: 5, title: "a", summary: "", tags: [] },
    ]
    const out = setSegmentSummary(segments, 0, "new")
    expect(out[0].summary).toBe("new")
  })

  it("is a no-op for an out-of-bounds index", () => {
    const segments: EditorSegment[] = [
      { startAyahNumber: 1, endAyahNumber: 5, title: "a", summary: "", tags: [] },
    ]
    expect(setSegmentTitle(segments, 9, "x")).toEqual(segments)
    expect(setSegmentSummary(segments, -1, "x")).toEqual(segments)
  })
})

describe("assignTagToSegment", () => {
  const base: EditorSegment[] = [
    { startAyahNumber: 1, endAyahNumber: 5, title: "", summary: "", tags: [] },
  ]

  it("appends a tag to the target segment", () => {
    const creation = tag("creation")
    const out = assignTagToSegment(base, 0, creation)
    expect(out[0].tags).toEqual([creation])
  })

  it("is a no-op when the tag is already assigned", () => {
    const creation = tag("creation")
    const segments: EditorSegment[] = [{ ...base[0], tags: [creation] }]
    const out = assignTagToSegment(segments, 0, creation)
    expect(out).toBe(segments)
  })

  it("is a no-op for an out-of-bounds index", () => {
    expect(assignTagToSegment(base, 9, tag("x"))).toBe(base)
  })
})

describe("removeTagFromSegment", () => {
  it("removes the matching tag", () => {
    const a = tag("a")
    const b = tag("b")
    const segments: EditorSegment[] = [
      { startAyahNumber: 1, endAyahNumber: 5, title: "", summary: "", tags: [a, b] },
    ]
    const out = removeTagFromSegment(segments, 0, "a")
    expect(out[0].tags).toEqual([b])
  })

  it("is a no-op when the tag is not present", () => {
    const segments: EditorSegment[] = [
      { startAyahNumber: 1, endAyahNumber: 5, title: "", summary: "", tags: [] },
    ]
    expect(removeTagFromSegment(segments, 0, "missing")).toBe(segments)
  })
})

describe("reorderSegmentTags", () => {
  const a = tag("a")
  const b = tag("b")
  const c = tag("c")
  const segments: EditorSegment[] = [
    {
      startAyahNumber: 1,
      endAyahNumber: 5,
      title: "",
      summary: "",
      tags: [a, b, c],
    },
  ]

  it("moves a tag from one position to another", () => {
    const out = reorderSegmentTags(segments, 0, 2, 0)
    expect(out[0].tags).toEqual([c, a, b])
  })

  it("is a no-op when from equals to", () => {
    expect(reorderSegmentTags(segments, 0, 1, 1)).toBe(segments)
  })

  it("is a no-op for out-of-range indices", () => {
    expect(reorderSegmentTags(segments, 0, 0, 9)).toBe(segments)
    expect(reorderSegmentTags(segments, 9, 0, 1)).toBe(segments)
  })
})
