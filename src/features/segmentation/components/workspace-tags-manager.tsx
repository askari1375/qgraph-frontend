"use client"

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"
import { DownloadIcon, PencilIcon, Trash2Icon } from "lucide-react"
import { HexColorInput, HexColorPicker } from "react-colorful"
import { useTranslations } from "next-intl"
import { useState } from "react"
import toast from "react-hot-toast"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import {
  createWorkspaceTag,
  deleteTag,
  listWorkspaceTags,
  updateTag,
} from "@/services/segmentation"
import type { Tag } from "@/services/segmentation/types"

import { ImportTagsDialog } from "./import-tags-dialog"

const PRESET_COLORS = [
  "#22c55e",
  "#10b981",
  "#0ea5e9",
  "#6366f1",
  "#a855f7",
  "#ec4899",
  "#ef4444",
  "#f59e0b",
] as const

const WORKSPACE_TAGS_QUERY_KEY = ["segmentation", "workspace-tags"] as const

function workspaceTagsKey(slug: string) {
  return [...WORKSPACE_TAGS_QUERY_KEY, slug] as const
}

export function WorkspaceTagsManager({
  workspaceSlug,
  initialTags,
}: {
  workspaceSlug: string
  initialTags: Tag[]
}) {
  const t = useTranslations("segmentation.tagsPage")
  const queryClient = useQueryClient()

  const tagsQuery = useQuery<Tag[]>({
    queryKey: workspaceTagsKey(workspaceSlug),
    initialData: initialTags,
    queryFn: async () => {
      const page = await listWorkspaceTags(workspaceSlug, { page_size: 200 })
      return page.results
    },
    staleTime: 30_000,
  })

  const refreshTags = () => {
    queryClient.invalidateQueries({ queryKey: workspaceTagsKey(workspaceSlug) })
  }

  const [editTarget, setEditTarget] = useState<Tag | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Tag | null>(null)
  const [importOpen, setImportOpen] = useState(false)

  const tImport = useTranslations("segmentation.tagsPage.import")

  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-end">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setImportOpen(true)}
          className="gap-1.5"
        >
          <DownloadIcon className="size-3.5" aria-hidden />
          {tImport("trigger")}
        </Button>
      </div>
      <ImportTagsDialog
        workspaceSlug={workspaceSlug}
        open={importOpen}
        onOpenChange={setImportOpen}
        onImported={refreshTags}
      />
      <CreateTagForm
        workspaceSlug={workspaceSlug}
        existingNames={(tagsQuery.data ?? []).map((tag) => tag.name)}
        onCreated={refreshTags}
      />
      <TagsList
        tags={tagsQuery.data ?? []}
        emptyLabel={t("empty")}
        colorAriaLabel={t("row.colorAria")}
        renameLabel={t("row.rename")}
        deleteLabel={t("row.delete")}
        onEdit={setEditTarget}
        onDelete={setDeleteTarget}
      />
      <EditTagDialog
        workspaceSlug={workspaceSlug}
        tag={editTarget}
        onClose={() => setEditTarget(null)}
        onSaved={refreshTags}
      />
      <DeleteTagDialog
        tag={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onDeleted={refreshTags}
      />
    </div>
  )
}

function CreateTagForm({
  workspaceSlug,
  existingNames,
  onCreated,
}: {
  workspaceSlug: string
  existingNames: string[]
  onCreated: () => void
}) {
  const t = useTranslations("segmentation.tagsPage.create")
  const [name, setName] = useState("")
  const [color, setColor] = useState<string>(PRESET_COLORS[0])
  const [description, setDescription] = useState("")
  const [error, setError] = useState<string | null>(null)

  const createMutation = useMutation({
    mutationFn: (payload: {
      name: string
      color: string
      description?: string
    }) => createWorkspaceTag(workspaceSlug, payload),
  })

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
      {
        name: trimmed,
        color,
        description: trimmedDescription || undefined,
      },
      {
        onSuccess: () => {
          toast.success(t("createdToast"))
          setName("")
          setColor(PRESET_COLORS[0])
          setDescription("")
          onCreated()
        },
        onError: () => toast.error(t("createFailedToast")),
      }
    )
  }

  return (
    <form
      onSubmit={submit}
      className="flex flex-col gap-4 rounded-xl border border-border/60 bg-card/40 p-4"
    >
      <div className="grid gap-4 sm:grid-cols-[1fr_auto_auto] sm:items-end">
        <label className="flex flex-col gap-1.5">
          <span className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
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
          />
        </label>
        <ColorPicker
          value={color}
          onChange={setColor}
          ariaLabel={t("colorLabel")}
        />
        <Button
          type="submit"
          disabled={createMutation.isPending || name.trim().length === 0}
        >
          {t("submit")}
        </Button>
      </div>
      <label className="flex flex-col gap-1.5">
        <span className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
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
      {error ? (
        <p className="text-xs text-destructive">{error}</p>
      ) : null}
    </form>
  )
}

