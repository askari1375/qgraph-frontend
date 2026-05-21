"use client"

import { ArrowRight, ChevronDown, Hash, Library } from "lucide-react"
import { useTranslations } from "next-intl"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useMemo } from "react"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import type { Workspace } from "@/services/segmentation/types"

export type WorkspaceDashboardProps = {
  personalWorkspaces: Workspace[]
  publicWorkspaces: Workspace[]
  initialSelectedSlug: string | null
}

export function WorkspaceDashboard({
  personalWorkspaces,
  publicWorkspaces,
  initialSelectedSlug,
}: WorkspaceDashboardProps) {
  const t = useTranslations("segmentation.dashboard")
  const router = useRouter()
  const searchParams = useSearchParams()

  const allWorkspaces = useMemo(
    () => [...personalWorkspaces, ...publicWorkspaces],
    [personalWorkspaces, publicWorkspaces]
  )

  const urlSlug = searchParams.get("workspace")
  const selectedSlug = useMemo(() => {
    if (urlSlug && allWorkspaces.some((w) => w.slug === urlSlug)) {
      return urlSlug
    }
    return initialSelectedSlug
  }, [urlSlug, allWorkspaces, initialSelectedSlug])

  const handleSelect = (slug: string) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set("workspace", slug)
    router.replace(`/segmentation?${params.toString()}`, { scroll: false })
  }

  const selected = useMemo(
    () => allWorkspaces.find((w) => w.slug === selectedSlug) ?? null,
    [allWorkspaces, selectedSlug]
  )

  if (!selected) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-3 rounded-xl border border-dashed border-border/60 px-6 py-12 text-center">
        <h2 className="text-base font-medium tracking-tight">
          {t("emptyState.title")}
        </h2>
        <p className="text-sm text-muted-foreground">{t("emptyState.body")}</p>
      </div>
    )
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8">
      <CurrentWorkspaceCard
        selected={selected}
        canSwitch={allWorkspaces.length > 1}
        personalWorkspaces={personalWorkspaces}
        publicWorkspaces={publicWorkspaces}
        onSelect={handleSelect}
      />

      <div className="flex flex-col gap-3">
        <span className="text-[0.65rem] uppercase tracking-[0.22em] text-muted-foreground">
          {t("inThisWorkspace")}
        </span>
        <div className="grid gap-4 sm:grid-cols-2">
          <DashboardCard
            href={`/segmentation/${selected.slug}/surahs`}
            icon={<Library className="size-5" aria-hidden />}
            title={t("cards.surahsTitle")}
            description={t("cards.surahsDescription")}
            cta={t("cards.surahsCta")}
          />
          <DashboardCard
            href={`/segmentation/${selected.slug}/tags`}
            icon={<Hash className="size-5" aria-hidden />}
            title={t("cards.tagsTitle")}
            description={t("cards.tagsDescription")}
            cta={t("cards.tagsCta")}
          />
        </div>
      </div>
    </div>
  )
}

function CurrentWorkspaceCard({
  selected,
  canSwitch,
  personalWorkspaces,
  publicWorkspaces,
  onSelect,
}: {
  selected: Workspace
  canSwitch: boolean
  personalWorkspaces: Workspace[]
  publicWorkspaces: Workspace[]
  onSelect: (slug: string) => void
}) {
  const t = useTranslations("segmentation.dashboard")
  const description = selected.description.trim()

  return (
    <Card>
      <CardHeader className="grid-cols-[1fr_auto] items-start">
        <span className="text-[0.65rem] uppercase tracking-[0.22em] text-muted-foreground">
          {t("currentWorkspaceLabel")}
        </span>
        {canSwitch ? (
          <div className="col-start-2 row-start-1 self-start justify-self-end">
            <WorkspaceSwitcher
              personalWorkspaces={personalWorkspaces}
              publicWorkspaces={publicWorkspaces}
              onSelect={onSelect}
            />
          </div>
        ) : null}
        <div className="col-start-1 flex flex-wrap items-center gap-2">
          <CardTitle className="text-lg">{selected.title}</CardTitle>
          <WorkspaceBadge workspace={selected} />
        </div>
      </CardHeader>
      {description ? (
        <CardContent>
          <CardDescription>{description}</CardDescription>
        </CardContent>
      ) : null}
    </Card>
  )
}

function WorkspaceSwitcher({
  personalWorkspaces,
  publicWorkspaces,
  onSelect,
}: {
  personalWorkspaces: Workspace[]
  publicWorkspaces: Workspace[]
  onSelect: (slug: string) => void
}) {
  const t = useTranslations("segmentation.dashboard")

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="gap-1.5 text-xs text-muted-foreground hover:text-foreground"
        >
          {t("switch")}
          <ChevronDown className="size-3.5 opacity-70" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="min-w-[16rem]">
        {personalWorkspaces.length > 0 && (
          <>
            <DropdownMenuLabel className="text-[0.65rem] uppercase tracking-[0.18em] text-muted-foreground">
              {t("personalGroup")}
            </DropdownMenuLabel>
            {personalWorkspaces.map((ws) => (
              <DropdownMenuItem
                key={ws.slug}
                onSelect={() => onSelect(ws.slug)}
                className="gap-2"
              >
                <span className="truncate">{ws.title}</span>
                <WorkspaceBadge workspace={ws} />
              </DropdownMenuItem>
            ))}
          </>
        )}
        {personalWorkspaces.length > 0 && publicWorkspaces.length > 0 && (
          <DropdownMenuSeparator />
        )}
        {publicWorkspaces.length > 0 && (
          <>
            <DropdownMenuLabel className="text-[0.65rem] uppercase tracking-[0.18em] text-muted-foreground">
              {t("publicGroup")}
            </DropdownMenuLabel>
            {publicWorkspaces.map((ws) => (
              <DropdownMenuItem
                key={ws.slug}
                onSelect={() => onSelect(ws.slug)}
                className="gap-2"
              >
                <span className="truncate">{ws.title}</span>
                <WorkspaceBadge workspace={ws} />
              </DropdownMenuItem>
            ))}
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function WorkspaceBadge({ workspace }: { workspace: Workspace }) {
  const t = useTranslations("segmentation.dashboard")

  if (workspace.is_featured) {
    return <Badge tone="primary">{t("featuredBadge")}</Badge>
  }
  if (workspace.is_default) {
    return <Badge tone="muted">{t("defaultBadge")}</Badge>
  }
  if (workspace.visibility === "public") {
    return <Badge tone="muted">{t("publicBadge")}</Badge>
  }
  return null
}

function Badge({
  tone,
  children,
}: {
  tone: "primary" | "muted"
  children: React.ReactNode
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[0.6rem] font-medium uppercase tracking-wider",
        tone === "primary"
          ? "bg-primary/10 text-primary"
          : "bg-muted text-muted-foreground"
      )}
    >
      {children}
    </span>
  )
}

function DashboardCard({
  href,
  icon,
  title,
  description,
  cta,
}: {
  href: string
  icon: React.ReactNode
  title: string
  description: string
  cta: string
}) {
  return (
    <Link
      href={href}
      className="group block rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      <Card className="h-full transition-shadow group-hover:ring-foreground/20 group-focus-visible:ring-foreground/20">
        <CardHeader>
          <div className="mb-1 flex size-9 items-center justify-center rounded-lg bg-muted text-foreground/80">
            {icon}
          </div>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <span className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground/80 transition-colors group-hover:text-foreground">
            {cta}
            <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden />
          </span>
        </CardContent>
      </Card>
    </Link>
  )
}
