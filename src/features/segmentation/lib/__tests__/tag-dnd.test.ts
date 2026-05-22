import { describe, expect, it } from "vitest"

import {
  paletteDraggableId,
  resolveSegmentIndex,
  segmentDroppableId,
  segmentTagSortableId,
  type SegmentDropData,
  type SegmentTagDragData,
} from "../tag-dnd"

describe("dnd id builders", () => {
  it("builds stable, namespaced ids", () => {
    expect(paletteDraggableId("abc")).toBe("palette:abc")
    expect(segmentDroppableId(2)).toBe("segment-drop:2")
    expect(segmentTagSortableId(2, "abc")).toBe("seg:2:tag:abc")
  })
})

describe("resolveSegmentIndex", () => {
  it("resolves a segment drop zone", () => {
    const data: SegmentDropData = { kind: "segment", segmentIndex: 3 }
    expect(resolveSegmentIndex(data)).toBe(3)
  })

  it("resolves a chip back to its owning segment", () => {
    const data: SegmentTagDragData = {
      kind: "segment-tag",
      segmentIndex: 5,
      tagIndex: 1,
      tag: {
        id: 1,
        public_id: "t",
        workspace: 1,
        name: "t",
        color: "#000",
        description: "",
        origin: "user",
      },
    }
    expect(resolveSegmentIndex(data)).toBe(5)
  })

  it("returns null for undefined data", () => {
    expect(resolveSegmentIndex(undefined)).toBeNull()
  })
})
