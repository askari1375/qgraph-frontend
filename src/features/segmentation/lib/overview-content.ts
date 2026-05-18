import { toArabicDigits } from "@/features/quran/lib/format"
import type { Ayah, TranslationSource } from "@/services/quran"

import type { SegmentBlock } from "./group-segments"

export type OverviewContentMode = "text" | "summary" | "title" | "translation"
export type OverviewTextDirection = "ltr" | "rtl" | "auto"

export type OverviewBlockContent =
  | {
      kind: "ayahs"
      ayahs: Ayah[]
      dir: "rtl"
      lang: "ar"
    }
  | {
      kind: "plain"
      text: string
      dir: OverviewTextDirection
      lang?: string
    }

export type BuildOverviewBlockContentsInput = {
  blocks: readonly SegmentBlock[]
  mode: OverviewContentMode
  translationsByAyah?: ReadonlyMap<number, string>
  translationSource?: TranslationSource | null
}

const RTL_LANGUAGE_PREFIXES = ["ar", "fa", "he", "ur", "ps", "sd", "ug"]

function hasText(value: string | null | undefined): value is string {
  return typeof value === "string" && value.trim().length > 0
}

function directionForLanguage(languageCode: string | undefined): OverviewTextDirection {
  if (!languageCode) return "auto"
  const normalized = languageCode.toLowerCase()
  return RTL_LANGUAGE_PREFIXES.some(
    (prefix) => normalized === prefix || normalized.startsWith(`${prefix}-`)
  )
    ? "rtl"
    : "ltr"
}

export function getOverviewBlockKey(
  block: SegmentBlock,
  fallbackIndex: number
): string {
  if (block.kind === "segment") return `seg-${block.segment.public_id}`
  return `gap-${fallbackIndex}-${block.ayahs[0]?.number_global ?? "x"}`
}

export function getOverviewBlockRangeLabel(block: SegmentBlock): string {
  const first = block.ayahs[0]
  const last = block.ayahs[block.ayahs.length - 1]
  if (!first || !last) return ""
  if (first.number_in_surah === last.number_in_surah) {
    return `${first.number_in_surah}`
  }
  return `${first.number_in_surah}–${last.number_in_surah}`
}

export function makeArabicOverviewContent(
  ayahs: readonly Ayah[]
): OverviewBlockContent {
  return {
    kind: "ayahs",
    ayahs: [...ayahs],
    dir: "rtl",
    lang: "ar",
  }
}

function makeRangeFallback(block: SegmentBlock): OverviewBlockContent {
  return {
    kind: "plain",
    text: getOverviewBlockRangeLabel(block),
    dir: "auto",
  }
}

export function buildOverviewBlockContents({
  blocks,
  mode,
  translationsByAyah = new Map(),
  translationSource = null,
}: BuildOverviewBlockContentsInput): OverviewBlockContent[] {
  return blocks.map((block) => {
    if (mode === "text") return makeArabicOverviewContent(block.ayahs)

    if (mode === "summary") {
      return block.kind === "segment" && hasText(block.segment.summary)
        ? { kind: "plain", text: block.segment.summary.trim(), dir: "auto" }
        : makeRangeFallback(block)
    }

    if (mode === "title") {
      return block.kind === "segment" && hasText(block.segment.title)
        ? { kind: "plain", text: block.segment.title.trim(), dir: "auto" }
        : makeRangeFallback(block)
    }

    const dir = directionForLanguage(translationSource?.language_code)
    const formatNumber = dir === "rtl" ? toArabicDigits : String
    const translatedText = block.ayahs
      .map((ayah) => {
        const text = translationsByAyah.get(ayah.number_global)?.trim()
        if (!hasText(text)) return null
        return `${text} (${formatNumber(ayah.number_in_surah)})`
      })
      .filter(hasText)
      .join(" ")

    if (!hasText(translatedText)) return makeRangeFallback(block)

    return {
      kind: "plain",
      text: translatedText,
      dir,
      lang: translationSource?.language_code,
    }
  })
}
