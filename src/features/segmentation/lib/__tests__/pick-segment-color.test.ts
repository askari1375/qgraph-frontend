import { describe, expect, it } from "vitest"

import type { SegmentWithTags, Tag } from "@/services/segmentation"

import {
  pickPrimaryTag,
  pickSegmentColor,
  pickTagsColor,
} from "../pick-segment-color"

function tag(publicId: string, color: string): Tag {
  return {
    id: 1,
    public_id: publicId,
    workspace: 1,
    name: publicId,
    color,
    description: "",
    origin: "user",
  }
}

const green = tag("green", "#22c55e")
const purple = tag("purple", "#a855f7")
const colorless = tag("none", "")

describe("pickPrimaryTag", () => {
  it("returns the first tag that carries a color", () => {
    expect(pickPrimaryTag([green, purple])).toBe(green)
  })

  it("skips leading colorless tags", () => {
    expect(pickPrimaryTag([colorless, purple])).toBe(purple)
  })

  it("returns null for an empty list", () => {
    expect(pickPrimaryTag([])).toBeNull()
  })

  it("returns null when no tag has a color", () => {
    expect(pickPrimaryTag([colorless])).toBeNull()
  })
})

describe("pickTagsColor", () => {
  it("returns the primary tag's color", () => {
    expect(pickTagsColor([green, purple])).toBe("#22c55e")
  })

  it("returns null when there is no colored tag", () => {
    expect(pickTagsColor([colorless])).toBeNull()
  })
})

describe("pickSegmentColor", () => {
  it("delegates to the segment's tags", () => {
    const segment = {
      tags: [purple, green],
    } as SegmentWithTags
    expect(pickSegmentColor(segment)).toBe("#a855f7")
  })

  it("returns null for an untagged segment", () => {
    const segment = { tags: [] } as unknown as SegmentWithTags
    expect(pickSegmentColor(segment)).toBeNull()
  })
})
