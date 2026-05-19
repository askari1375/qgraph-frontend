"use client"

import { ChevronDownIcon, ChevronUpIcon, ScissorsIcon } from "lucide-react"
import { useTranslations } from "next-intl"

import { toArabicDigits } from "@/features/quran/lib/format"
import { cn } from "@/lib/utils"
import type { Ayah } from "@/services/quran"

import type { EditorSegment } from "../lib/editor-state"

type EditorActions = {
  onSplit: (index: number, atAyahNumber: number) => void
  onMergeWithPrev: (index: number) => void
  onMergeWithNext: (index: number) => void
  onUpdateTitle: (index: number, title: string) => void
  onUpdateSummary: (index: number, summary: string) => void
}

export function SegmentationEditor({
  editorSegments,
  ayahsBySurahNumber,
  actions,
}: {
  editorSegments: EditorSegment[]
  ayahsBySurahNumber: Map<number, Ayah>
  actions: EditorActions
}) {
  const t = useTranslations("segmentation.reader")
  const tToolbar = useTranslations("segmentation.toolbar")
  const tEditor = useTranslations("segmentation.editor")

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
            index={i}
            segment={seg}
            isFirst={i === 0}
            isLast={i === editorSegments.length - 1}
            ayahsBySurahNumber={ayahsBySurahNumber}
            ayahLabel={(ayah) =>
              t("ayahScreenReaderLabel", {
                ayah: ayah.number_in_surah,
                surah: ayah.surah_number,
              })
            }
            actions={actions}
            tEditor={tEditor}
          />
        ))}
      </section>
    </div>
  )
}

function EditorSegmentCard({
  index,
  segment,
  isFirst,
  isLast,
  ayahsBySurahNumber,
  ayahLabel,
  actions,
  tEditor,
}: {
  index: number
  segment: EditorSegment
  isFirst: boolean
  isLast: boolean
  ayahsBySurahNumber: Map<number, Ayah>
  ayahLabel: (ayah: Ayah) => string
  actions: EditorActions
  tEditor: ReturnType<typeof useTranslations>
}) {
  const ayahs: Ayah[] = []
  for (let n = segment.startAyahNumber; n <= segment.endAyahNumber; n += 1) {
    const a = ayahsBySurahNumber.get(n)
    if (a) ayahs.push(a)
  }

  return (
    <article
      data-editor-segment-index={index}
      data-editor-segment-start={segment.startAyahNumber}
      data-editor-segment-end={segment.endAyahNumber}
      className="rounded-2xl border border-dashed border-border/70 bg-card/30 px-4 py-3 md:px-6 md:py-4"
    >
      <header className="mb-2 flex items-center justify-between gap-2 text-[0.7rem] uppercase tracking-[0.22em] text-muted-foreground">
        <span>
          {segment.startAyahNumber === segment.endAyahNumber
            ? `${segment.startAyahNumber}`
            : `${segment.startAyahNumber}–${segment.endAyahNumber}`}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => actions.onMergeWithPrev(index)}
            disabled={isFirst}
            aria-label={tEditor("mergeUp")}
            title={tEditor("mergeUp")}
            className={cn(
              "inline-flex size-7 items-center justify-center rounded-full text-muted-foreground outline-none transition-colors",
              "hover:bg-muted/60 hover:text-foreground",
              "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
              "disabled:opacity-30 disabled:cursor-not-allowed"
            )}
          >
            <ChevronUpIcon aria-hidden className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => actions.onMergeWithNext(index)}
            disabled={isLast}
            aria-label={tEditor("mergeDown")}
            title={tEditor("mergeDown")}
            className={cn(
              "inline-flex size-7 items-center justify-center rounded-full text-muted-foreground outline-none transition-colors",
              "hover:bg-muted/60 hover:text-foreground",
              "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
              "disabled:opacity-30 disabled:cursor-not-allowed"
            )}
          >
            <ChevronDownIcon aria-hidden className="size-4" />
          </button>
        </div>
      </header>

      <div className="mb-3 flex flex-col gap-2 border-y border-border/40 py-3">
        <input
          type="text"
          value={segment.title}
          onChange={(e) => actions.onUpdateTitle(index, e.target.value)}
          placeholder={tEditor("titlePlaceholder")}
          aria-label={tEditor("titlePlaceholder")}
          className={cn(
            "bg-transparent text-sm font-medium tracking-tight text-foreground/90 outline-none",
            "placeholder:text-muted-foreground/60 placeholder:italic",
            "border-b border-transparent focus:border-border/60 focus:placeholder:opacity-0"
          )}
        />
        <textarea
          value={segment.summary}
          onChange={(e) => actions.onUpdateSummary(index, e.target.value)}
          placeholder={tEditor("summaryPlaceholder")}
          aria-label={tEditor("summaryPlaceholder")}
          rows={2}
          className={cn(
            "resize-none bg-transparent text-sm leading-relaxed text-muted-foreground outline-none",
            "placeholder:text-muted-foreground/60 placeholder:italic",
            "border-b border-transparent focus:border-border/60 focus:placeholder:opacity-0"
          )}
        />
      </div>

      <ol role="list" className="divide-y divide-border/30 text-start">
        {ayahs.map((ayah, ayahIdx) => {
          const canSplit =
            ayah.number_in_surah < segment.endAyahNumber || ayahIdx < ayahs.length - 1
          return (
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
              {canSplit ? (
                <div className="mt-2 flex justify-center">
                  <button
                    type="button"
                    onClick={() => actions.onSplit(index, ayah.number_in_surah)}
                    aria-label={tEditor("splitHere")}
                    title={tEditor("splitHere")}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border border-dashed border-border/60 bg-background/60 px-2.5 py-0.5",
                      "text-[0.65rem] uppercase tracking-[0.18em] text-muted-foreground",
                      "outline-none transition-colors",
                      "hover:bg-muted/60 hover:text-foreground",
                      "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1"
                    )}
                  >
                    <ScissorsIcon aria-hidden className="size-3" />
                    {tEditor("splitHere")}
                  </button>
                </div>
              ) : null}
            </li>
          )
        })}
      </ol>
    </article>
  )
}
