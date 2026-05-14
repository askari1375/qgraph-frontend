import { describe, expect, it } from "vitest"

import type { Ayah } from "@/services/quran"
import type { SegmentWithTags } from "@/services/segmentation"

import type { SegmentBlock } from "../group-segments"
import {
  buildOverviewBlockContents,
  getOverviewBlockRangeLabel,
} from "../overview-content"

function ayah(n: number): Ayah {
  return {
    number_global: 1000 + n,
    surah_number: 2,
    number_in_surah: n,
    text_ar: `آية ${n}`,
  }
}

function segment(overrides: Partial<SegmentWithTags> = {}): SegmentWithTags {
  return {
    id: 1,
    public_id: "seg-1",
    start_ayah: 1001,
    end_ayah: 1002,
    title: "Creation",
    summary: "A summary",
    origin: "ai",
    tags: [],
    ...overrides,
  }
}

const blocks: SegmentBlock[] = [
  { kind: "segment", segment: segment(), ayahs: [ayah(1), ayah(2)] },
  { kind: "gap", ayahs: [ayah(3)] },
]

describe("overview content", () => {
  it("keeps Arabic text mode as ayah content", () => {
    const contents = buildOverviewBlockContents({ blocks, mode: "text" })
    expect(contents[0]).toMatchObject({ kind: "ayahs", dir: "rtl", lang: "ar" })
  })

  it("uses summaries and falls back to ayah ranges for gaps", () => {
    const contents = buildOverviewBlockContents({ blocks, mode: "summary" })
    expect(contents[0]).toMatchObject({ kind: "plain", text: "A summary" })
    expect(contents[1]).toMatchObject({ kind: "plain", text: "3" })
  })

  it("uses titles and falls back when segment title is missing", () => {
    const contents = buildOverviewBlockContents({
      blocks: [
        {
          kind: "segment",
          segment: segment({ title: "" }),
          ayahs: [ayah(1), ayah(2)],
        },
      ],
      mode: "title",
    })
    expect(contents[0]).toMatchObject({ kind: "plain", text: "1–2" })
  })

  it("joins translations by ayah global number", () => {
    const translations = new Map([
      [1001, "First translation"],
      [1002, "Second translation"],
    ])
    const contents = buildOverviewBlockContents({
      blocks,
      mode: "translation",
      translationsByAyah: translations,
      translationSource: {
        id: 10,
        name: "English",
        language_code: "en",
        external_id: "en.test",
      },
    })

    expect(contents[0]).toMatchObject({
      kind: "plain",
      text: "First translation Second translation",
      dir: "ltr",
      lang: "en",
    })
  })

  it("formats block ranges", () => {
    expect(getOverviewBlockRangeLabel(blocks[0])).toBe("1–2")
    expect(getOverviewBlockRangeLabel(blocks[1])).toBe("3")
  })
})
