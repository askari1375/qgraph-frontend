import { notFound, redirect } from "next/navigation"

import { parseSurahNumber } from "@/features/quran/lib/parse"
import { getServerSession } from "@/lib/auth/session.server"
import { getFeaturedWorkspace } from "@/services/segmentation"
import { getMyWorkspaceServer } from "@/services/segmentation/workspaces.server"

type Params = Promise<{ slug: string }>
type Search = Promise<{ v?: string; view?: string }>

function isNumericSurahSlug(slug: string): boolean {
  return /^\d+$/.test(slug)
}

function buildSearchSuffix(search: { v?: string; view?: string }): string {
  const params = new URLSearchParams()
  if (search.v) params.set("v", search.v)
  if (search.view) params.set("view", search.view)
  const query = params.toString()
  return query ? `?${query}` : ""
}

async function resolveDestinationSlug(): Promise<string | null> {
  const user = await getServerSession()
  if (user) {
    const workspace = await getMyWorkspaceServer()
    if (workspace) return workspace.slug
  }
  try {
    const featured = await getFeaturedWorkspace()
    return featured.slug
  } catch {
    return null
  }
}

export default async function SegmentationLegacySlugPage({
  params,
  searchParams,
}: {
  params: Params
  searchParams: Search
}) {
  const { slug } = await params
  const search = await searchParams

  if (!isNumericSurahSlug(slug)) {
    redirect(`/segmentation/${slug}/surahs${buildSearchSuffix(search)}`)
  }

  const surahNumber = parseSurahNumber(slug)
  if (surahNumber === null) notFound()

  const destinationSlug = await resolveDestinationSlug()
  if (!destinationSlug) notFound()

  redirect(
    `/segmentation/${destinationSlug}/surahs/${surahNumber}${buildSearchSuffix(search)}`
  )
}
