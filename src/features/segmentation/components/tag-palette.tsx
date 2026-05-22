"use client"

import { useDraggable } from "@dnd-kit/core"
import { useTranslations } from "next-intl"

import { cn } from "@/lib/utils"
import type { Tag } from "@/services/segmentation"

import { paletteDraggableId, type PaletteDragData } from "../lib/tag-dnd"

import { CreateTagPopover } from "./create-tag-popover"
import { TagChip } from "./tag-chip"

/**
 * The editor's source of workspace tags: a list of draggable chips plus an
 * inline create entry. Rendered as a sticky side rail on large screens and
 * inside a bottom sheet on small ones.
 */
export function TagPalette({
  tags,
  workspaceSlug,
  showDragHint,
}: {
  tags: Tag[]
  workspaceSlug: string
  showDragHint: boolean
}) {
  const t = useTranslations("segmentation.editor.tags")
  const existingNames = tags.map((tag) => tag.name)

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 className="text-[0.65rem] uppercase tracking-[0.22em] text-muted-foreground">
          {t("paletteLabel")}
        </h2>
        <p className="text-[0.7rem] leading-relaxed text-muted-foreground/80">
          {t("workspaceScopeNote")}
        </p>
      </div>

      {tags.length > 0 ? (
        <ul className="flex flex-wrap gap-1.5">
          {tags.map((tag) => (
            <li key={tag.public_id}>
              <PaletteTagChip tag={tag} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-lg border border-dashed border-border/60 px-3 py-4 text-center text-[0.7rem] text-muted-foreground">
          {t("emptyPalette")}
        </p>
      )}

      <CreateTagPopover workspaceSlug={workspaceSlug} existingNames={existingNames} />

      {showDragHint ? (
        <p className="text-[0.65rem] leading-relaxed text-muted-foreground/70">
          {t("dragHint")}
        </p>
      ) : null}
    </div>
  )
}

function PaletteTagChip({ tag }: { tag: Tag }) {
  const t = useTranslations("segmentation.editor.tags")
  const data: PaletteDragData = { kind: "palette-tag", tag }
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: paletteDraggableId(tag.public_id),
    data,
    attributes: { roleDescription: t("paletteDragHandle") },
  })

  return (
    <TagChip
      ref={setNodeRef}
      tag={tag}
      className={cn(
        "cursor-grab touch-none select-none outline-none",
        "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
        isDragging && "opacity-40"
      )}
      {...attributes}
      {...listeners}
    />
  )
}
