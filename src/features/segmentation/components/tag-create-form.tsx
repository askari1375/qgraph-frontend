"use client"

import { useTranslations } from "next-intl"
import { useState } from "react"
import toast from "react-hot-toast"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import type { Tag } from "@/services/segmentation"

import { useCreateWorkspaceTag } from "../hooks/use-workspace-tags"
import { PRESET_COLORS } from "../lib/tag-colors"

import { ColorPicker } from "./color-picker"

/**
 * Vertical create-tag form shared by the editor's palette and the per-segment
 * "add tag" popover. Mirrors the tags-page create fields (name, color,
 * description) and reuses the same i18n strings + duplicate guard.
 */
export function TagCreateForm({
  workspaceSlug,
  existingNames,
  onCreated,
  autoFocus = false,
}: {
  workspaceSlug: string
  existingNames: string[]
  onCreated: (tag: Tag) => void
  autoFocus?: boolean
}) {
  const t = useTranslations("segmentation.tagsPage.create")
  const [name, setName] = useState("")
  const [color, setColor] = useState<string>(PRESET_COLORS[0])
  const [description, setDescription] = useState("")
  const [error, setError] = useState<string | null>(null)

  const createMutation = useCreateWorkspaceTag(workspaceSlug)

  const isDuplicate = (candidate: string) => {
    const normalized = candidate.trim().toLowerCase()
    return existingNames.some((n) => n.trim().toLowerCase() === normalized)
  }

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    setError(null)
    const trimmed = name.trim()
    if (trimmed.length === 0) return
    if (isDuplicate(trimmed)) {
      setError(t("duplicateError"))
      return
    }
    const trimmedDescription = description.trim()
    createMutation.mutate(
      { name: trimmed, color, description: trimmedDescription || undefined },
      {
        onSuccess: (tag) => {
          toast.success(t("createdToast"))
          setName("")
          setColor(PRESET_COLORS[0])
          setDescription("")
          onCreated(tag)
        },
        onError: () => toast.error(t("createFailedToast")),
      }
    )
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1.5">
        <span className="text-[0.65rem] uppercase tracking-[0.18em] text-muted-foreground">
          {t("label")}
        </span>
        <Input
          type="text"
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            if (error) setError(null)
          }}
          placeholder={t("placeholder")}
          maxLength={120}
          autoFocus={autoFocus}
        />
      </label>
      <div className="flex flex-col gap-1.5">
        <span className="text-[0.65rem] uppercase tracking-[0.18em] text-muted-foreground">
          {t("colorLabel")}
        </span>
        <ColorPicker value={color} onChange={setColor} ariaLabel={t("colorLabel")} />
      </div>
      <label className="flex flex-col gap-1.5">
        <span className="text-[0.65rem] uppercase tracking-[0.18em] text-muted-foreground">
          {t("descriptionLabel")}
        </span>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={t("descriptionPlaceholder")}
          rows={2}
          className={cn(
            "rounded-md border border-input bg-transparent px-3 py-2 text-sm leading-relaxed outline-none",
            "placeholder:text-muted-foreground/60 placeholder:italic",
            "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          )}
        />
      </label>
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
      <Button
        type="submit"
        size="sm"
        disabled={createMutation.isPending || name.trim().length === 0}
      >
        {t("submit")}
      </Button>
    </form>
  )
}
