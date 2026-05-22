import type { ReactNode } from "react"

import { useTranslations } from "next-intl"

import { Button } from "@/components/ui/button"

import type { SegmentationView } from "../lib/view-param"

import { SegmentationModeToggle } from "./segmentation-mode-toggle"

export function SegmentationToolbar({
  view,
  align,
  showCustomizeCta,
  onEnterEdit,
  children,
}: {
  view: SegmentationView
  align: "narrow" | "wide"
  showCustomizeCta?: boolean
  onEnterEdit?: () => void
  children?: ReactNode
}) {
  const t = useTranslations("segmentation.toolbar")
  const wrapperWidth = align === "wide" ? "max-w-6xl" : "max-w-2xl"
  return (
    <div
      className={`mx-auto mb-6 flex flex-wrap items-center gap-3 ${wrapperWidth}`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <SegmentationModeToggle current={view} />
        {showCustomizeCta && onEnterEdit ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={onEnterEdit}
            className="text-xs"
          >
            {t("editCta")}
          </Button>
        ) : null}
        {children}
      </div>
    </div>
  )
}
