import { getTranslations } from "next-intl/server"

import { BrandOrnament } from "@/components/brand-mark"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { Separator } from "@/components/ui/separator"
import { BackLink } from "@/features/segmentation/components/back-link"
import { WorkspaceNotFound } from "@/features/segmentation/components/workspace-not-found"
import { WorkspaceTagsManager } from "@/features/segmentation/components/workspace-tags-manager"
import { WorkspaceTagsReadOnly } from "@/features/segmentation/components/workspace-tags-read-only"
import {
  listPublicWorkspaceTagsServer,
  listWorkspaceTagsServer,
  resolveWorkspaceServer,
} from "@/services/segmentation/workspaces.server"

type Params = Promise<{ slug: string }>

export default async function WorkspaceTagsPage({
  params,
}: {
  params: Params
}) {
  const { slug } = await params
  const resolved = await resolveWorkspaceServer(slug)

  if (!resolved) {
    return (
      <>
        <SiteHeader />
        <WorkspaceNotFound />
        <SiteFooter />
      </>
    )
  }

  const [t, tReader] = await Promise.all([
    getTranslations("segmentation.tagsPage"),
    getTranslations("segmentation.workspaceReader"),
  ])

  const dashboardHref = `/segmentation?workspace=${encodeURIComponent(resolved.workspace.slug)}`
  const backToDashboard = (
    <div className="mx-auto max-w-3xl px-6 pt-6">
      <BackLink
        href={dashboardHref}
        label={tReader("backToDashboard")}
        ariaLabel={tReader("backToDashboardAria")}
      />
    </div>
  )

  if (resolved.access === "owner") {
    const tags = await listWorkspaceTagsServer(resolved.workspace.slug)
    return (
      <>
        <SiteHeader />
        <main className="flex-1">
          {backToDashboard}
          <section className="mx-auto flex max-w-3xl flex-col items-center gap-6 px-6 pt-10 pb-10 text-center md:pt-16">
            <span className="inline-flex items-center gap-3 text-[0.65rem] uppercase tracking-[0.22em] text-muted-foreground">
              <BrandOrnament className="size-2.5 opacity-70" />
              <span>
                {t("kicker", { workspace: resolved.workspace.title })}
              </span>
              <BrandOrnament className="size-2.5 opacity-70" />
            </span>
            <h1 className="text-balance text-3xl font-semibold leading-[1.1] tracking-tight md:text-4xl">
              {t("title")}
            </h1>
            <p className="max-w-md text-balance text-sm text-muted-foreground md:text-base">
              {t("subtitle", { workspace: resolved.workspace.title })}
            </p>
            <Separator className="mt-2 w-12 opacity-60" />
          </section>
          <section className="mx-auto max-w-3xl px-6 pb-24">
            <WorkspaceTagsManager
              workspaceSlug={resolved.workspace.slug}
              initialTags={tags}
            />
          </section>
        </main>
        <SiteFooter />
      </>
    )
  }

  const tags = await listPublicWorkspaceTagsServer(resolved.workspace.slug)
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        {backToDashboard}
        <section className="mx-auto flex max-w-3xl flex-col items-center gap-6 px-6 pt-10 pb-10 text-center md:pt-16">
          <span className="inline-flex items-center gap-3 text-[0.65rem] uppercase tracking-[0.22em] text-muted-foreground">
            <BrandOrnament className="size-2.5 opacity-70" />
            <span>
              {t("publicKicker", { workspace: resolved.workspace.title })}
            </span>
            <BrandOrnament className="size-2.5 opacity-70" />
          </span>
          <h1 className="text-balance text-3xl font-semibold leading-[1.1] tracking-tight md:text-4xl">
            {t("publicTitle")}
          </h1>
          <p className="max-w-md text-balance text-sm text-muted-foreground md:text-base">
            {t("publicSubtitle")}
          </p>
          <Separator className="mt-2 w-12 opacity-60" />
        </section>
        <section className="mx-auto max-w-3xl px-6 pb-24">
          <WorkspaceTagsReadOnly
            tags={tags}
            emptyLabel={t("emptyPublic")}
            colorAriaLabel={t("row.colorAria")}
          />
        </section>
      </main>
      <SiteFooter />
    </>
  )
}