function TagsList({
  tags,
  emptyLabel,
  colorAriaLabel,
  renameLabel,
  deleteLabel,
  onEdit,
  onDelete,
}: {
  tags: Tag[]
  emptyLabel: string
  colorAriaLabel: string
  renameLabel: string
  deleteLabel: string
  onEdit: (tag: Tag) => void
  onDelete: (tag: Tag) => void
}) {
  if (tags.length === 0) {
    return (
      <p className="mx-auto max-w-md rounded-xl border border-dashed border-border/60 px-6 py-12 text-center text-sm text-muted-foreground">
        {emptyLabel}
      </p>
    )
  }
  return (
    <ul className="divide-y divide-border/60 rounded-xl border border-border/60">
      {tags.map((tag) => (
        <li
          key={tag.public_id}
          className="flex items-start gap-3 px-4 py-3"
        >
          <span
            aria-label={colorAriaLabel}
            className="mt-1.5 inline-block size-3 shrink-0 rounded-full ring-1 ring-foreground/15"
            style={{ backgroundColor: tag.color }}
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm">{tag.name}</p>
            {tag.description ? (
              <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                {tag.description}
              </p>
            ) : null}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onEdit(tag)}
            className="gap-1 text-xs"
          >
            <PencilIcon className="size-3.5" aria-hidden />
            {renameLabel}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onDelete(tag)}
            className="gap-1 text-xs text-destructive hover:text-destructive"
          >
            <Trash2Icon className="size-3.5" aria-hidden />
            {deleteLabel}
          </Button>
        </li>
      ))}
    </ul>
  )
}

function ColorPicker({
  value,
  onChange,
  ariaLabel,
}: {
  value: string
  onChange: (next: string) => void
  ariaLabel: string
}) {
  const isPreset = PRESET_COLORS.some(
    (preset) => preset.toLowerCase() === value.toLowerCase()
  )
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className="flex flex-wrap items-center gap-1.5"
    >
      {PRESET_COLORS.map((swatch) => {
        const selected =
          isPreset && value.toLowerCase() === swatch.toLowerCase()
        return (
          <button
            key={swatch}
            role="radio"
            aria-checked={selected}
            aria-label={swatch}
            type="button"
            onClick={() => onChange(swatch)}
            className={cn(
              "size-6 rounded-full ring-1 ring-foreground/15 outline-none transition-transform",
              "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
              selected && "scale-110 ring-2 ring-foreground"
            )}
            style={{ backgroundColor: swatch }}
          />
        )
      })}
      <CustomColorTrigger
        value={value}
        isPreset={isPreset}
        onChange={onChange}
      />
    </div>
  )
}

