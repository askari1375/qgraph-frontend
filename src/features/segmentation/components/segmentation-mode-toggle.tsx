"use client"

import { AlignLeftIcon, LayoutGridIcon } from "lucide-react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useTranslations } from "next-intl"
import { useTransition } from "react"

import { cn } from "@/lib/utils"

import {
  VIEW_OVERVIEW,
  VIEW_PARAM,
  VIEW_READER,
  type SegmentationView,
} from "../lib/view-param"

export function SegmentationModeToggle({
  current,
}: {
  current: SegmentationView
}) {
  const t = useTranslations("segmentation.overview")
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()

  function setView(next: SegmentationView) {
    if (next === current) return
    const params = new URLSearchParams(searchParams.toString())
    if (next === VIEW_READER) {
      params.delete(VIEW_PARAM)
    } else {
      params.set(VIEW_PARAM, next)
    }
    const query = params.toString()
    startTransition(() => {
      router.replace(`${pathname}${query ? `?${query}` : ""}`, { scroll: false })
    })
  }

  return (
    <div
      role="group"
      aria-label={t("modeLabel")}
      data-segmentation-mode-toggle
      className={cn(
        "inline-flex shrink-0 items-center gap-0.5 rounded-full border border-border/60 bg-card/60 p-0.5",
        "shadow-sm"
      )}
    >
      <ToggleButton
        label={t("reader")}
        icon={<AlignLeftIcon aria-hidden className="size-3.5" />}
        active={current === VIEW_READER}
        disabled={isPending && current !== VIEW_READER}
        onClick={() => setView(VIEW_READER)}
      />
      <ToggleButton
        label={t("overview")}
        icon={<LayoutGridIcon aria-hidden className="size-3.5" />}
        active={current === VIEW_OVERVIEW}
        disabled={isPending && current !== VIEW_OVERVIEW}
        onClick={() => setView(VIEW_OVERVIEW)}
      />
    </div>
  )
}

function ToggleButton({
  label,
  icon,
  active,
  disabled,
  onClick,
}: {
  label: string
  icon: React.ReactNode
  active: boolean
  disabled: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[0.8rem] font-medium",
        "outline-none transition-colors",
        "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
        active
          ? "bg-foreground text-background"
          : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
        "disabled:cursor-not-allowed disabled:opacity-60"
      )}
    >
      {icon}
      {label}
    </button>
  )
}
