import { getTranslations } from "next-intl/server"

import { BrandOrnament } from "@/components/brand-mark"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { Separator } from "@/components/ui/separator"
import { SURAH_COUNT } from "@/features/quran/lib/constants"
import { BackLink } from "@/features/segmentation/components/back-link"
import { WorkspaceNotFound } from "@/features/segmentation/components/workspace-not-found"
import { WorkspaceSurahPicker } from "@/features/segmentation/components/workspace-surah-picker"
import { listSurahs, type Surah } from "@/services/quran"
import { listPublicWorkspaceVersions } from "@/services/segmentation"
import {
  listWorkspaceVersionsServer,
  resolveWorkspaceServer,
} from "@/services/segmentation/workspaces.server"

type Params = Promise<{ slug: string }>

type PickerData = {
  surahs: Surah[]
  markedSurahNumbers?: ReadonlySet<number>
  kicker: string
  title: string
  subtitle: string
  backToDashboardLabel: string
  backToDashboardAria: string
}

async function loadPublicPicker(
  slug: string,
  workspaceTitle: string
): Promise<PickerData> {
  const t = await getTranslations("segmentation.workspaceReader")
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
  const surahs = surahsPage.results.filter((s) =>
    activeSurahNumbers.has(s.number)
  )
  return {
    surahs,
    kicker: t("pickerKicker", { workspace: workspaceTitle }),
    title: t("pickerTitle"),
    subtitle: t("pickerSubtitle"),
    backToDashboardLabel: t("backToDashboard"),
    backToDashboardAria: t("backToDashboardAria"),
  }
}

async function loadOwnerPicker(
  slug: string,
  workspaceTitle: string
): Promise<PickerData> {
  const t = await getTranslations("segmentation.workspaceReader")
  const [versions, surahsPage] = await Promise.all([
    listWorkspaceVersionsServer(slug, { page_size: 200 }),
    listSurahs({ page_size: SURAH_COUNT, ordering: "number" }),
  ])
  const markedSurahNumbers = new Set(versions.map((v) => v.surah_number))
  return {
    surahs: surahsPage.results,
    markedSurahNumbers,
    kicker: t("ownerPickerKicker", { workspace: workspaceTitle }),
    title: t("ownerPickerTitle"),
    subtitle: t("ownerPickerSubtitle"),
    backToDashboardLabel: t("backToDashboard"),
    backToDashboardAria: t("backToDashboardAria"),
  }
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

  const data =
    resolved.access === "owner"
      ? await loadOwnerPicker(resolved.workspace.slug, resolved.workspace.title)
      : await loadPublicPicker(resolved.workspace.slug, resolved.workspace.title)

  const dashboardHref = `/segmentation?workspace=${encodeURIComponent(resolved.workspace.slug)}`

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <div className="mx-auto max-w-3xl px-6 pt-6">
          <BackLink
            href={dashboardHref}
            label={data.backToDashboardLabel}
            ariaLabel={data.backToDashboardAria}
          />
        </div>
        <section className="mx-auto flex max-w-3xl flex-col items-center gap-6 px-6 pt-10 pb-10 text-center md:pt-16">
          <span className="inline-flex items-center gap-3 text-[0.65rem] uppercase tracking-[0.22em] text-muted-foreground">
            <BrandOrnament className="size-2.5 opacity-70" />
            <span>{data.kicker}</span>
            <BrandOrnament className="size-2.5 opacity-70" />
          </span>
          <h1 className="text-balance text-3xl font-semibold leading-[1.1] tracking-tight md:text-4xl">
            {data.title}
          </h1>
          <p className="max-w-md text-balance text-sm text-muted-foreground md:text-base">
            {data.subtitle}
          </p>
          <Separator className="mt-2 w-12 opacity-60" />
        </section>

        <section className="mx-auto max-w-3xl px-2 pb-24 md:px-6">
          <WorkspaceSurahPicker
            surahs={data.surahs}
            basePath={`/segmentation/${resolved.workspace.slug}/surahs`}
            markedSurahNumbers={data.markedSurahNumbers}
          />
        </section>
      </main>
      <SiteFooter />
    </>
  )
}
