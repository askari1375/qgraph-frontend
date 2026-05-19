"use client"

import { useTranslations } from "next-intl"

import { toArabicDigits } from "@/features/quran/lib/format"
import { cn } from "@/lib/utils"
import type { Ayah } from "@/services/quran"

import type { EditorSegment } from "../lib/editor-state"

export function SegmentationEditor({
  editorSegments,
  ayahsBySurahNumber,
}: {
  editorSegments: EditorSegment[]
  ayahsBySurahNumber: Map<number, Ayah>
}) {
  const t = useTranslations("segmentation.reader")
  const tToolbar = useTranslations("segmentation.toolbar")

  return (
    <div className="relative">
      <p
        aria-live="polite"
        className="mx-auto mb-4 max-w-2xl text-[0.7rem] uppercase tracking-[0.22em] text-muted-foreground"
      >
        {tToolbar("editingStatus")}
      </p>
      <section
        aria-label={t("ayahStreamLabel")}
        className="mx-auto flex max-w-2xl flex-col gap-5"
      >
        {editorSegments.map((seg, i) => (
          <EditorSegmentCard
            key={`editor-${i}-${seg.startAyahNumber}-${seg.endAyahNumber}`}
            segment={seg}
            ayahsBySurahNumber={ayahsBySurahNumber}
            ayahLabel={(ayah) =>
              t("ayahScreenReaderLabel", {
                ayah: ayah.number_in_surah,
                surah: ayah.surah_number,
              })
            }
          />
        ))}
      </section>
    </div>
  )
}

function EditorSegmentCard({
  segment,
  ayahsBySurahNumber,
  ayahLabel,
}: {
  segment: EditorSegment
  ayahsBySurahNumber: Map<number, Ayah>
  ayahLabel: (ayah: Ayah) => string
}) {
  const ayahs: Ayah[] = []
  for (let n = segment.startAyahNumber; n <= segment.endAyahNumber; n += 1) {
    const a = ayahsBySurahNumber.get(n)
    if (a) ayahs.push(a)
  }

  const hasTitle = segment.title.trim().length > 0
  const hasSummary = segment.summary.trim().length > 0

  return (
    <article
      data-editor-segment-start={segment.startAyahNumber}
      data-editor-segment-end={segment.endAyahNumber}
      className="rounded-2xl border border-dashed border-border/70 bg-card/30 px-4 py-3 md:px-6 md:py-4"
    >
      <header className="mb-2 flex items-center gap-2 text-[0.7rem] uppercase tracking-[0.22em] text-muted-foreground">
        <span>
          {segment.startAyahNumber === segment.endAyahNumber
            ? `${segment.startAyahNumber}`
            : `${segment.startAyahNumber}–${segment.endAyahNumber}`}
        </span>
      </header>
      {(hasTitle || hasSummary) && (
        <div className="mb-3 border-y border-border/40 py-2">
          {hasTitle ? (
            <h2 className="text-sm font-medium tracking-tight text-foreground/90">
              {segment.title}
            </h2>
          ) : null}
          {hasSummary ? (
            <p
              className={cn(
                "text-sm leading-relaxed text-muted-foreground",
                hasTitle ? "mt-1" : ""
              )}
            >
              {segment.summary}
            </p>
          ) : null}
        </div>
      )}
      <ol role="list" className="divide-y divide-border/30 text-start">
        {ayahs.map((ayah) => (
          <li
            key={ayah.number_global}
            className="py-4 first:pt-1 last:pb-1"
          >
            <p
              dir="rtl"
              lang="ar"
              className="font-[family-name:var(--font-arabic)] text-2xl leading-[2.15] md:text-[2.1rem] md:leading-[2.1]"
            >
              {ayah.text_ar}
              <span
                aria-hidden
                className="ms-2 inline-flex select-none items-center text-foreground/70"
              >
                {"۝"}
                {toArabicDigits(ayah.number_in_surah)}
              </span>
            </p>
            <span className="sr-only">{ayahLabel(ayah)}</span>
          </li>
        ))}
      </ol>
    </article>
  )
}
