import { ArrowLeft } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { getTranslations } from "next-intl/server"

import { BrandOrnament } from "@/components/brand-mark"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { Button } from "@/components/ui/button"
import { Bismillah } from "@/features/quran/components/bismillah"
import { SurahHeader } from "@/features/quran/components/surah-header"
import {
  SURAH_FATIHA_NUMBER,
  SURAH_TAWBAH_NUMBER,
} from "@/features/quran/lib/constants"
import { parseSurahNumber } from "@/features/quran/lib/parse"
import { AuthenticatedSegmentationShell } from "@/features/segmentation/components/authenticated-segmentation-shell"
import { NewDraftEditor } from "@/features/segmentation/components/new-draft-editor"
import { NewDraftLauncher } from "@/features/segmentation/components/new-draft-launcher"
import { OverviewModeShell } from "@/features/segmentation/components/overview-mode-shell"
import { SegmentationToolbar } from "@/features/segmentation/components/segmentation-toolbar"
import { SegmentedAyahStream } from "@/features/segmentation/components/segmented-ayah-stream"
import { WorkspaceNotFound } from "@/features/segmentation/components/workspace-not-found"
import type { SegmentBlock } from "@/features/segmentation/lib/group-segments"
import {
  loadOwnedSegmentation,
  loadSegmentation,
  loadSourceSegmentation,
} from "@/features/segmentation/lib/load-segmentation"
import {
  parseView,
  VIEW_OVERVIEW,
} from "@/features/segmentation/lib/view-param"
import { getAllSurahAyahs, getSurah, type Ayah } from "@/services/quran"
import {
  listPublicWorkspaceVersions,
  type SegmentationVersion,
} from "@/services/segmentation"
import {
  listWorkspaceVersionsServer,
  resolveWorkspaceServer,
} from "@/services/segmentation/workspaces.server"

type Params = Promise<{ slug: string; surah: string }>
type Search = Promise<{
  v?: string
  view?: string
  new?: string
  source?: string
}>

function pickCurrentVersion(
  versions: SegmentationVersion[],
  requested: string | undefined
): SegmentationVersion | null {
  if (versions.length === 0) return null
  if (requested) {
    const match = versions.find((v) => v.public_id === requested)
    if (match) return match
  }
  return versions[0]
}

export async function generateMetadata({
  params,
}: {
  params: Params
}): Promise<Metadata> {
  const t = await getTranslations("segmentation.readerMetadata")
  const { slug, surah } = await params
  const number = parseSurahNumber(surah)
  if (number === null) return {}
  try {
    const data = await getSurah(number)
    const name = data.transliteration
    const title = t("title", { number: data.number, name })
    const description = t("description", { number: data.number, name })
    const canonical = `/segmentation/${slug}/surahs/${data.number}`
    return {
      title,
      description,
      alternates: { canonical },
      openGraph: { title, description, url: canonical },
      twitter: { card: "summary", title, description },
    }
  } catch {
    return {}
  }
}

export default async function WorkspaceSurahPage({
  params,
  searchParams,
}: {
  params: Params
  searchParams: Search
}) {
  const { slug, surah } = await params
  const { v, view: rawView, new: newParam, source } = await searchParams
  const surahNumber = parseSurahNumber(surah)
  if (surahNumber === null) notFound()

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
    if (newParam === "scratch") {
      return renderNewDraftPage({
        slug: resolved.workspace.slug,
        surahNumber,
        sourcePublicId: null,
      })
    }
    if (source) {
      return renderNewDraftPage({
        slug: resolved.workspace.slug,
        surahNumber,
        sourcePublicId: source,
      })
    }
    return renderOwnerSurahPage({
      slug: resolved.workspace.slug,
      workspaceTitle: resolved.workspace.title,
      surahNumber,
      requestedVersionId: v,
      rawView,
    })
  }

  const view = parseView(rawView)
  const isOverview = view === VIEW_OVERVIEW

  const [data, t, versionsPage] = await Promise.all([
    getSurah(surahNumber),
    getTranslations("segmentation.workspaceReader"),
    listPublicWorkspaceVersions(resolved.workspace.slug, {
      surah_number: surahNumber,
      status: "active",
      ordering: "recent",
    }),
  ])
  const versions = versionsPage.results
  const currentVersion = pickCurrentVersion(versions, v)

  const blocks = currentVersion
    ? (await loadSegmentation(surahNumber, currentVersion.public_id)).blocks
    : null

  const showBismillah =
    data.number !== SURAH_FATIHA_NUMBER && data.number !== SURAH_TAWBAH_NUMBER
  const containerWidth = isOverview ? "max-w-6xl" : "max-w-3xl"
  const surahsBasePath = `/segmentation/${resolved.workspace.slug}/surahs`

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <article
          aria-labelledby={`surah-${data.number}-name`}
          className={`mx-auto ${containerWidth} px-6 pb-20`}
        >
          <Link
            href={surahsBasePath}
            aria-label={t("backToSurahsAria")}
            className="group mt-6 inline-flex items-center gap-2 text-[0.7rem] uppercase tracking-[0.22em] text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background rounded-sm"
          >
            <ArrowLeft
              aria-hidden
              className="size-3 transition-transform group-hover:-translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:translate-x-0.5"
            />
            {t("backToSurahs")}
          </Link>
          <SurahHeader surah={data} i18nNamespace="segmentation.reader" />
          {showBismillah ? <Bismillah /> : null}

          {currentVersion && blocks ? (
            isOverview ? (
              <OverviewModeShell
                blocks={blocks}
                surahNumber={data.number}
                versions={versions}
                currentVersionPublicId={currentVersion.public_id}
              />
            ) : (
              <>
                <SegmentationToolbar
                  versions={versions}
                  currentVersionPublicId={currentVersion.public_id}
                  view={view}
                  align="narrow"
                />
                <SegmentedAyahStream blocks={blocks} />
              </>
            )
          ) : (
            <section className="mx-auto flex max-w-md flex-col items-center gap-6 py-16 text-center">
              <BrandOrnament className="size-4 text-muted-foreground/70" />
              <h2 className="text-xl font-semibold tracking-tight md:text-2xl">
                {t("noActiveVersionTitle")}
              </h2>
              <p className="text-sm text-muted-foreground">
                {t("noActiveVersionBody")}
              </p>
              <Button variant="outline" asChild>
                <Link href={surahsBasePath}>{t("backToSurahs")}</Link>
              </Button>
            </section>
          )}
        </article>
      </main>
      <SiteFooter />
    </>
  )
}

