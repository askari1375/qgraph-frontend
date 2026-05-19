"use client"

import { ChevronDownIcon } from "lucide-react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useTranslations } from "next-intl"
import { useMemo, useState } from "react"

import { BrandOrnament } from "@/components/brand-mark"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import type { SegmentationVersion } from "@/services/segmentation"

import { useFeaturedActiveVersionForSurah } from "../hooks/use-featured-active-version"
import { useMyVersions } from "../hooks/use-my-versions"

const RECENT_CAP = 10

export function MyVersionsMenu({
  surahNumber,
  currentVersionPublicId,
}: {
  surahNumber: number
  currentVersionPublicId: string
}) {
  const t = useTranslations("segmentation.toolbar")
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [showOlder, setShowOlder] = useState(false)
  const [open, setOpen] = useState(false)

  const { data, isLoading, isError } = useMyVersions({
    surahNumber,
    enabled: true,
  })
  const { data: featuredVersion } = useFeaturedActiveVersionForSurah({
    surahNumber,
    enabled: true,
  })

  const versions = useMemo(() => data ?? [], [data])
  const visible = showOlder ? versions : versions.slice(0, RECENT_CAP)
  const hiddenCount = versions.length - visible.length
  const hasAnyContent = versions.length > 0 || featuredVersion !== null

  const onPick = (publicId: string) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set("v", publicId)
    router.replace(`${pathname}?${params.toString()}`)
    setOpen(false)
  }

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="inline-flex items-center gap-1.5 text-xs"
        >
          <BrandOrnament className="size-2.5 text-muted-foreground/70" />
          {t("myVersionsTrigger")}
          {versions.length > 0 ? (
            <span className="ms-1 text-muted-foreground/80">
              ({versions.length})
            </span>
          ) : null}
          <ChevronDownIcon aria-hidden className="size-3 opacity-70" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="w-72 max-w-[80vw] p-0"
      >
        {isLoading ? (
          <p className="px-3 py-3 text-xs text-muted-foreground">
            {t("myVersionsLoading")}
          </p>
        ) : isError || !hasAnyContent ? (
          <p className="px-3 py-3 text-xs text-muted-foreground">
            {t("myVersionsEmpty")}
          </p>
        ) : (
          <div className="max-h-80 overflow-y-auto">
            {versions.length > 0 ? (
              <ul role="list" className="py-1">
                {visible.map((version) => (
                  <li key={version.public_id}>
                    <MyVersionRow
                      version={version}
                      isCurrent={version.public_id === currentVersionPublicId}
                      activeLabel={t("activeMarkerLabel")}
                      draftLabel={t("draftMarkerLabel")}
                      onPick={() => onPick(version.public_id)}
                    />
                  </li>
                ))}
                {hiddenCount > 0 && !showOlder ? (
                  <li>
                    <button
                      type="button"
                      onClick={() => setShowOlder(true)}
                      className={cn(
                        "block w-full px-3 py-2 text-start text-xs text-muted-foreground",
                        "hover:bg-muted/40 hover:text-foreground outline-none",
                        "focus-visible:bg-muted/40 focus-visible:text-foreground"
                      )}
                    >
                      {t("myVersionsShowOlder")} ({hiddenCount})
                    </button>
                  </li>
                ) : null}
              </ul>
            ) : null}
            {featuredVersion ? (
              <div
                className={
                  versions.length > 0 ? "border-t border-border/40" : ""
                }
              >
                <p className="px-3 pt-2 pb-1 text-[0.6rem] uppercase tracking-[0.18em] text-muted-foreground/80">
                  {t("myVersionsSourceHeading")}
                </p>
                <ul role="list" className="py-1">
                  <li>
                    <FeaturedSourceRow
                      version={featuredVersion}
                      isCurrent={
                        featuredVersion.public_id === currentVersionPublicId
                      }
                      label={t("featuredMarkerLabel")}
                      onPick={() => onPick(featuredVersion.public_id)}
                    />
                  </li>
                </ul>
              </div>
            ) : null}
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function MyVersionRow({
  version,
  isCurrent,
  activeLabel,
  draftLabel,
  onPick,
}: {
  version: SegmentationVersion
  isCurrent: boolean
  activeLabel: string
  draftLabel: string
  onPick: () => void
}) {
  const isActive = version.status === "active"
  const isArchived = version.status === "archived"
  return (
    <button
      type="button"
      onClick={onPick}
      aria-current={isCurrent ? "true" : undefined}
      className={cn(
        "flex w-full items-center justify-between gap-2 px-3 py-2 text-start outline-none transition-colors",
        "hover:bg-muted/40 focus-visible:bg-muted/40",
        isCurrent ? "bg-muted/30" : ""
      )}
    >
      <span className="flex min-w-0 items-center gap-2">
        <span
          aria-hidden
          className={cn(
            "inline-block shrink-0 rounded-full",
            isActive
              ? "size-2 bg-emerald-500 dark:bg-emerald-400"
              : "size-1.5 bg-muted-foreground/40"
          )}
        />
        <span className="min-w-0 truncate text-sm text-foreground/90">
          {version.title || `#${version.public_id.slice(0, 6)}`}
        </span>
      </span>
      <span
        className={cn(
          "ms-2 shrink-0 rounded-full border border-border/60 px-1.5 py-0.5 text-[0.6rem] uppercase tracking-[0.18em]",
          isActive
            ? "border-foreground/40 text-foreground"
            : "text-muted-foreground"
        )}
      >
        {isActive ? activeLabel : isArchived ? "—" : draftLabel}
      </span>
    </button>
  )
}

function FeaturedSourceRow({
  version,
  isCurrent,
  label,
  onPick,
}: {
  version: SegmentationVersion
  isCurrent: boolean
  label: string
  onPick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onPick}
      aria-current={isCurrent ? "true" : undefined}
      className={cn(
        "flex w-full items-center justify-between gap-2 px-3 py-2 text-start outline-none transition-colors",
        "hover:bg-muted/40 focus-visible:bg-muted/40",
        isCurrent ? "bg-muted/30" : ""
      )}
    >
      <span className="flex min-w-0 items-center gap-2">
        <BrandOrnament
          aria-hidden
          className="size-2.5 shrink-0 text-muted-foreground/70"
        />
        <span className="min-w-0 truncate text-sm text-foreground/90">
          {version.title || label}
        </span>
      </span>
      <span className="ms-2 shrink-0 rounded-full border border-border/60 px-1.5 py-0.5 text-[0.6rem] uppercase tracking-[0.18em] text-muted-foreground">
        {label}
      </span>
    </button>
  )
}
