import type { ReactNode } from "react"

import type { SegmentationVersion } from "@/services/segmentation"

import type { SegmentationView } from "../lib/view-param"

import { SegmentationModeToggle } from "./segmentation-mode-toggle"
import { VersionPicker } from "./version-picker"

export function SegmentationToolbar({
  versions,
  currentVersionPublicId,
  view,
  align,
  children,
}: {
  versions: SegmentationVersion[]
  currentVersionPublicId: string
  view: SegmentationView
  align: "narrow" | "wide"
  children?: ReactNode
}) {
  const wrapperWidth = align === "wide" ? "max-w-6xl" : "max-w-2xl"
  return (
    <div
      className={`mx-auto mb-6 flex flex-wrap items-center justify-between gap-3 ${wrapperWidth}`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <SegmentationModeToggle current={view} />
        {children}
      </div>
      <div className="ms-auto flex items-center">
        <VersionPicker
          versions={versions}
          currentPublicId={currentVersionPublicId}
        />
      </div>
    </div>
  )
}
