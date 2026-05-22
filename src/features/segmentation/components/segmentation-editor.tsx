"use client"

import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  pointerWithin,
  rectIntersection,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core"
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable"
import { Fragment, useState, type CSSProperties } from "react"
import { PlusIcon, ScissorsIcon, TagsIcon } from "lucide-react"
import { useTranslations } from "next-intl"

import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { toArabicDigits } from "@/features/quran/lib/format"
import { hexToSegmentColors } from "@/lib/color"
import { cn } from "@/lib/utils"
import type { Ayah } from "@/services/quran"
import type { Tag } from "@/services/segmentation"

import type { EditorSegment } from "../lib/editor-state"
import { pickTagsColor } from "../lib/pick-segment-color"
import {
  resolveSegmentIndex,
  segmentDroppableId,
  type SegmentDropData,
  type TagDragData,
  type TagDropData,
} from "../lib/tag-dnd"

import { EditorSegmentTags } from "./editor-segment-tags"
import { TagChip } from "./tag-chip"
import { TagPalette } from "./tag-palette"

type EditorActions = {
  onSplit: (index: number, atAyahNumber: number) => void
  onMergeWithPrev: (index: number) => void
  onMergeWithNext: (index: number) => void
  onUpdateTitle: (index: number, title: string) => void
  onUpdateSummary: (index: number, summary: string) => void
  onAssignTag: (index: number, tag: Tag) => void
  onRemoveTag: (index: number, tagPublicId: string) => void
  onReorderTags: (index: number, fromIdx: number, toIdx: number) => void
}

// Type-aware collision detection. A palette tag can drop anywhere on a segment
// card (pointer first, rect fallback). A segment's own chip only reorders within
// that segment, so we restrict its collisions to that segment's chips —
// otherwise the large card droppable would swallow the reorder.
const collisionDetection: CollisionDetection = (args) => {
  const activeData = args.active.data.current as TagDragData | undefined
  if (activeData?.kind === "segment-tag") {
    const chipContainers = args.droppableContainers.filter((container) => {
      const data = container.data.current as TagDropData | undefined
      return (
        data?.kind === "segment-tag" &&
        data.segmentIndex === activeData.segmentIndex
      )
    })
    return closestCenter({ ...args, droppableContainers: chipContainers })
  }
  const pointerCollisions = pointerWithin(args)
  if (pointerCollisions.length > 0) return pointerCollisions
  return rectIntersection(args)
}

export function SegmentationEditor({
  editorSegments,
  ayahsBySurahNumber,
  actions,
  availableTags,
  workspaceSlug,
}: {
  editorSegments: EditorSegment[]
  ayahsBySurahNumber: Map<number, Ayah>
  actions: EditorActions
  availableTags: Tag[]
  workspaceSlug: string
}) {
  const t = useTranslations("segmentation.reader")
  const tEditor = useTranslations("segmentation.editor")
  const tTags = useTranslations("segmentation.editor.tags")

  const [activeTag, setActiveTag] = useState<Tag | null>(null)
  const [paletteOpen, setPaletteOpen] = useState(false)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 180, tolerance: 6 },
    }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  const handleDragStart = (event: DragStartEvent) => {
    const data = event.active.data.current as TagDragData | undefined
    setActiveTag(data?.tag ?? null)
  }

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveTag(null)
    const { active, over } = event
    if (!over) return
    const activeData = active.data.current as TagDragData | undefined
    const overData = over.data.current as TagDropData | undefined
    if (!activeData) return

    if (activeData.kind === "palette-tag") {
      const targetIndex = resolveSegmentIndex(overData)
      if (targetIndex !== null) actions.onAssignTag(targetIndex, activeData.tag)
      return
    }

    if (
      activeData.kind === "segment-tag" &&
      overData?.kind === "segment-tag" &&
      overData.segmentIndex === activeData.segmentIndex
    ) {
      actions.onReorderTags(
        activeData.segmentIndex,
        activeData.tagIndex,
        overData.tagIndex
      )
    }
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisionDetection}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveTag(null)}
    >
      <aside
        className={cn(
          "hidden xl:block",
          "xl:fixed xl:start-4 xl:top-24 xl:w-60 xl:max-h-[calc(100vh-7rem)] xl:overflow-y-auto",
          "rounded-xl border border-border/40 bg-card/40 p-4"
        )}
      >
        <TagPalette tags={availableTags} workspaceSlug={workspaceSlug} showDragHint />
      </aside>

      <section
        aria-label={t("ayahStreamLabel")}
        className="mx-auto flex max-w-2xl flex-col gap-3"
      >
        {editorSegments.map((seg, i) => {
          const key = `editor-${i}-${seg.startAyahNumber}-${seg.endAyahNumber}`
          const isLast = i === editorSegments.length - 1
          return (
            <Fragment key={key}>
              <EditorSegmentCard
                index={i}
                segment={seg}
                ayahsBySurahNumber={ayahsBySurahNumber}
                ayahLabel={(ayah) =>
                  t("ayahScreenReaderLabel", {
                    ayah: ayah.number_in_surah,
                    surah: ayah.surah_number,
                  })
                }
                actions={actions}
                availableTags={availableTags}
                workspaceSlug={workspaceSlug}
                tEditor={tEditor}
              />
              {isLast ? null : (
                <MergeBetweenButton
                  label={tEditor("mergeWithNeighbor")}
                  onMerge={() => actions.onMergeWithNext(i)}
                />
              )}
            </Fragment>
          )
        })}
      </section>

      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setPaletteOpen(true)}
        className="fixed bottom-4 end-4 z-30 gap-1.5 shadow-md xl:hidden"
      >
        <TagsIcon aria-hidden className="size-4" />
        {tTags("mobileOpen")}
      </Button>

      <Sheet open={paletteOpen} onOpenChange={setPaletteOpen}>
        <SheetContent side="bottom" className="max-h-[70vh] overflow-y-auto">
          <SheetHeader className="p-0">
            <SheetTitle>{tTags("paletteLabel")}</SheetTitle>
            <SheetDescription>{tTags("workspaceScopeNote")}</SheetDescription>
          </SheetHeader>
          <TagPalette
            tags={availableTags}
            workspaceSlug={workspaceSlug}
            showDragHint={false}
          />
        </SheetContent>
      </Sheet>

      <DragOverlay>
        {activeTag ? (
          <TagChip
            tag={activeTag}
            className="cursor-grabbing shadow-lg ring-1 ring-border"
          />
        ) : null}
      </DragOverlay>
    </DndContext>
  )
}

