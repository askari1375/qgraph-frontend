import type { ReactNode } from "react"

import { useTranslations } from "next-intl"

import { Button } from "@/components/ui/button"
import type { SegmentationVersion } from "@/services/segmentation"

import type { SegmentationView } from "../lib/view-param"

import { SegmentationModeToggle } from "./segmentation-mode-toggle"
import { SourceBadge } from "./source-badge"
import { VersionPicker } from "./version-picker"

export function SegmentationToolbar({
  versions,
  currentVersionPublicId,
  view,
  align,
  source,
  showCustomizeCta,
  isEditing,
  onEnterEdit,
  onDiscard,
  onSave,
  isSaving,
  canSave,
  showActivate,
  onActivate,
  isActivating,
  showUseFeatured,
  onUseFeatured,
  isUsingFeatured,
  children,
}: {
  versions: SegmentationVersion[]
  currentVersionPublicId: string
  view: SegmentationView
  align: "narrow" | "wide"
  source?: "personal" | "featured"
  showCustomizeCta?: boolean
  isEditing?: boolean
  onEnterEdit?: () => void
  onDiscard?: () => void
  onSave?: () => void
  isSaving?: boolean
  canSave?: boolean
  showActivate?: boolean
  onActivate?: () => void
  isActivating?: boolean
  showUseFeatured?: boolean
  onUseFeatured?: () => void
  isUsingFeatured?: boolean
  children?: ReactNode
}) {
  const t = useTranslations("segmentation.toolbar")
  const wrapperWidth = align === "wide" ? "max-w-6xl" : "max-w-2xl"
  return (
    <div
      className={`mx-auto mb-6 flex flex-wrap items-center justify-between gap-3 ${wrapperWidth}`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <SegmentationModeToggle current={view} />
        {source === "featured" ? <SourceBadge /> : null}
        {isEditing ? (
          <>
            <Button
              variant="ghost"
              size="sm"
              onClick={onDiscard}
              disabled={isSaving}
              className="text-xs"
            >
              {t("discardEdits")}
            </Button>
            {onSave ? (
              <Button
                variant="default"
                size="sm"
                onClick={onSave}
                disabled={!canSave || isSaving}
                className="text-xs"
              >
                {t("saveDraft")}
              </Button>
            ) : null}
          </>
        ) : (
          <>
            {showActivate && onActivate ? (
              <Button
                variant="default"
                size="sm"
                onClick={onActivate}
                disabled={isActivating}
                className="text-xs"
              >
                {t("useThisVersion")}
              </Button>
            ) : null}
            {showUseFeatured && onUseFeatured ? (
              <Button
                variant="default"
                size="sm"
                onClick={onUseFeatured}
                disabled={isUsingFeatured}
                className="text-xs"
              >
                {t("useFeaturedAsDefault")}
              </Button>
            ) : null}
            {showCustomizeCta ? (
              onEnterEdit ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onEnterEdit}
                  className="text-xs"
                >
                  {t("customizeCta")}
                </Button>
              ) : (
                <Button
                  variant="ghost"
                  size="sm"
                  disabled
                  aria-disabled
                  title={t("customizeComingSoon")}
                  className="text-xs"
                >
                  {t("customizeCta")}
                </Button>
              )
            ) : null}
          </>
        )}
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
