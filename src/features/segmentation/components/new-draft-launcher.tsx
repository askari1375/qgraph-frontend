"use client"

import { useQuery } from "@tanstack/react-query"
import { Plus } from "lucide-react"
import { usePathname, useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { useState } from "react"

import { Button } from "@/components/ui/button"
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
import { Separator } from "@/components/ui/separator"
import {
  listPublicWorkspaceVersions,
  listPublicWorkspaces,
  listWorkspaceVersions,
  type Workspace,
} from "@/services/segmentation"

import { useFeaturedActiveVersionForSurah } from "../hooks/use-featured-active-version"
import { useWorkspaceVersions } from "../hooks/use-workspace-versions"

type TriggerVariant = "primary" | "compact"

export function NewDraftLauncher({
  workspaceSlug,
  surahNumber,
  triggerVariant = "primary",
}: {
  workspaceSlug: string
  surahNumber: number
  triggerVariant?: TriggerVariant
}) {
  const t = useTranslations("segmentation.newDraft")
  const tEditor = useTranslations("segmentation.editor")
  const [open, setOpen] = useState(false)

  return (
    <>
      {triggerVariant === "compact" ? (
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={tEditor("newDraft")}
          onClick={() => setOpen(true)}
        >
          <Plus className="size-4" aria-hidden />
        </Button>
      ) : (
        <Button
          type="button"
          variant="default"
          onClick={() => setOpen(true)}
          title={tEditor("newDraftHint")}
        >
          {tEditor("newDraft")}
        </Button>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {t("modalTitle", { number: surahNumber })}
            </DialogTitle>
            <DialogDescription>{t("modalSubtitle")}</DialogDescription>
          </DialogHeader>
          <NewDraftBody
            workspaceSlug={workspaceSlug}
            surahNumber={surahNumber}
            onClose={() => setOpen(false)}
            modalOpen={open}
          />
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              {t("cancel")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

function NewDraftBody({
  workspaceSlug,
  surahNumber,
  onClose,
  modalOpen,
}: {
  workspaceSlug: string
  surahNumber: number
  onClose: () => void
  modalOpen: boolean
}) {
  const t = useTranslations("segmentation.newDraft")
  const router = useRouter()
  const pathname = usePathname()

  const featuredQuery = useFeaturedActiveVersionForSurah({
    surahNumber,
    enabled: modalOpen,
  })

  const olderVersionsQuery = useWorkspaceVersions({
    workspaceSlug,
    surahNumber,
    enabled: modalOpen,
  })
  const olderVersions = (olderVersionsQuery.data ?? []).filter(
    (v) => v.status !== "active"
  )

  const goScratch = () => {
    onClose()
    router.replace(`${pathname}?new=scratch`)
  }
  const goSource = (publicId: string) => {
    onClose()
    router.replace(`${pathname}?source=${publicId}`)
  }

  const [pickedWorkspace, setPickedWorkspace] = useState<string>("")
  const [pickedOlder, setPickedOlder] = useState<string>("")

  return (
    <div className="flex flex-col gap-5">
      <OptionRow
        title={t("scratchTitle")}
        description={t("scratchDescription")}
      >
        <Button type="button" onClick={goScratch} size="sm">
          {t("scratchPick")}
        </Button>
      </OptionRow>

      <Separator />

      <OptionRow
        title={t("featuredTitle")}
        description={t("featuredDescription")}
      >
        {featuredQuery.isLoading ? (
          <p className="text-xs text-muted-foreground">{t("loading")}</p>
        ) : featuredQuery.data ? (
          <Button
            type="button"
            size="sm"
            onClick={() => goSource(featuredQuery.data!.public_id)}
          >
            {t("featuredPick")}
          </Button>
        ) : (
          <p className="text-xs text-muted-foreground">
            {t("featuredUnavailable")}
          </p>
        )}
      </OptionRow>

      <Separator />

      <OptionRow
        title={t("workspaceTitle")}
        description={t("workspaceDescription")}
      >
        <WorkspaceSourcePicker
          currentWorkspaceSlug={workspaceSlug}
          surahNumber={surahNumber}
          modalOpen={modalOpen}
          pickedWorkspace={pickedWorkspace}
          onPickWorkspace={setPickedWorkspace}
          onConfirm={goSource}
        />
      </OptionRow>

      <Separator />

      <OptionRow title={t("olderTitle")} description={t("olderDescription")}>
        {olderVersionsQuery.isLoading ? (
          <p className="text-xs text-muted-foreground">{t("loading")}</p>
        ) : olderVersions.length === 0 ? (
          <p className="text-xs text-muted-foreground">{t("olderUnavailable")}</p>
        ) : (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Select value={pickedOlder} onValueChange={setPickedOlder}>
              <SelectTrigger
                className="sm:w-56"
                aria-label={t("olderPickerLabel")}
              >
                <SelectValue placeholder={t("olderPickerPlaceholder")} />
              </SelectTrigger>
              <SelectContent>
                {olderVersions.map((v) => (
                  <SelectItem key={v.public_id} value={v.public_id}>
                    {v.title || v.public_id.slice(0, 6)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              type="button"
              size="sm"
              disabled={!pickedOlder}
              onClick={() => goSource(pickedOlder)}
            >
              {t("olderPick")}
            </Button>
          </div>
        )}
      </OptionRow>
    </div>
  )
}

function OptionRow({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
      <div className="min-w-0 flex-1">
        <h3 className="text-sm font-medium">{title}</h3>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  )
}

function WorkspaceSourcePicker({
  currentWorkspaceSlug,
  surahNumber,
  modalOpen,
  pickedWorkspace,
  onPickWorkspace,
  onConfirm,
}: {
  currentWorkspaceSlug: string
  surahNumber: number
  modalOpen: boolean
  pickedWorkspace: string
  onPickWorkspace: (slug: string) => void
  onConfirm: (publicId: string) => void
}) {
  const t = useTranslations("segmentation.newDraft")
  const workspacesQuery = useQuery<{
    personal: Workspace[]
    publicWs: Workspace[]
  }>({
    queryKey: ["segmentation", "new-draft", "accessible-workspaces"],
    enabled: modalOpen,
    queryFn: async () => {
      const [publicPage] = await Promise.all([
        listPublicWorkspaces({ page_size: 100 }),
      ])
      return { personal: [], publicWs: publicPage.results }
    },
    staleTime: 60_000,
  })

  const allWorkspaces = workspacesQuery.data
    ? [...workspacesQuery.data.personal, ...workspacesQuery.data.publicWs].filter(
        (w) => w.slug !== currentWorkspaceSlug && !w.is_featured
      )
    : []

  const picked = allWorkspaces.find((w) => w.slug === pickedWorkspace) ?? null

  const sourceQuery = useQuery({
    queryKey: [
      "segmentation",
      "new-draft",
      "source-active",
      picked?.slug ?? "",
      surahNumber,
    ],
    enabled: modalOpen && Boolean(picked),
    queryFn: async () => {
      if (!picked) return null
      const fetcher =
        picked.visibility === "public"
          ? listPublicWorkspaceVersions
          : listWorkspaceVersions
      const page = await fetcher(picked.slug, {
        surah_number: surahNumber,
        status: "active",
        page_size: 1,
      })
      return page.results[0] ?? null
    },
    staleTime: 60_000,
  })

  if (workspacesQuery.isLoading) {
    return <p className="text-xs text-muted-foreground">{t("loading")}</p>
  }

  if (allWorkspaces.length === 0) {
    return (
      <p className="text-xs text-muted-foreground">
        {t("workspaceUnavailable")}
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <Select value={pickedWorkspace} onValueChange={onPickWorkspace}>
        <SelectTrigger
          className="sm:w-56"
          aria-label={t("workspacePickerLabel")}
        >
          <SelectValue placeholder={t("workspacePickerPlaceholder")} />
        </SelectTrigger>
        <SelectContent>
          {allWorkspaces.map((w) => (
            <SelectItem key={w.slug} value={w.slug}>
              {w.title}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button
        type="button"
        size="sm"
        disabled={!picked || sourceQuery.isLoading || !sourceQuery.data}
        onClick={() => sourceQuery.data && onConfirm(sourceQuery.data.public_id)}
      >
        {t("workspacePick")}
      </Button>
      {picked && !sourceQuery.isLoading && !sourceQuery.data ? (
        <p className="text-xs text-muted-foreground">
          {t("workspaceUnavailable")}
        </p>
      ) : null}
    </div>
  )
}
