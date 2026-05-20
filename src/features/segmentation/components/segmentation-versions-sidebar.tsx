"use client"

import { useQueryClient } from "@tanstack/react-query"
import {
  ArchiveIcon,
  ArchiveRestoreIcon,
  ChevronDownIcon,
  MoreHorizontalIcon,
  PencilIcon,
  Trash2Icon,
} from "lucide-react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useTranslations } from "next-intl"
import { useMemo, useState } from "react"
import toast from "react-hot-toast"

import { BrandOrnament } from "@/components/brand-mark"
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import type { SegmentationVersion } from "@/services/segmentation"

import { useActivateSegmentationVersion } from "../hooks/use-activate-segmentation-version"
import { useDeleteVersion } from "../hooks/use-delete-version"
import { useFeaturedActiveVersionForSurah } from "../hooks/use-featured-active-version"
import { useRenameVersion } from "../hooks/use-rename-version"
import { useSetVersionStatus } from "../hooks/use-set-version-status"
import {
  useWorkspaceVersions,
  workspaceVersionsQueryKey,
} from "../hooks/use-workspace-versions"

import { NewDraftLauncher } from "./new-draft-launcher"

const RECENT_CAP = 10

type RowKind = "active" | "draft" | "archived"

function statusOf(version: SegmentationVersion): RowKind {
  if (version.status === "active") return "active"
  if (version.status === "archived") return "archived"
  return "draft"
}

type SidebarProps = {
  workspaceSlug: string
  surahNumber: number
  currentVersionPublicId: string
  onNavigate?: () => void
}

