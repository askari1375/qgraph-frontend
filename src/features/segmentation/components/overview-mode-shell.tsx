"use client"

import { useQuery } from "@tanstack/react-query"
import {
  BookOpenTextIcon,
  Heading1Icon,
  LanguagesIcon,
  ScrollTextIcon,
  type LucideIcon,
} from "lucide-react"
import { useTranslations } from "next-intl"
import { useMemo, useState } from "react"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"
import {
  getAllSurahAyahs,
  listTranslationSources,
  type TranslationSource,
} from "@/services/quran"
import type { SegmentationVersion } from "@/services/segmentation"

import type { SegmentBlock } from "../lib/group-segments"
import {
  buildOverviewBlockContents,
  type OverviewContentMode,
} from "../lib/overview-content"
import { VIEW_OVERVIEW } from "../lib/view-param"

import { OverviewViewport } from "./overview-viewport"
import { SegmentationToolbar } from "./segmentation-toolbar"

const TRANSLATION_SOURCE_QUERY_KEY = [
  "quran",
  "translation-sources",
  "overview",
] as const
const EMPTY_TRANSLATION_SOURCES: TranslationSource[] = []

const CONTENT_MODE_OPTIONS = [
  { value: "text", icon: BookOpenTextIcon },
  { value: "summary", icon: ScrollTextIcon },
  { value: "title", icon: Heading1Icon },
  { value: "translation", icon: LanguagesIcon },
] satisfies Array<{
  value: OverviewContentMode
  icon: LucideIcon
}>

function sourceLabel(source: TranslationSource): string {
  const detail = source.translator || source.language_code
  return detail ? `${source.name} · ${detail}` : source.name
}

function useOverviewTranslationSources(enabled: boolean) {
  return useQuery({
    queryKey: TRANSLATION_SOURCE_QUERY_KEY,
    queryFn: () =>
      listTranslationSources({
        page_size: 200,
        ordering: "language_code,name",
      }),
    enabled,
    staleTime: 60 * 60_000,
  })
}

function useOverviewTranslations({
  surahNumber,
  sourceId,
  enabled,
}: {
  surahNumber: number
  sourceId: number | null
  enabled: boolean
}) {
  return useQuery({
    queryKey: ["quran", "surah-ayahs", surahNumber, "translation", sourceId],
    queryFn: () =>
      getAllSurahAyahs(surahNumber, {
        translation_source_id: sourceId ?? undefined,
      }),
    enabled: enabled && sourceId !== null,
    staleTime: 60 * 60_000,
  })
}

export function OverviewModeShell({
  blocks,
  surahNumber,
  versions,
  currentVersionPublicId,
  source,
  showCustomizeCta,
}: {
  blocks: SegmentBlock[]
  surahNumber: number
  versions: SegmentationVersion[]
  currentVersionPublicId: string
  source?: "personal" | "featured"
  showCustomizeCta?: boolean
}) {
  const [contentMode, setContentMode] =
    useState<OverviewContentMode>("text")
  const [translationSourceId, setTranslationSourceId] = useState("")

  const sourceQuery = useOverviewTranslationSources(
    contentMode === "translation"
  )
  const sources = sourceQuery.data?.results ?? EMPTY_TRANSLATION_SOURCES

  const selectedSourceId = Number(translationSourceId)
  const selectedSource =
    (Number.isFinite(selectedSourceId)
      ? sources.find((source) => source.id === selectedSourceId)
      : null) ??
    sources[0] ??
    null
  const selectedSourceValue = selectedSource ? String(selectedSource.id) : ""

  const translationQuery = useOverviewTranslations({
    surahNumber,
    sourceId: selectedSource?.id ?? null,
    enabled: contentMode === "translation",
  })

  const translationsByAyah = useMemo(() => {
    const map = new Map<number, string>()
    for (const ayah of translationQuery.data ?? []) {
      if (ayah.translation) map.set(ayah.number_global, ayah.translation)
    }
    return map
  }, [translationQuery.data])

  const contents = useMemo(
    () =>
      buildOverviewBlockContents({
        blocks,
        mode: contentMode,
        translationsByAyah,
        translationSource: selectedSource,
      }),
    [blocks, contentMode, selectedSource, translationsByAyah]
  )

  const contentFitKey =
    contentMode === "translation"
      ? ["translation", selectedSource?.id ?? "none"].join(":")
      : contentMode
  const contentReady =
    contentMode !== "translation" ||
    (selectedSource !== null && translationQuery.isSuccess)

  return (
    <>
      <SegmentationToolbar
        versions={versions}
        currentVersionPublicId={currentVersionPublicId}
        view={VIEW_OVERVIEW}
        align="wide"
        source={source}
        showCustomizeCta={showCustomizeCta}
      >
        <OverviewContentModeControl
          mode={contentMode}
          onModeChange={setContentMode}
          sources={sources}
          selectedSourceId={selectedSourceValue}
          onSourceChange={setTranslationSourceId}
          loadingSources={sourceQuery.isLoading || sourceQuery.isFetching}
        />
      </SegmentationToolbar>
      <OverviewViewport
        blocks={blocks}
        contents={contents}
        contentFitKey={contentFitKey}
        contentReady={contentReady}
      />
    </>
  )
}

function OverviewContentModeControl({
  mode,
  onModeChange,
  sources,
  selectedSourceId,
  onSourceChange,
  loadingSources,
}: {
  mode: OverviewContentMode
  onModeChange: (mode: OverviewContentMode) => void
  sources: TranslationSource[]
  selectedSourceId: string
  onSourceChange: (sourceId: string) => void
  loadingSources: boolean
}) {
  const t = useTranslations("segmentation.overview")

  return (
    <div
      data-overview-content-controls
      className="flex flex-wrap items-center gap-2"
    >
      <div
        role="group"
        aria-label={t("contentModeLabel")}
        data-overview-content-mode-toggle
        className={cn(
          "inline-flex shrink-0 items-center gap-0.5 rounded-full border border-border/60 bg-card/60 p-0.5",
          "shadow-sm"
        )}
      >
        {CONTENT_MODE_OPTIONS.map(({ value, icon: Icon }) => {
          const active = mode === value
          return (
            <button
              key={value}
              type="button"
              aria-pressed={active}
              onClick={() => onModeChange(value)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.75rem] font-medium",
                "outline-none transition-colors",
                "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
                active
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
              )}
            >
              <Icon aria-hidden className="size-3.5" />
              {t(`contentMode.${value}`)}
            </button>
          )
        })}
      </div>

      {mode === "translation" ? (
        <Select
          value={selectedSourceId || undefined}
          onValueChange={onSourceChange}
          disabled={loadingSources || sources.length === 0}
        >
          <SelectTrigger
            size="sm"
            aria-label={t("translationSourceLabel")}
            className="min-w-48 max-w-64"
          >
            <SelectValue
              placeholder={
                loadingSources
                  ? t("translationSourceLoading")
                  : t("translationSourcePlaceholder")
              }
            />
          </SelectTrigger>
          <SelectContent align="start">
            {sources.map((source) => (
              <SelectItem key={source.id} value={String(source.id)}>
                {sourceLabel(source)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : null}
    </div>
  )
}
