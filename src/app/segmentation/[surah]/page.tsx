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
import { SurahPager } from "@/features/quran/components/surah-pager"
import {
  SURAH_FATIHA_NUMBER,
  SURAH_TAWBAH_NUMBER,
} from "@/features/quran/lib/constants"
import { parseSurahNumber } from "@/features/quran/lib/parse"
import { OverviewModeShell } from "@/features/segmentation/components/overview-mode-shell"
import { SegmentationReaderShell } from "@/features/segmentation/components/segmentation-reader-shell"
import { SegmentationToolbar } from "@/features/segmentation/components/segmentation-toolbar"
import { SegmentedAyahStream } from "@/features/segmentation/components/segmented-ayah-stream"
import {
  loadOwnedSegmentation,
  loadSegmentation,
} from "@/features/segmentation/lib/load-segmentation"
import {
  parseView,
  VIEW_OVERVIEW,
} from "@/features/segmentation/lib/view-param"
import { getServerSession } from "@/lib/auth/session.server"
import { getSurah } from "@/services/quran"
import {
  getFeaturedWorkspace,
  listSegmentationVersions,
  type SegmentationVersion,
} from "@/services/segmentation"
import {
  getCurrentSegmentationVersion,
  getOwnedSegmentationVersion,
} from "@/services/segmentation/me.server"

type Params = Promise<{ surah: string }>
type Search = Promise<{ v?: string; view?: string }>

async function loadVersions(
  surahNumber: number
): Promise<SegmentationVersion[]> {
  const workspace = await getFeaturedWorkspace()
  const data = await listSegmentationVersions(workspace.slug, {
    surah_number: surahNumber,
    status: "active",
    ordering: "recent",
  })
  return data.results
}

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
  const { surah } = await params
  const number = parseSurahNumber(surah)
  if (number === null) return {}
  try {
    const data = await getSurah(number)
    const name = data.transliteration
    const title = t("title", { number: data.number, name })
    const description = t("description", { number: data.number, name })
    return {
      title,
      description,
      alternates: { canonical: `/segmentation/${data.number}` },
      openGraph: {
        title,
        description,
        url: `/segmentation/${data.number}`,
      },
      twitter: { card: "summary", title, description },
    }
  } catch {
    return {}
  }
}

export default async function SegmentationReaderPage({
  params,
  searchParams,
}: {
  params: Params
  searchParams: Search
}) {
  const { surah } = await params
  const { v, view: rawView } = await searchParams
  const number = parseSurahNumber(surah)
  if (number === null) notFound()

  const view = parseView(rawView)
  const isOverview = view === VIEW_OVERVIEW

  const [data, t, user] = await Promise.all([
    getSurah(number),
    getTranslations("segmentation.reader"),
    getServerSession(),
  ])

  const showBismillah =
    data.number !== SURAH_FATIHA_NUMBER && data.number !== SURAH_TAWBAH_NUMBER

  let versions: SegmentationVersion[] = []
  let currentVersion: SegmentationVersion | null = null
  let source: "personal" | "featured" | undefined
  let showCustomizeCta = false

  if (user) {
    if (v) {
      const owned = await getOwnedSegmentationVersion(v)
      if (owned && owned.surah_number === number) {
        currentVersion = owned
        versions = [owned]
        source = "personal"
        showCustomizeCta = owned.status !== "archived"
      } else {
        const featuredCandidates = await loadVersions(number)
        const featuredMatch = featuredCandidates.find(
          (candidate) => candidate.public_id === v
        )
        if (featuredMatch) {
          currentVersion = featuredMatch
          versions = [featuredMatch]
          source = "featured"
          showCustomizeCta = featuredMatch.status !== "archived"
        }
      }
    }
    if (!currentVersion) {
      const result = await getCurrentSegmentationVersion(number)
      if (result) {
        currentVersion = result.version
        versions = [currentVersion]
        source = result.source
        showCustomizeCta = currentVersion.status !== "archived"
      } else {
        currentVersion = null
        versions = []
      }
    }
  } else {
    versions = await loadVersions(number)
    currentVersion = pickCurrentVersion(versions, v)
  }

  const containerWidth = isOverview ? "max-w-6xl" : "max-w-3xl"

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <article
          aria-labelledby={`surah-${data.number}-name`}
          className={`mx-auto ${containerWidth} px-6 pb-20`}
        >
          <Link
            href="/segmentation"
            aria-label={t("indexLinkAria")}
            className="group mt-6 inline-flex items-center gap-2 text-[0.7rem] uppercase tracking-[0.22em] text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background rounded-sm"
          >
            <ArrowLeft
              aria-hidden
              className="size-3 transition-transform group-hover:-translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:translate-x-0.5"
            />
            {t("indexLinkLabel")}
          </Link>
          <SurahHeader surah={data} i18nNamespace="segmentation.reader" />
          {showBismillah ? <Bismillah /> : null}

          {currentVersion ? (
            <>
              {isOverview ? (
                <OverviewModeContent
                  surahNumber={data.number}
                  versionPublicId={currentVersion.public_id}
                  versions={versions}
                  currentVersionPublicId={currentVersion.public_id}
                  source={source}
                  showCustomizeCta={showCustomizeCta}
                  isOwned={source === "personal"}
                />
              ) : user ? (
                <AuthenticatedReaderShell
                  surahNumber={data.number}
                  surahAyahCount={data.ayah_count ?? null}
                  versions={versions}
                  currentVersion={currentVersion}
                  source={source}
                  isOwned={source === "personal"}
                />
              ) : (
                <>
                  <SegmentationToolbar
                    versions={versions}
                    currentVersionPublicId={currentVersion.public_id}
                    view={view}
                    align="narrow"
                    source={source}
                    showCustomizeCta={showCustomizeCta}
                  />
                  <ReaderModeContent
                    surahNumber={data.number}
                    versionPublicId={currentVersion.public_id}
                  />
                </>
              )}
            </>
          ) : (
            <SegmentationEmptyState />
          )}

          <SurahPager
            current={data.number}
            basePath="/segmentation"
            i18nNamespace="segmentation.reader"
          />
        </article>
      </main>
      <SiteFooter />
    </>
  )
}