export function SegmentationVersionsSidebar({
  workspaceSlug,
  surahNumber,
  currentVersionPublicId,
  onNavigate,
}: SidebarProps) {
  const t = useTranslations("segmentation")
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const queryClient = useQueryClient()

  const { data, isLoading, isError } = useWorkspaceVersions({
    workspaceSlug,
    surahNumber,
    enabled: true,
  })
  const { data: featuredVersion } = useFeaturedActiveVersionForSurah({
    surahNumber,
    enabled: true,
  })

  const [showOlder, setShowOlder] = useState(false)
  const [archivedOpen, setArchivedOpen] = useState(false)
  const [renameTarget, setRenameTarget] =
    useState<SegmentationVersion | null>(null)
  const [deleteTarget, setDeleteTarget] =
    useState<SegmentationVersion | null>(null)

  const versions = useMemo(() => data ?? [], [data])
  const { live, archived } = useMemo(() => {
    const live: SegmentationVersion[] = []
    const archived: SegmentationVersion[] = []
    for (const v of versions) {
      if (v.status === "archived") archived.push(v)
      else live.push(v)
    }
    return { live, archived }
  }, [versions])

  const visibleLive = showOlder ? live : live.slice(0, RECENT_CAP)
  const hiddenLiveCount = live.length - visibleLive.length

  const goToVersion = (publicId: string) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set("v", publicId)
    router.replace(`${pathname}?${params.toString()}`)
    onNavigate?.()
  }

  const refreshAfter = () => {
    queryClient.invalidateQueries({
      queryKey: workspaceVersionsQueryKey(workspaceSlug, surahNumber),
    })
    router.refresh()
  }

  const renameMutation = useRenameVersion()
  const deleteMutation = useDeleteVersion()
  const statusMutation = useSetVersionStatus()
  const activateMutation = useActivateSegmentationVersion()

  const handleRename = (title: string) => {
    if (!renameTarget) return
    renameMutation.mutate(
      { publicId: renameTarget.public_id, title },
      {
        onSuccess: () => {
          toast.success(t("sidebar.toasts.renamed"))
          setRenameTarget(null)
          refreshAfter()
        },
        onError: () => toast.error(t("sidebar.toasts.renameFailed")),
      }
    )
  }

  const handleDelete = () => {
    if (!deleteTarget) return
    const wasCurrent = deleteTarget.public_id === currentVersionPublicId
    deleteMutation.mutate(deleteTarget.public_id, {
      onSuccess: () => {
        toast.success(t("sidebar.toasts.deleted"))
        setDeleteTarget(null)
        if (wasCurrent) {
          const params = new URLSearchParams(searchParams.toString())
          params.delete("v")
          const next = params.toString()
          router.replace(next ? `${pathname}?${next}` : pathname)
        }
        refreshAfter()
      },
      onError: () => toast.error(t("sidebar.toasts.deleteFailed")),
    })
  }

  const handleArchive = (version: SegmentationVersion) => {
    statusMutation.mutate(
      { publicId: version.public_id, status: "archived" },
      {
        onSuccess: () => {
          toast.success(t("sidebar.toasts.archived"))
          refreshAfter()
        },
        onError: () => toast.error(t("sidebar.toasts.archiveFailed")),
      }
    )
  }

  const handleUnarchive = (version: SegmentationVersion) => {
    statusMutation.mutate(
      { publicId: version.public_id, status: "draft" },
      {
        onSuccess: () => {
          toast.success(t("sidebar.toasts.unarchived"))
          refreshAfter()
        },
        onError: () => toast.error(t("sidebar.toasts.unarchiveFailed")),
      }
    )
  }

  const handleActivate = (version: SegmentationVersion) => {
    activateMutation.mutate(version.public_id, {
      onSuccess: () => {
        toast.success(t("toolbar.activatedToast"))
        refreshAfter()
      },
      onError: () => toast.error(t("toolbar.activateFailedToast")),
    })
  }

  const sectionHeading =
    "px-1 pt-2 pb-1 text-[0.6rem] uppercase tracking-[0.2em] text-muted-foreground/80"

  return (
    <div className="flex h-full flex-col gap-3 p-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-medium text-foreground">
          {t("sidebar.title")}
        </h2>
        <div className="flex items-center gap-1">
          {live.length > 0 ? (
            <span className="text-xs text-muted-foreground">
              {live.length}
            </span>
          ) : null}
          <NewDraftLauncher
            workspaceSlug={workspaceSlug}
            surahNumber={surahNumber}
            triggerVariant="compact"
          />
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        {isLoading ? (
          <p className="px-1 py-3 text-xs text-muted-foreground">
            {t("toolbar.myVersionsLoading")}
          </p>
        ) : isError ? (
          <p className="px-1 py-3 text-xs text-muted-foreground">
            {t("toolbar.myVersionsEmpty")}
          </p>
        ) : (
          <>
            <p className={sectionHeading}>{t("sidebar.title")}</p>
            {live.length === 0 ? (
              <p className="px-1 py-2 text-xs text-muted-foreground">
                {t("toolbar.myVersionsEmpty")}
              </p>
            ) : (
              <ul role="list" className="flex flex-col">
                {visibleLive.map((version) => (
                  <li key={version.public_id}>
                    <VersionRow
                      version={version}
                      kind={statusOf(version)}
                      isCurrent={
                        version.public_id === currentVersionPublicId
                      }
                      activeLabel={t("toolbar.activeMarkerLabel")}
                      draftLabel={t("toolbar.draftMarkerLabel")}
                      menuLabel={t("sidebar.actions.menuLabel")}
                      onPick={() => goToVersion(version.public_id)}
                      menu={
                        <RowMenu
                          kind={statusOf(version)}
                          labels={{
                            rename: t("sidebar.actions.rename"),
                            useThisVersion: t(
                              "sidebar.actions.useThisVersion"
                            ),
                            archive: t("sidebar.actions.archive"),
                            unarchive: t("sidebar.actions.unarchive"),
                            delete: t("sidebar.actions.delete"),
                          }}
                          onRename={() => setRenameTarget(version)}
                          onActivate={() => handleActivate(version)}
                          onArchive={() => handleArchive(version)}
                          onUnarchive={() => handleUnarchive(version)}
                          onDelete={() => setDeleteTarget(version)}
                        />
                      }
                    />
                  </li>
                ))}
                {hiddenLiveCount > 0 && !showOlder ? (
                  <li>
                    <button
                      type="button"
                      onClick={() => setShowOlder(true)}
                      className={cn(
                        "block w-full rounded-md px-2 py-1.5 text-start text-xs text-muted-foreground",
                        "hover:bg-muted/40 hover:text-foreground outline-none",
                        "focus-visible:bg-muted/40 focus-visible:text-foreground"
                      )}
                    >
                      {t("toolbar.myVersionsShowOlder")} ({hiddenLiveCount})
                    </button>
                  </li>
                ) : null}
              </ul>
            )}

            {archived.length > 0 ? (
              <div className="mt-2 border-t border-border/40 pt-2">
                <button
                  type="button"
                  onClick={() => setArchivedOpen((v) => !v)}
                  aria-expanded={archivedOpen}
                  aria-label={t("sidebar.archivedToggleLabel")}
                  className={cn(
                    "flex w-full items-center justify-between rounded-md px-1 py-1",
                    "text-[0.6rem] uppercase tracking-[0.2em] text-muted-foreground/80",
                    "outline-none transition-colors",
                    "hover:text-foreground focus-visible:text-foreground"
                  )}
                >
                  <span className="flex items-center gap-1.5">
                    <ChevronDownIcon
                      aria-hidden
                      className={cn(
                        "size-3 transition-transform",
                        archivedOpen ? "rotate-0" : "-rotate-90 rtl:rotate-90"
                      )}
                    />
                    {t("sidebar.archivedSection")}
                  </span>
                  <span className="text-muted-foreground/70 normal-case tracking-normal">
                    {archived.length}
                  </span>
                </button>
                {archivedOpen ? (
                  <ul role="list" className="mt-1 flex flex-col">
                    {archived.map((version) => (
                      <li key={version.public_id}>
                        <VersionRow
                          version={version}
                          kind="archived"
                          isCurrent={
                            version.public_id === currentVersionPublicId
                          }
                          activeLabel={t("toolbar.activeMarkerLabel")}
                          draftLabel={t("toolbar.draftMarkerLabel")}
                          menuLabel={t("sidebar.actions.menuLabel")}
                          onPick={() => goToVersion(version.public_id)}
                          menu={
                            <RowMenu
                              kind="archived"
                              labels={{
                                rename: t("sidebar.actions.rename"),
                                useThisVersion: t(
                                  "sidebar.actions.useThisVersion"
                                ),
                                archive: t("sidebar.actions.archive"),
                                unarchive: t("sidebar.actions.unarchive"),
                                delete: t("sidebar.actions.delete"),
                              }}
                              onRename={() => setRenameTarget(version)}
                              onActivate={() => handleActivate(version)}
                              onArchive={() => handleArchive(version)}
                              onUnarchive={() => handleUnarchive(version)}
                              onDelete={() => setDeleteTarget(version)}
                            />
                          }
                        />
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}

            {featuredVersion ? (
              <div className="mt-2 border-t border-border/40 pt-2">
                <p className={sectionHeading}>
                  {t("toolbar.myVersionsSourceHeading")}
                </p>
                <FeaturedSourceRow
                  version={featuredVersion}
                  isCurrent={
                    featuredVersion.public_id === currentVersionPublicId
                  }
                  label={t("toolbar.featuredMarkerLabel")}
                  onPick={() => goToVersion(featuredVersion.public_id)}
                />
              </div>
            ) : null}
          </>
        )}
      </div>

      <RenameDialog
        version={renameTarget}
        onCancel={() => setRenameTarget(null)}
        onConfirm={handleRename}
        isPending={renameMutation.isPending}
        labels={{
          title: t("sidebar.renameDialog.title"),
          label: t("sidebar.renameDialog.label"),
          placeholder: t("sidebar.renameDialog.placeholder"),
          save: t("sidebar.renameDialog.save"),
          cancel: t("sidebar.renameDialog.cancel"),
        }}
      />

      <DeleteConfirmDialog
        version={deleteTarget}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        isPending={deleteMutation.isPending}
        labels={{
          title: t("sidebar.confirmDelete.title"),
          body: t("sidebar.confirmDelete.body"),
          confirm: t("sidebar.confirmDelete.confirm"),
          cancel: t("sidebar.confirmDelete.cancel"),
        }}
      />
    </div>
  )
}

function VersionRow({
  version,
  kind,
  isCurrent,
  activeLabel,
  draftLabel,
  menuLabel,
  onPick,
  menu,
}: {
  version: SegmentationVersion
  kind: RowKind
  isCurrent: boolean
  activeLabel: string
  draftLabel: string
  menuLabel: string
  onPick: () => void
  menu: React.ReactNode
}) {
  return (
    <div
      className={cn(
        "group/row relative flex items-center rounded-md transition-colors",
        isCurrent ? "bg-muted/50" : "hover:bg-muted/30"
      )}
    >
      <button
        type="button"
        onClick={onPick}
        aria-current={isCurrent ? "true" : undefined}
        className={cn(
          "flex min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-1.5 text-start outline-none transition-colors",
          "focus-visible:bg-muted/40"
        )}
      >
        <StatusDot kind={kind} />
        <span
          className={cn(
            "min-w-0 truncate text-sm",
            kind === "archived"
              ? "text-muted-foreground"
              : "text-foreground/90"
          )}
        >
          {version.title || `#${version.public_id.slice(0, 6)}`}
        </span>
      </button>
      <div className="flex shrink-0 items-center pe-1.5">
        {kind !== "archived" ? (
          <span
            className={cn(
              "me-1 rounded-full border px-1.5 py-0.5 text-[0.55rem] uppercase tracking-[0.18em]",
              kind === "active"
                ? "border-foreground/40 text-foreground"
                : "border-border/60 text-muted-foreground"
            )}
          >
            {kind === "active" ? activeLabel : draftLabel}
          </span>
        ) : null}
        <div
          className={cn(
            "opacity-0 transition-opacity",
            "group-hover/row:opacity-100 group-focus-within/row:opacity-100"
          )}
        >
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={menuLabel}
                className="size-6 text-muted-foreground hover:text-foreground"
              >
                <MoreHorizontalIcon className="size-3.5" />
              </Button>
            </DropdownMenuTrigger>
            {menu}
          </DropdownMenu>
        </div>
      </div>
    </div>
  )
}

function StatusDot({ kind }: { kind: RowKind }) {
  if (kind === "active") {
    return (
      <span
        aria-hidden
        className="inline-block size-2 shrink-0 rounded-full bg-emerald-500 dark:bg-emerald-400"
      />
    )
  }
  if (kind === "archived") {
    return (
      <span
        aria-hidden
        className="inline-block size-2 shrink-0 rounded-full border border-muted-foreground/40"
      />
    )
  }
  return (
    <span
      aria-hidden
      className="inline-block size-1.5 shrink-0 rounded-full bg-muted-foreground/40"
    />
  )
}

function RowMenu({
  kind,
  labels,
  onRename,
  onActivate,
  onArchive,
  onUnarchive,
  onDelete,
}: {
  kind: RowKind
  labels: {
    rename: string
    useThisVersion: string
    archive: string
    unarchive: string
    delete: string
  }
  onRename: () => void
  onActivate: () => void
  onArchive: () => void
  onUnarchive: () => void
  onDelete: () => void
}) {
  return (
    <DropdownMenuContent align="end" className="w-44">
      <DropdownMenuItem onSelect={onRename}>
        <PencilIcon className="size-3.5" />
        {labels.rename}
      </DropdownMenuItem>
      {kind === "draft" ? (
        <DropdownMenuItem onSelect={onActivate}>
          <span
            aria-hidden
            className="inline-block size-2 rounded-full bg-emerald-500 dark:bg-emerald-400"
          />
          {labels.useThisVersion}
        </DropdownMenuItem>
      ) : null}
      {kind === "archived" ? (
        <DropdownMenuItem onSelect={onUnarchive}>
          <ArchiveRestoreIcon className="size-3.5" />
          {labels.unarchive}
        </DropdownMenuItem>
      ) : (
        <DropdownMenuItem onSelect={onArchive} disabled={kind === "active"}>
          <ArchiveIcon className="size-3.5" />
          {labels.archive}
        </DropdownMenuItem>
      )}
      <DropdownMenuSeparator />
      <DropdownMenuItem variant="destructive" onSelect={onDelete}>
        <Trash2Icon className="size-3.5" />
        {labels.delete}
      </DropdownMenuItem>
    </DropdownMenuContent>
  )
}

function FeaturedSourceRow({
  version,
  isCurrent,
  label,
  onPick,
}: {
  version: SegmentationVersion
  isCurrent: boolean
  label: string
  onPick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onPick}
      aria-current={isCurrent ? "true" : undefined}
      className={cn(
        "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-start outline-none transition-colors",
        "hover:bg-muted/30 focus-visible:bg-muted/40",
        isCurrent ? "bg-muted/50" : ""
      )}
    >
      <BrandOrnament
        aria-hidden
        className="size-2.5 shrink-0 text-muted-foreground/70"
      />
      <span className="min-w-0 flex-1 truncate text-sm text-foreground/90">
        {version.title || label}
      </span>
      <span className="shrink-0 text-[0.7rem] italic text-muted-foreground/80">
        {label}
      </span>
    </button>
  )
}

function RenameDialog({
  version,
  onCancel,
  onConfirm,
  isPending,
  labels,
}: {
  version: SegmentationVersion | null
  onCancel: () => void
  onConfirm: (title: string) => void
  isPending: boolean
  labels: {
    title: string
    label: string
    placeholder: string
    save: string
    cancel: string
  }
}) {
  const [trackedId, setTrackedId] = useState<string | null>(null)
  const [value, setValue] = useState("")
  const currentId = version?.public_id ?? null
  if (currentId !== trackedId) {
    setTrackedId(currentId)
    setValue(version?.title ?? "")
  }
  const open = version !== null

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onCancel()
      }}
    >
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{labels.title}</DialogTitle>
          <DialogDescription className="sr-only">
            {labels.title}
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            const trimmed = value.trim()
            if (trimmed.length === 0) return
            onConfirm(trimmed)
          }}
          className="flex flex-col gap-3"
        >
          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-muted-foreground">
              {labels.label}
            </span>
            <Input
              type="text"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={labels.placeholder}
              autoFocus
              disabled={isPending}
            />
          </label>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={isPending}>
                {labels.cancel}
              </Button>
            </DialogClose>
            <Button
              type="submit"
              disabled={isPending || value.trim().length === 0}
            >
              {labels.save}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function DeleteConfirmDialog({
  version,
  onCancel,
  onConfirm,
  isPending,
  labels,
}: {
  version: SegmentationVersion | null
  onCancel: () => void
  onConfirm: () => void
  isPending: boolean
  labels: {
    title: string
    body: string
    confirm: string
    cancel: string
  }
}) {
  return (
    <AlertDialog
      open={version !== null}
      onOpenChange={(next) => {
        if (!next) onCancel()
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{labels.title}</AlertDialogTitle>
          <AlertDialogDescription>{labels.body}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>
            {labels.cancel}
          </AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={(e) => {
              e.preventDefault()
              onConfirm()
            }}
            disabled={isPending}
          >
            {labels.confirm}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
