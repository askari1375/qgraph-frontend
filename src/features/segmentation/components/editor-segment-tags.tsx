"use client"

import {
  SortableContext,
  horizontalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { CheckIcon, GripVerticalIcon, PlusIcon, XIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { useState, type CSSProperties } from "react"

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import type { Tag } from "@/services/segmentation"

import {
  segmentTagSortableId,
  type SegmentTagDragData,
} from "../lib/tag-dnd"

import { TagChip } from "./tag-chip"
import { TagCreateForm } from "./tag-create-form"

export function EditorSegmentTags({
  segmentIndex,
  assigned,
  availableTags,
  workspaceSlug,
  onAssign,
  onRemove,
}: {
  segmentIndex: number
  assigned: Tag[]
  availableTags: Tag[]
  workspaceSlug: string
  onAssign: (index: number, tag: Tag) => void
  onRemove: (index: number, tagPublicId: string) => void
}) {
  const t = useTranslations("segmentation.editor.tags")
  const sortableIds = assigned.map((tag) =>
    segmentTagSortableId(segmentIndex, tag.public_id)
  )

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <SortableContext items={sortableIds} strategy={horizontalListSortingStrategy}>
        {assigned.map((tag, tagIndex) => (
          <AssignedTagChip
            key={tag.public_id}
            tag={tag}
            segmentIndex={segmentIndex}
            tagIndex={tagIndex}
            removeLabel={t("removeTag", { tag: tag.name })}
            reorderLabel={t("reorderHandle")}
            onRemove={() => onRemove(segmentIndex, tag.public_id)}
          />
        ))}
      </SortableContext>

      {assigned.length === 0 ? (
        <span className="px-1 text-[0.7rem] italic text-muted-foreground/60">
          {t("emptyAssigned")}
        </span>
      ) : null}

      <AddTagPopover
        segmentIndex={segmentIndex}
        assigned={assigned}
        availableTags={availableTags}
        workspaceSlug={workspaceSlug}
        onAssign={onAssign}
        onRemove={onRemove}
      />
    </div>
  )
}

function AssignedTagChip({
  tag,
  segmentIndex,
  tagIndex,
  removeLabel,
  reorderLabel,
  onRemove,
}: {
  tag: Tag
  segmentIndex: number
  tagIndex: number
  removeLabel: string
  reorderLabel: string
  onRemove: () => void
}) {
  const data: SegmentTagDragData = {
    kind: "segment-tag",
    segmentIndex,
    tagIndex,
    tag,
  }
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: segmentTagSortableId(segmentIndex, tag.public_id), data })

  const style: CSSProperties = {
    transform: CSS.Translate.toString(transform),
    transition,
  }

  return (
    <TagChip
      ref={setNodeRef}
      tag={tag}
      style={style}
      className={cn("ps-1 touch-none", isDragging && "z-10 opacity-70")}
      leading={
        <button
          type="button"
          aria-label={reorderLabel}
          className="inline-flex cursor-grab items-center text-foreground/40 outline-none hover:text-foreground/70 focus-visible:text-foreground"
          {...attributes}
          {...listeners}
        >
          <GripVerticalIcon aria-hidden className="size-3" />
        </button>
      }
      trailing={
        <button
          type="button"
          aria-label={removeLabel}
          onClick={onRemove}
          className="inline-flex items-center rounded-full text-foreground/50 outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          <XIcon aria-hidden className="size-3" />
        </button>
      }
    />
  )
}

function AddTagPopover({
  segmentIndex,
  assigned,
  availableTags,
  workspaceSlug,
  onAssign,
  onRemove,
}: {
  segmentIndex: number
  assigned: Tag[]
  availableTags: Tag[]
  workspaceSlug: string
  onAssign: (index: number, tag: Tag) => void
  onRemove: (index: number, tagPublicId: string) => void
}) {
  const t = useTranslations("segmentation.editor.tags")
  const [open, setOpen] = useState(false)
  const [creating, setCreating] = useState(false)
  const assignedIds = new Set(assigned.map((tag) => tag.public_id))

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) setCreating(false)
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "inline-flex items-center gap-1 rounded-full border border-dashed border-border/60 bg-background/60 px-2 py-0.5",
            "text-[0.65rem] uppercase tracking-[0.16em] text-muted-foreground outline-none transition-colors",
            "hover:border-foreground/50 hover:text-foreground",
            "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1"
          )}
        >
          <PlusIcon aria-hidden className="size-3" />
          {t("addTag")}
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={6}
        className="w-[16rem] space-y-2"
        aria-label={t("assignPopoverLabel")}
      >
        {availableTags.length > 0 ? (
          <ul className="max-h-56 space-y-0.5 overflow-y-auto">
            {availableTags.map((tag) => {
              const isAssigned = assignedIds.has(tag.public_id)
              return (
                <li key={tag.public_id}>
                  <button
                    type="button"
                    onClick={() =>
                      isAssigned
                        ? onRemove(segmentIndex, tag.public_id)
                        : onAssign(segmentIndex, tag)
                    }
                    aria-pressed={isAssigned}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-start text-sm outline-none transition-colors",
                      "hover:bg-muted/60 focus-visible:bg-muted/60"
                    )}
                  >
                    <span
                      aria-hidden
                      className="inline-block size-3 shrink-0 rounded-full ring-1 ring-foreground/15"
                      style={{ backgroundColor: tag.color }}
                    />
                    <span className="min-w-0 flex-1 truncate">{tag.name}</span>
                    {isAssigned ? (
                      <CheckIcon aria-hidden className="size-3.5 text-foreground/70" />
                    ) : null}
                  </button>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="px-1 py-2 text-center text-[0.7rem] text-muted-foreground">
            {t("noAvailable")}
          </p>
        )}

        <div className="border-t border-border/50 pt-2">
          {creating ? (
            <TagCreateForm
              workspaceSlug={workspaceSlug}
              existingNames={availableTags.map((tag) => tag.name)}
              autoFocus
              onCreated={(tag) => {
                onAssign(segmentIndex, tag)
                setCreating(false)
              }}
            />
          ) : (
            <button
              type="button"
              onClick={() => setCreating(true)}
              className={cn(
                "inline-flex items-center gap-1 text-[0.7rem] font-medium text-muted-foreground outline-none transition-colors",
                "hover:text-foreground focus-visible:text-foreground"
              )}
            >
              <PlusIcon aria-hidden className="size-3" />
              {t("createDisclosure")}
            </button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}
