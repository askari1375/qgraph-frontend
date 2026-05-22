"use client"

import { MenuIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { useMemo, useState, type ReactNode } from "react"

import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { cn } from "@/lib/utils"
import type { Ayah } from "@/services/quran"
import type { SegmentationVersion, Tag } from "@/services/segmentation"

import { useEditorSession } from "../hooks/use-editor-session"
import { useWorkspaceTags } from "../hooks/use-workspace-tags"
import type { SegmentBlock } from "../lib/group-segments"

import { OverviewModeShell } from "./overview-mode-shell"
import { SegmentationEditorShell } from "./segmentation-editor-shell"
import { SegmentationReaderShell } from "./segmentation-reader-shell"
import { SegmentationVersionsSidebar } from "./segmentation-versions-sidebar"

export function AuthenticatedSegmentationShell({
  isOverview,
  blocks,
  surahNumber,
  surahAyahCount,
  versions,
  currentVersion,
  source,
  workspaceSlug,
  initialTags,
  readBody,
}: {
  isOverview: boolean
  blocks: SegmentBlock[]
  surahNumber: number
  surahAyahCount: number | null
  versions: SegmentationVersion[]
  currentVersion: SegmentationVersion
  source?: "personal" | "featured"
  workspaceSlug: string
  initialTags: Tag[]
  readBody: ReactNode
}) {
  const t = useTranslations("segmentation")

  const ayahsBySurahNumber = useMemo(() => {
    const map = new Map<number, Ayah>()
    for (const block of blocks) {
      for (const ayah of block.ayahs) {
        map.set(ayah.number_in_surah, ayah)
      }
    }
    return map
  }, [blocks])

  const ayahCount = useMemo(() => {
    if (typeof surahAyahCount === "number" && surahAyahCount > 0) {
      return surahAyahCount
    }
    let max = 0
    for (const n of ayahsBySurahNumber.keys()) {
      if (n > max) max = n
    }
    return max
  }, [surahAyahCount, ayahsBySurahNumber])

  const tagsQuery = useWorkspaceTags(workspaceSlug, initialTags)
  const availableTags = tagsQuery.data ?? []

  // Customizing the current version preserves its existing tags (filtered to
  // tags that still belong to this workspace).
  const session = useEditorSession({ blocks, ayahCount, sourceTags: availableTags })
  const [mobileOpen, setMobileOpen] = useState(false)

  if (session.isEditing) {
    return (
      <SegmentationEditorShell
        session={session}
        currentVersion={currentVersion}
        ayahsBySurahNumber={ayahsBySurahNumber}
        workspaceSlug={workspaceSlug}
        availableTags={availableTags}
      />
    )
  }

  return (
    <>
      <div
        className={cn(
          "mx-auto mb-3 flex max-w-2xl items-center",
          isOverview ? "lg:hidden" : "xl:hidden"
        )}
      >
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setMobileOpen(true)}
          className="inline-flex items-center gap-1.5 text-xs"
          aria-label={t("sidebar.mobileOpenLabel")}
        >
          <MenuIcon className="size-4" />
          {t("sidebar.title")}
        </Button>
      </div>

      {isOverview ? (
        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_16rem] lg:items-start lg:gap-6">
          <div className="min-w-0">
            <OverviewModeShell
              blocks={blocks}
              surahNumber={surahNumber}
              versions={versions}
              currentVersionPublicId={currentVersion.public_id}
            />
          </div>
          <aside
            className={cn(
              "hidden lg:block",
              "sticky top-4 max-h-[calc(100vh-2rem)] overflow-y-auto rounded-xl border border-border/40 bg-card/40"
            )}
          >
            <SegmentationVersionsSidebar
              workspaceSlug={workspaceSlug}
              surahNumber={surahNumber}
              currentVersionPublicId={currentVersion.public_id}
            />
          </aside>
        </div>
      ) : (
        <>
          <SegmentationReaderShell
            versions={versions}
            currentVersion={currentVersion}
            source={source}
            isAuthenticated
            workspaceSlug={workspaceSlug}
            readBody={readBody}
            onEnterEdit={session.enter}
          />
          <aside
            className={cn(
              "hidden xl:block",
              "xl:fixed xl:end-4 xl:top-24 xl:w-64",
              "xl:max-h-[calc(100vh-7rem)] overflow-y-auto",
              "rounded-xl border border-border/40 bg-card/40"
            )}
          >
            <SegmentationVersionsSidebar
              workspaceSlug={workspaceSlug}
              surahNumber={surahNumber}
              currentVersionPublicId={currentVersion.public_id}
            />
          </aside>
        </>
      )}

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="start" className="w-72 max-w-[85vw] p-0">
          <SheetHeader className="sr-only">
            <SheetTitle>{t("sidebar.title")}</SheetTitle>
          </SheetHeader>
          <SegmentationVersionsSidebar
            workspaceSlug={workspaceSlug}
            surahNumber={surahNumber}
            currentVersionPublicId={currentVersion.public_id}
            onNavigate={() => setMobileOpen(false)}
          />
        </SheetContent>
      </Sheet>
    </>
  )
}
