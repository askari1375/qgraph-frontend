"use client"

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"
import { useTranslations } from "next-intl"
import { useMemo, useState } from "react"
import toast from "react-hot-toast"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  importTagsToWorkspace,
  listMyWorkspaces,
  listPublicWorkspaceTags,
  listPublicWorkspaces,
  listWorkspaceTags,
  type ImportTagsBulkResult,
  type Tag,
  type Workspace,
} from "@/services/segmentation"

type Props = {
  workspaceSlug: string
  open: boolean
  onOpenChange: (next: boolean) => void
  onImported: () => void
}

export function ImportTagsDialog({
  workspaceSlug,
  open,
  onOpenChange,
  onImported,
}: Props) {
  const t = useTranslations("segmentation.tagsPage.import")
  const queryClient = useQueryClient()

  const workspacesQuery = useQuery<Workspace[]>({
    queryKey: ["segmentation", "import-tags", "accessible-workspaces"],
    enabled: open,
    staleTime: 60_000,
    queryFn: async () => {
      const [personal, publicPage] = await Promise.all([
        listMyWorkspaces({ page_size: 100 }).catch(() => ({
          results: [] as Workspace[],
        })),
        listPublicWorkspaces({ page_size: 100 }).catch(() => ({
          results: [] as Workspace[],
        })),
      ])
      const merged: Workspace[] = []
      const seen = new Set<string>()
      for (const w of [...personal.results, ...publicPage.results]) {
        if (w.slug === workspaceSlug) continue
        if (seen.has(w.slug)) continue
        seen.add(w.slug)
        merged.push(w)
      }
      return merged
    },
  })

  const [sourceSlug, setSourceSlug] = useState<string>("")
  const [selected, setSelected] = useState<Set<string>>(() => new Set())

  const sourceWorkspace = useMemo(
    () => workspacesQuery.data?.find((w) => w.slug === sourceSlug) ?? null,
    [workspacesQuery.data, sourceSlug]
  )

  const sourceTagsQuery = useQuery<Tag[]>({
    queryKey: [
      "segmentation",
      "import-tags",
      "source-tags",
      sourceSlug,
      sourceWorkspace?.visibility ?? "",
    ],
    enabled: open && Boolean(sourceWorkspace),
    staleTime: 30_000,
    queryFn: async () => {
      if (!sourceWorkspace) return []
      const fetcher =
        sourceWorkspace.visibility === "public"
          ? listPublicWorkspaceTags
          : listWorkspaceTags
      const page = await fetcher(sourceWorkspace.slug, { page_size: 200 })
      return page.results
    },
  })

  const importMutation = useMutation({
    mutationFn: (publicIds: string[]) =>
      importTagsToWorkspace(workspaceSlug, {
        source_tag_public_ids: publicIds,
      }) as Promise<ImportTagsBulkResult>,
  })

  const reset = () => {
    setSourceSlug("")
    setSelected(new Set())
  }

  const handleOpenChange = (next: boolean) => {
    if (!next) reset()
    onOpenChange(next)
  }

  const handleWorkspaceChange = (slug: string) => {
    setSourceSlug(slug)
    setSelected(new Set())
  }

  const toggleOne = (publicId: string, checked: boolean) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (checked) next.add(publicId)
      else next.delete(publicId)
      return next
    })
  }

  const sourceTags = sourceTagsQuery.data ?? []
  const allSelected =
    sourceTags.length > 0 && sourceTags.every((tag) => selected.has(tag.public_id))

  const selectAll = () => {
    setSelected(new Set(sourceTags.map((tag) => tag.public_id)))
  }

  const clearSelection = () => {
    setSelected(new Set())
  }

  const submit = () => {
    if (selected.size === 0) {
      toast.error(t("noneSelected"))
      return
    }
    importMutation.mutate(Array.from(selected), {
      onSuccess: (result) => {
        const parts: string[] = []
        if (result.created.length > 0) {
          parts.push(t("resultCreated", { count: result.created.length }))
        }
        if (result.skipped.length > 0) {
          parts.push(t("resultSkipped", { count: result.skipped.length }))
        }
        if (result.errors.length > 0) {
          parts.push(t("resultErrors", { count: result.errors.length }))
        }
        const message = parts.length > 0 ? parts.join(" ") : t("resultEmpty")
        if (result.created.length > 0) {
          toast.success(message)
        } else {
          toast.error(message)
        }
        if (result.created.length > 0) {
          queryClient.invalidateQueries({
            queryKey: ["segmentation", "workspace-tags", workspaceSlug],
          })
          onImported()
        }
        handleOpenChange(false)
      },
      onError: () => toast.error(t("resultFailedToast")),
    })
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("dialogTitle")}</DialogTitle>
          <DialogDescription>{t("dialogSubtitle")}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          {workspacesQuery.isLoading ? (
            <p className="text-xs text-muted-foreground">
              {t("sourceWorkspaceLoading")}
            </p>
          ) : (workspacesQuery.data ?? []).length === 0 ? (
            <p className="text-xs text-muted-foreground">
              {t("sourceWorkspaceEmpty")}
            </p>
          ) : (
            <label className="flex flex-col gap-1.5">
              <span className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
                {t("workspacePickerLabel")}
              </span>
              <Select value={sourceSlug} onValueChange={handleWorkspaceChange}>
                <SelectTrigger
                  aria-label={t("workspacePickerLabel")}
                  className="w-full"
                >
                  <SelectValue placeholder={t("workspacePickerPlaceholder")} />
                </SelectTrigger>
                <SelectContent>
                  {workspacesQuery.data!.map((w) => (
                    <SelectItem key={w.slug} value={w.slug}>
                      {w.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </label>
          )}

          {sourceWorkspace ? (
            sourceTagsQuery.isLoading ? (
              <p className="text-xs text-muted-foreground">
                {t("sourceTagsLoading")}
              </p>
            ) : sourceTags.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                {t("sourceTagsEmpty")}
              </p>
            ) : (
              <div className="flex max-h-72 flex-col gap-1 overflow-y-auto rounded-md border border-border/60 p-2">
                <div className="flex items-center justify-between gap-2 pb-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={allSelected ? clearSelection : selectAll}
                    className="text-xs"
                  >
                    {allSelected ? t("clearSelection") : t("selectAll")}
                  </Button>
                  <span className="text-xs text-muted-foreground">
                    {selected.size} / {sourceTags.length}
                  </span>
                </div>
                <ul role="list" className="flex flex-col">
                  {sourceTags.map((tag) => {
                    const isChecked = selected.has(tag.public_id)
                    return (
                      <li key={tag.public_id}>
                        <label className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-1.5 hover:bg-muted/40">
                          <Checkbox
                            checked={isChecked}
                            onCheckedChange={(value) =>
                              toggleOne(tag.public_id, value === true)
                            }
                          />
                          <span
                            aria-hidden
                            className="inline-block size-3 shrink-0 rounded-full ring-1 ring-foreground/15"
                            style={{ backgroundColor: tag.color }}
                          />
                          <span className="min-w-0 flex-1 truncate text-sm">
                            {tag.name}
                          </span>
                        </label>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )
          ) : null}
        </div>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={importMutation.isPending}
          >
            {t("cancel")}
          </Button>
          <Button
            type="button"
            onClick={submit}
            disabled={importMutation.isPending || selected.size === 0}
          >
            {t("submit", { count: selected.size })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
