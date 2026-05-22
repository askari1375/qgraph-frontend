"use client"

import type { ReactNode } from "react"

import type { SegmentationVersion } from "@/services/segmentation"

import { VIEW_READER } from "../lib/view-param"

import { SegmentationToolbar } from "./segmentation-toolbar"

export function SegmentationReaderShell({
  currentVersion,
  isAuthenticated,
  readBody,
  onEnterEdit,
}: {
  currentVersion: SegmentationVersion
  isAuthenticated: boolean
  readBody: ReactNode
  onEnterEdit?: () => void
}) {
  const canCustomize =
    isAuthenticated && currentVersion.status !== "archived"

  return (
    <>
      <SegmentationToolbar
        view={VIEW_READER}
        align="narrow"
        showCustomizeCta={canCustomize}
        onEnterEdit={onEnterEdit}
      />
      {readBody}
    </>
  )
}
