import { notFound } from "next/navigation"
import { getTranslations } from "next-intl/server"

import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { WorkspaceNotFound } from "@/features/segmentation/components/workspace-not-found"
import { WorkspacePlaceholder } from "@/features/segmentation/components/workspace-placeholder"
import { resolveWorkspaceServer } from "@/services/segmentation/workspaces.server"

type Params = Promise<{ slug: string; surah: string }>

function parseSurahNumber(raw: string): number {
  const n = Number.parseInt(raw, 10)
  if (!Number.isFinite(n) || n < 1 || n > 114) {
    notFound()
  }
  return n
}

export default async function WorkspaceSurahPage({
  params,
}: {
  params: Params
}) {
  const { slug, surah } = await params
  const surahNumber = parseSurahNumber(surah)
  const [t, resolved] = await Promise.all([
    getTranslations("segmentation.placeholder"),
    resolveWorkspaceServer(slug),
  ])

  return (
    <>
      <SiteHeader />
      {resolved ? (
        <WorkspacePlaceholder
          title={t("surahTitle", {
            workspace: resolved.workspace.title,
            number: surahNumber,
          })}
          body={t("surahBody")}
        />
      ) : (
        <WorkspaceNotFound />
      )}
      <SiteFooter />
    </>
  )
}