function CustomColorTrigger({
  value,
  isPreset,
  onChange,
}: {
  value: string
  isPreset: boolean
  onChange: (next: string) => void
}) {
  const t = useTranslations("segmentation.tagsPage.customColor")
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          role="radio"
          aria-checked={!isPreset}
          aria-label={t("triggerLabel")}
          type="button"
          className={cn(
            "size-6 rounded-full ring-1 ring-foreground/15 outline-none transition-transform",
            "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            !isPreset && "scale-110 ring-2 ring-foreground"
          )}
          style={
            isPreset
              ? {
                  background:
                    "conic-gradient(from 0deg, #ef4444, #f59e0b, #22c55e, #0ea5e9, #6366f1, #a855f7, #ec4899, #ef4444)",
                }
              : { backgroundColor: value }
          }
        />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={8}
        className="w-[15rem] space-y-3"
      >
        <HexColorPicker
          color={value}
          onChange={onChange}
          style={{ width: "100%", height: "9.5rem" }}
        />
        <div className="flex items-center gap-2">
          <span className="text-[0.65rem] uppercase tracking-[0.18em] text-muted-foreground">
            HEX
          </span>
          <HexColorInput
            color={value}
            onChange={onChange}
            prefixed
            className={cn(
              "h-8 flex-1 rounded-md border border-input bg-transparent px-2 font-mono text-xs uppercase outline-none",
              "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            )}
          />
          <span
            aria-hidden
            className="inline-block size-5 shrink-0 rounded-full ring-1 ring-foreground/15"
            style={{ backgroundColor: value }}
          />
        </div>
      </PopoverContent>
    </Popover>
  )
}

function EditTagDialog({
  workspaceSlug,
  tag,
  onClose,
  onSaved,
}: {
  workspaceSlug: string
  tag: Tag | null
  onClose: () => void
  onSaved: () => void
}) {
  const t = useTranslations("segmentation.tagsPage.editDialog")
  const [trackedId, setTrackedId] = useState<string | null>(null)
  const [name, setName] = useState("")
  const [color, setColor] = useState<string>(PRESET_COLORS[0])
  const [description, setDescription] = useState("")
  const currentId = tag?.public_id ?? null
  if (currentId !== trackedId) {
    setTrackedId(currentId)
    setName(tag?.name ?? "")
    setColor(tag?.color ?? PRESET_COLORS[0])
    setDescription(tag?.description ?? "")
  }

  const mutation = useMutation({
    mutationFn: (payload: {
      publicId: string
      name: string
      color: string
      description: string
    }) =>
      updateTag(payload.publicId, {
        name: payload.name,
        color: payload.color,
        description: payload.description,
      }),
  })

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!tag) return
    const trimmed = name.trim()
    if (trimmed.length === 0) return
    mutation.mutate(
      {
        publicId: tag.public_id,
        name: trimmed,
        color,
        description: description.trim(),
      },
      {
        onSuccess: () => {
          toast.success(t("savedToast"))
          onSaved()
          onClose()
        },
        onError: () => toast.error(t("saveFailedToast")),
      }
    )
  }

  const open = tag !== null
  void workspaceSlug

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
    >
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription className="sr-only">
            {t("title")}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
              {t("nameLabel")}
            </span>
            <Input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
              disabled={mutation.isPending}
              maxLength={120}
            />
          </label>
          <div className="flex flex-col gap-1.5">
            <span className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
              {t("colorLabel")}
            </span>
            <ColorPicker
              value={color}
              onChange={setColor}
              ariaLabel={t("colorLabel")}
            />
          </div>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
              {t("descriptionLabel")}
            </span>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t("descriptionPlaceholder")}
              rows={3}
              disabled={mutation.isPending}
              className={cn(
                "rounded-md border border-input bg-transparent px-3 py-2 text-sm leading-relaxed outline-none",
                "placeholder:text-muted-foreground/60 placeholder:italic",
                "focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
                "disabled:opacity-50"
              )}
            />
          </label>
          <DialogFooter>
            <DialogClose asChild>
              <Button
                type="button"
                variant="outline"
                disabled={mutation.isPending}
              >
                {t("cancel")}
              </Button>
            </DialogClose>
            <Button
              type="submit"
              disabled={mutation.isPending || name.trim().length === 0}
            >
              {t("save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function DeleteTagDialog({
  tag,
  onClose,
  onDeleted,
}: {
  tag: Tag | null
  onClose: () => void
  onDeleted: () => void
}) {
  const t = useTranslations("segmentation.tagsPage.deleteDialog")
  const mutation = useMutation({
    mutationFn: (publicId: string) => deleteTag(publicId),
  })

  const handleConfirm = () => {
    if (!tag) return
    mutation.mutate(tag.public_id, {
      onSuccess: () => {
        toast.success(t("deletedToast"))
        onDeleted()
        onClose()
      },
      onError: () => toast.error(t("deleteFailedToast")),
    })
  }

  return (
    <AlertDialog
      open={tag !== null}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("title")}</AlertDialogTitle>
          <AlertDialogDescription>{t("body")}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={mutation.isPending}>
            {t("cancel")}
          </AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={(e) => {
              e.preventDefault()
              handleConfirm()
            }}
            disabled={mutation.isPending}
          >
            {t("confirm")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
