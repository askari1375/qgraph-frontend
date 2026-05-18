import { ArrowLeft } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { getTranslations } from "next-intl/server"

import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { AyahStream } from "@/features/quran/components/ayah-stream"
import { Bismillah } from "@/features/quran/components/bismillah"
import { SurahHeader } from "@/features/quran/components/surah-header"
import { SurahPager } from "@/features/quran/components/surah-pager"
import {
  SURAH_FATIHA_NUMBER,
  SURAH_TAWBAH_NUMBER,
} from "@/features/quran/lib/constants"
import { parseSurahNumber } from "@/features/quran/lib/parse"
import { getSurah } from "@/services/quran"

type Params = Promise<{ surah: string }>

export async function generateMetadata({
  params,
}: {
  params: Params
}): Promise<Metadata> {
  const t = await getTranslations("quran.readerMetadata")
  const { surah } = await params
  const number = parseSurahNumber(surah)
  if (number === null) return {}
  try {
    const data = await getSurah(number)
    const title = t("title", { transliteration: data.transliteration })
    const description = data.english_name
      ? t("descriptionWithEnglishName", {
          transliteration: data.transliteration,
          englishName: data.english_name,
        })
      : t("description", { transliteration: data.transliteration })
    return {
      title,
      description,
      alternates: { canonical: `/quran/${data.number}` },
      openGraph: {
        title,
        description,
        url: `/quran/${data.number}`,
      },
      twitter: {
        card: "summary",
        title,
        description,
      },
    }
  } catch {
    return {}
  }
}

export default async function SurahReaderPage({ params }: { params: Params }) {
  const { surah } = await params
  const number = parseSurahNumber(surah)
  if (number === null) notFound()

  const [data, t] = await Promise.all([
    getSurah(number),
    getTranslations("quran.reader"),
  ])

  const showBismillah =
    data.number !== SURAH_FATIHA_NUMBER && data.number !== SURAH_TAWBAH_NUMBER

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <article
          aria-labelledby={`surah-${data.number}-name`}
          className="mx-auto max-w-3xl px-6 pb-20"
        >
          <Link
            href="/quran"
            aria-label={t("indexLinkAria")}
            className="group mt-6 inline-flex items-center gap-2 text-[0.7rem] uppercase tracking-[0.22em] text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background rounded-sm"
          >
            <ArrowLeft
              aria-hidden
              className="size-3 transition-transform group-hover:-translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:translate-x-0.5"
            />
            {t("indexLinkLabel")}
          </Link>
          <SurahHeader surah={data} />
          {showBismillah ? <Bismillah /> : null}
          <AyahStream surahNumber={data.number} />
          <SurahPager current={data.number} />
        </article>
      </main>
      <SiteFooter />
    </>
  )
}
