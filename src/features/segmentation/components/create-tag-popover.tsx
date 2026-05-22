"use client"

import { PlusIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { useState } from "react"

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import type { Tag } from "@/services/segmentation"

import { TagCreateForm } from "./tag-create-form"

/**
 * Inline "create tag" entry used in the editor's tag palette. Reuses the shared
 * create form; closes on success and hands the new tag back to the caller.
 */
export function CreateTagPopover({
  workspaceSlug,
  existingNames,
  onCreated,
  className,
}: {
  workspaceSlug: string
  existingNames: string[]
  onCreated?: (tag: Tag) => void
  className?: string
}) {
  const t = useTranslations("segmentation.editor.tags")
  const [open, setOpen] = useState(false)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "inline-flex items-center gap-1 rounded-full border border-dashed border-border/70 bg-background/60 px-2.5 py-0.5",
            "text-[0.7rem] font-medium tracking-tight text-muted-foreground outline-none transition-colors",
            "hover:border-foreground/50 hover:text-foreground",
            "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
            className
          )}
        >
          <PlusIcon aria-hidden className="size-3" />
          {t("createTrigger")}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" sideOffset={8} className="w-[17rem] space-y-3">
        <p className="text-[0.7rem] leading-relaxed text-muted-foreground">
          {t("workspaceScopeNote")}
        </p>
        <TagCreateForm
          workspaceSlug={workspaceSlug}
          existingNames={existingNames}
          autoFocus
          onCreated={(tag) => {
            setOpen(false)
            onCreated?.(tag)
          }}
        />
      </PopoverContent>
    </Popover>
  )
}
