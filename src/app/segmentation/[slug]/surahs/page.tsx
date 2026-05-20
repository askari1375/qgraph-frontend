import { getTranslations } from "next-intl/server"

import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { WorkspaceNotFound } from "@/features/segmentation/components/workspace-not-found"
import { WorkspacePlaceholder } from "@/features/segmentation/components/workspace-placeholder"
import { resolveWorkspaceServer } from "@/services/segmentation/workspaces.server"

type Params = Promise<{ slug: string }>

export default async function WorkspaceSurahsPage({
  params,
}: {
  params: Params
}) {
  const { slug } = await params
  const [t, resolved] = await Promise.all([
    getTranslations("segmentation.placeholder"),
    resolveWorkspaceServer(slug),
  ])

  return (
    <>
      <SiteHeader />
      {resolved ? (
        <WorkspacePlaceholder
          title={t("surahsTitle", { workspace: resolved.workspace.title })}
          body={t("surahsBody")}
        />
      ) : (
        <WorkspaceNotFound />
      )}
      <SiteFooter />
    </>
  )
}