function EditorSegmentCard({
  index,
  segment,
  ayahsBySurahNumber,
  ayahLabel,
  actions,
  availableTags,
  workspaceSlug,
  tEditor,
}: {
  index: number
  segment: EditorSegment
  ayahsBySurahNumber: Map<number, Ayah>
  ayahLabel: (ayah: Ayah) => string
  actions: EditorActions
  availableTags: Tag[]
  workspaceSlug: string
  tEditor: ReturnType<typeof useTranslations>
}) {
  const ayahs: Ayah[] = []
  for (let n = segment.startAyahNumber; n <= segment.endAyahNumber; n += 1) {
    const a = ayahsBySurahNumber.get(n)
    if (a) ayahs.push(a)
  }

  const dropData: SegmentDropData = { kind: "segment", segmentIndex: index }
  const { setNodeRef: setDropRef, isOver } = useDroppable({
    id: segmentDroppableId(index),
    data: dropData,
  })

  const palette = hexToSegmentColors(pickTagsColor(segment.tags))
  const tinted = palette !== null
  const style: CSSProperties | undefined = palette
    ? ({
        "--seg-tint-light": palette.tintLight,
        "--seg-tint-dark": palette.tintDark,
        "--seg-border-light": palette.borderLight,
        "--seg-border-dark": palette.borderDark,
      } as CSSProperties)
    : undefined

  return (
    <article
      ref={setDropRef}
      data-editor-segment-index={index}
      data-editor-segment-start={segment.startAyahNumber}
      data-editor-segment-end={segment.endAyahNumber}
      data-segment-card
      data-tinted={tinted ? "" : undefined}
      style={style}
      className={cn(
        "rounded-2xl border border-dashed border-border/70 bg-card/30 px-4 py-3 transition-shadow md:px-6 md:py-4",
        isOver && "ring-2 ring-foreground/30 ring-offset-2 ring-offset-background"
      )}
    >
      <header className="mb-2 flex items-center justify-between gap-2 text-[0.7rem] uppercase tracking-[0.22em] text-muted-foreground">
        <span>
          {segment.startAyahNumber === segment.endAyahNumber
            ? `${segment.startAyahNumber}`
            : `${segment.startAyahNumber}–${segment.endAyahNumber}`}
        </span>
      </header>

      <div className="mb-3">
        <EditorSegmentTags
          segmentIndex={index}
          assigned={segment.tags}
          availableTags={availableTags}
          workspaceSlug={workspaceSlug}
          onAssign={actions.onAssignTag}
          onRemove={actions.onRemoveTag}
        />
      </div>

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
            ayah.number_in_surah < segment.endAyahNumber ||
            ayahIdx < ayahs.length - 1
          return (
            <li key={ayah.number_global} className="py-4 first:pt-1 last:pb-1">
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

function MergeBetweenButton({
  label,
  onMerge,
}: {
  label: string
  onMerge: () => void
}) {
  return (
    <div className="relative flex justify-center" aria-hidden={false}>
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-1/2 -z-0 h-px -translate-y-1/2 bg-border/40"
      />
      <button
        type="button"
        onClick={onMerge}
        aria-label={label}
        title={label}
        className={cn(
          "relative z-10 inline-flex size-7 items-center justify-center rounded-full",
          "border border-dashed border-border/70 bg-background text-muted-foreground",
          "outline-none transition-colors",
          "hover:border-foreground/60 hover:text-foreground",
          "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1"
        )}
      >
        <PlusIcon aria-hidden className="size-3.5" />
      </button>
    </div>
  )
}