async function ReaderModeContent({
  surahNumber,
  versionPublicId,
}: {
  surahNumber: number
  versionPublicId: string
}) {
  const { blocks } = await loadSegmentation(surahNumber, versionPublicId)
  return <SegmentedAyahStream blocks={blocks} />
}

async function AuthenticatedReaderShell({
  surahNumber,
  surahAyahCount,
  versions,
  currentVersion,
  source,
  isOwned,
}: {
  surahNumber: number
  surahAyahCount: number | null
  versions: SegmentationVersion[]
  currentVersion: SegmentationVersion
  source?: "personal" | "featured"
  isOwned: boolean
}) {
  const result = isOwned
    ? await loadOwnedSegmentation(surahNumber, currentVersion.public_id)
    : { blocks: (await loadSegmentation(surahNumber, currentVersion.public_id)).blocks }
  if (!result) return <SegmentationEmptyState />
  const { blocks } = result
  return (
    <SegmentationReaderShell
      blocks={blocks}
      surahAyahCount={surahAyahCount}
      versions={versions}
      currentVersion={currentVersion}
      source={source}
      isAuthenticated
      readBody={<SegmentedAyahStream blocks={blocks} />}
    />
  )
}

async function OverviewModeContent({
  surahNumber,
  versionPublicId,
  versions,
  currentVersionPublicId,
  source,
  showCustomizeCta,
  isOwned,
}: {
  surahNumber: number
  versionPublicId: string
  versions: SegmentationVersion[]
  currentVersionPublicId: string
  source?: "personal" | "featured"
  showCustomizeCta?: boolean
  isOwned: boolean
}) {
  const result = isOwned
    ? await loadOwnedSegmentation(surahNumber, versionPublicId)
    : { blocks: (await loadSegmentation(surahNumber, versionPublicId)).blocks }
  if (!result) return <SegmentationEmptyState />
  const { blocks } = result
  return (
    <OverviewModeShell
      blocks={blocks}
      surahNumber={surahNumber}
      versions={versions}
      currentVersionPublicId={currentVersionPublicId}
      source={source}
      showCustomizeCta={showCustomizeCta}
    />
  )
}

async function SegmentationEmptyState() {
  const t = await getTranslations("segmentation.empty")
  return (
    <section className="mx-auto flex max-w-md flex-col items-center gap-6 py-16 text-center">
      <BrandOrnament className="size-4 text-muted-foreground/70" />
      <h2 className="text-xl font-semibold tracking-tight md:text-2xl">
        {t("title")}
      </h2>
      <p className="text-sm text-muted-foreground">{t("body")}</p>
      <Button variant="outline" asChild>
        <Link href="/segmentation">{t("backToIndex")}</Link>
      </Button>
    </section>
  )
}
