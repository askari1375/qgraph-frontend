import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"

import { BrandOrnament } from "@/components/brand-mark"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { Separator } from "@/components/ui/separator"
import { WorkspaceDashboard } from "@/features/segmentation/components/workspace-dashboard"
import { getServerSession } from "@/lib/auth/session.server"
import {
  getFeaturedWorkspace,
  listPublicWorkspaces,
  type Workspace,
} from "@/services/segmentation"
import {
  getMyWorkspaceServer,
  listMyWorkspacesServer,
} from "@/services/segmentation/workspaces.server"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("segmentation")
  const tDash = await getTranslations("segmentation.dashboard")
  return {
    title: t("metaTitle"),
    description: tDash("subtitle"),
    alternates: { canonical: "/segmentation" },
    openGraph: {
      title: t("metaTitle"),
      description: tDash("subtitle"),
      url: "/segmentation",
    },
    twitter: {
      card: "summary",
      title: t("metaTitle"),
      description: tDash("subtitle"),
    },
  }
}

type DashboardData = {
  personal: Workspace[]
  publicWorkspaces: Workspace[]
  initialSelectedSlug: string | null
}

async function loadDashboard(): Promise<DashboardData> {
  const user = await getServerSession()

  if (!user) {
    const [featured, publicPage] = await Promise.all([
      safeFeatured(),
      safePublicList(),
    ])
    const publicWorkspaces = mergeFeaturedFirst(featured, publicPage)
    return {
      personal: [],
      publicWorkspaces,
      initialSelectedSlug: publicWorkspaces[0]?.slug ?? null,
    }
  }

  const [defaultWorkspace, ownedPage, featured, publicPage] = await Promise.all(
    [
      getMyWorkspaceServer(),
      listMyWorkspacesServer(),
      safeFeatured(),
      safePublicList(),
    ]
  )

  const personal = dedupeBySlug(
    defaultWorkspace ? [defaultWorkspace, ...ownedPage] : ownedPage
  )
  const publicWorkspaces = mergeFeaturedFirst(featured, publicPage)
  const initialSelectedSlug =
    personal[0]?.slug ?? publicWorkspaces[0]?.slug ?? null

  return { personal, publicWorkspaces, initialSelectedSlug }
}

async function safeFeatured(): Promise<Workspace | null> {
  try {
    return await getFeaturedWorkspace()
  } catch {
    return null
  }
}

async function safePublicList(): Promise<Workspace[]> {
  try {
    const page = await listPublicWorkspaces({ page_size: 100 })
    return page.results
  } catch {
    return []
  }
}

function mergeFeaturedFirst(
  featured: Workspace | null,
  rest: Workspace[]
): Workspace[] {
  if (!featured) return dedupeBySlug(rest)
  const withoutFeatured = rest.filter((w) => w.slug !== featured.slug)
  return dedupeBySlug([featured, ...withoutFeatured])
}

function dedupeBySlug(workspaces: Workspace[]): Workspace[] {
  const seen = new Set<string>()
  const out: Workspace[] = []
  for (const ws of workspaces) {
    if (seen.has(ws.slug)) continue
    seen.add(ws.slug)
    out.push(ws)
  }
  return out
}

type SearchParams = Promise<{ workspace?: string }>

export default async function SegmentationIndexPage({
  searchParams,
}: {
  searchParams: SearchParams
}) {
  const [search, t, dashboard] = await Promise.all([
    searchParams,
    getTranslations("segmentation.dashboard"),
    loadDashboard(),
  ])

  const accessibleSlugs = new Set<string>([
    ...dashboard.personal.map((w) => w.slug),
    ...dashboard.publicWorkspaces.map((w) => w.slug),
  ])
  const initialSelectedSlug =
    search.workspace && accessibleSlugs.has(search.workspace)
      ? search.workspace
      : dashboard.initialSelectedSlug

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <section className="mx-auto flex max-w-3xl flex-col items-center gap-7 px-6 pt-20 pb-10 text-center md:pt-28 md:pb-14">
          <span className="inline-flex items-center gap-3 text-[0.7rem] uppercase tracking-[0.22em] text-muted-foreground">
            <BrandOrnament className="size-2.5 opacity-70" />
            <span>{t("kicker")}</span>
            <BrandOrnament className="size-2.5 opacity-70" />
          </span>
          <h1 className="text-balance text-3xl font-semibold leading-[1.1] tracking-tight md:text-5xl">
            {t("title")}
          </h1>
          <p className="max-w-md text-balance text-sm text-muted-foreground md:text-base">
            {t("subtitle")}
          </p>
          <Separator className="mt-2 w-12 opacity-60" />
        </section>

        <section className="mx-auto max-w-3xl px-6 pb-24">
          <WorkspaceDashboard
            personalWorkspaces={dashboard.personal}
            publicWorkspaces={dashboard.publicWorkspaces}
            initialSelectedSlug={initialSelectedSlug}
          />
        </section>
      </main>
      <SiteFooter />
    </>
  )
}