async function renderOwnerSurahPage({
  slug,
  workspaceTitle,
  surahNumber,
  requestedVersionId,
  rawView,
}: {
  slug: string
  workspaceTitle: string
  surahNumber: number
  requestedVersionId: string | undefined
  rawView: string | undefined
}) {
  const view = parseView(rawView)
  const isOverview = view === VIEW_OVERVIEW

  const [data, t, tEditor, versions] = await Promise.all([
    getSurah(surahNumber),
    getTranslations("segmentation.workspaceReader"),
    getTranslations("segmentation.editor"),
    listWorkspaceVersionsServer(slug, {
      surah_number: surahNumber,
      ordering: "-updated_at",
    }),
  ])

  const active = versions.find((v) => v.status === "active") ?? null
  const drafts = versions.filter((v) => v.status === "draft")
  const requested = requestedVersionId
    ? versions.find((v) => v.public_id === requestedVersionId)
    : undefined
  const currentVersion = requested ?? active ?? drafts[0] ?? null

  const result = currentVersion
    ? await loadOwnedSegmentation(surahNumber, currentVersion.public_id)
    : null

  const showBismillah =
    data.number !== SURAH_FATIHA_NUMBER && data.number !== SURAH_TAWBAH_NUMBER
  const surahsBasePath = `/segmentation/${slug}/surahs`
  const containerWidth = isOverview ? "max-w-7xl" : "max-w-3xl"

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <article
          aria-labelledby={`surah-${data.number}-name`}
          className={`mx-auto ${containerWidth} px-6 pb-20`}
        >
          <Link
            href={surahsBasePath}
            aria-label={t("backToSurahsAria")}
            className="group mt-6 inline-flex items-center gap-2 text-[0.7rem] uppercase tracking-[0.22em] text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background rounded-sm"
          >
            <ArrowLeft
              aria-hidden
              className="size-3 transition-transform group-hover:-translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:translate-x-0.5"
            />
            {t("backToSurahs")}
          </Link>
          <SurahHeader surah={data} i18nNamespace="segmentation.reader" />
          {showBismillah ? <Bismillah /> : null}

          {currentVersion && result ? (
            <AuthenticatedSegmentationShell
              isOverview={isOverview}
              blocks={result.blocks}
              surahNumber={data.number}
              surahAyahCount={data.ayah_count ?? null}
              versions={versions}
              currentVersion={currentVersion}
              source="personal"
              workspaceSlug={slug}
              readBody={<SegmentedAyahStream blocks={result.blocks} />}
            />
          ) : (
            <section className="mx-auto flex max-w-md flex-col items-center gap-6 py-16 text-center">
              <BrandOrnament className="size-4 text-muted-foreground/70" />
              <h2 className="text-xl font-semibold tracking-tight md:text-2xl">
                {tEditor("emptyTitle", { workspace: workspaceTitle })}
              </h2>
              <p className="text-sm text-muted-foreground">
                {tEditor("emptyBody")}
              </p>
              <NewDraftLauncher
                workspaceSlug={slug}
                surahNumber={data.number}
              />
            </section>
          )}
        </article>
      </main>
      <SiteFooter />
    </>
  )
}

async function renderNewDraftPage({
  slug,
  surahNumber,
  sourcePublicId,
}: {
  slug: string
  surahNumber: number
  sourcePublicId: string | null
}) {
  const surah = await getSurah(surahNumber)
  const ayahCount = surah.ayah_count ?? 0

  let initialBlocks: SegmentBlock[] = []
  let ayahs: Ayah[] = []
  if (sourcePublicId) {
    const [loaded, ayahList] = await Promise.all([
      loadSourceSegmentation(surahNumber, sourcePublicId),
      getAllSurahAyahs(surahNumber),
    ])
    if (loaded) initialBlocks = loaded.blocks
    ayahs = ayahList
  } else {
    ayahs = await getAllSurahAyahs(surahNumber)
  }

  const surahsBasePath = `/segmentation/${slug}/surahs`
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <article
          aria-labelledby={`surah-${surah.number}-name`}
          className="mx-auto max-w-3xl px-6 pb-20"
        >
          <SurahHeader surah={surah} i18nNamespace="segmentation.reader" />
          <NewDraftEditor
            workspaceSlug={slug}
            surahNumber={surah.number}
            surahAyahCount={ayahCount}
            ayahs={ayahs}
            initialBlocks={initialBlocks}
            sourcePublicId={sourcePublicId}
            backHref={surahsBasePath}
          />
        </article>
      </main>
      <SiteFooter />
    </>
  )
}
