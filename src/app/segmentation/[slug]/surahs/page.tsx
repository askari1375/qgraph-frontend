import { getTranslations } from "next-intl/server"

import { BrandOrnament } from "@/components/brand-mark"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { Separator } from "@/components/ui/separator"
import { SURAH_COUNT } from "@/features/quran/lib/constants"
import { WorkspaceNotFound } from "@/features/segmentation/components/workspace-not-found"
import { WorkspacePlaceholder } from "@/features/segmentation/components/workspace-placeholder"
import { WorkspaceSurahPicker } from "@/features/segmentation/components/workspace-surah-picker"
import { listSurahs, type Surah } from "@/services/quran"
import { listPublicWorkspaceVersions } from "@/services/segmentation"
import { resolveWorkspaceServer } from "@/services/segmentation/workspaces.server"

type Params = Promise<{ slug: string }>

async function loadActiveSurahsForWorkspace(slug: string): Promise<Surah[]> {
  const [versionsPage, surahsPage] = await Promise.all([
    listPublicWorkspaceVersions(slug, {
      status: "active",
      page_size: 200,
      ordering: "surah",
    }),
    listSurahs({ page_size: SURAH_COUNT, ordering: "number" }),
  ])

  const activeSurahNumbers = new Set(
    versionsPage.results.map((v) => v.surah_number)
  )

  return surahsPage.results.filter((s) => activeSurahNumbers.has(s.number))
}

export default async function WorkspaceSurahsPage({
  params,
}: {
  params: Params
}) {
  const { slug } = await params
  const resolved = await resolveWorkspaceServer(slug)

  if (!resolved) {
    return (
      <>
        <SiteHeader />
        <WorkspaceNotFound />
        <SiteFooter />
      </>
    )
  }

  if (resolved.access === "owner") {
    const tPlaceholder = await getTranslations("segmentation.placeholder")
    return (
      <>
        <SiteHeader />
        <WorkspacePlaceholder
          title={tPlaceholder("surahsTitle", {
            workspace: resolved.workspace.title,
          })}
          body={tPlaceholder("surahsBody")}
        />
        <SiteFooter />
      </>
    )
  }

  const [t, surahs] = await Promise.all([
    getTranslations("segmentation.workspaceReader"),
    loadActiveSurahsForWorkspace(resolved.workspace.slug),
  ])

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <section className="mx-auto flex max-w-3xl flex-col items-center gap-6 px-6 pt-20 pb-10 text-center md:pt-28">
          <span className="inline-flex items-center gap-3 text-[0.65rem] uppercase tracking-[0.22em] text-muted-foreground">
            <BrandOrnament className="size-2.5 opacity-70" />
            <span>
              {t("pickerKicker", { workspace: resolved.workspace.title })}
            </span>
            <BrandOrnament className="size-2.5 opacity-70" />
          </span>
          <h1 className="text-balance text-3xl font-semibold leading-[1.1] tracking-tight md:text-4xl">
            {t("pickerTitle")}
          </h1>
          <p className="max-w-md text-balance text-sm text-muted-foreground md:text-base">
            {t("pickerSubtitle")}
          </p>
          <Separator className="mt-2 w-12 opacity-60" />
        </section>

        <section className="mx-auto max-w-3xl px-2 pb-24 md:px-6">
          <WorkspaceSurahPicker
            surahs={surahs}
            basePath={`/segmentation/${resolved.workspace.slug}/surahs`}
          />
        </section>
      </main>
      <SiteFooter />
    </>
  )
}
