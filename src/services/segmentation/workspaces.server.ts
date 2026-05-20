import "server-only"

import { cache } from "react"

import { cookies } from "next/headers"

import { API_URL } from "@/lib/env"

import { SEGMENTATION_PATHS } from "./paths"
import type {
  ListSegmentationVersionsParams,
  Paginated,
  ResolvedWorkspace,
  SegmentationVersion,
  Tag,
  Workspace,
} from "./types"

async function readCookieHeader(): Promise<string> {
  const cookieStore = await cookies()
  return cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ")
}

async function authedJson<T>(path: string): Promise<T | null> {
  const cookieHeader = await readCookieHeader()
  if (!cookieHeader) return null

  const response = await fetch(`${API_URL}${path}`, {
    headers: { cookie: cookieHeader },
    cache: "no-store",
  })

  if (response.status === 401 || response.status === 403 || response.status === 404) {
    return null
  }
  if (!response.ok) {
    throw new Error(`Authed request failed: ${path} (status ${response.status})`)
  }
  return (await response.json()) as T
}

async function publicJson<T>(path: string): Promise<T | null> {
  const response = await fetch(`${API_URL}${path}`, {
    cache: "no-store",
  })
  if (response.status === 404) return null
  if (!response.ok) {
    throw new Error(`Public request failed: ${path} (status ${response.status})`)
  }
  return (await response.json()) as T
}

export const getMyWorkspaceServer = cache(
  async (): Promise<Workspace | null> => {
    return authedJson<Workspace>(SEGMENTATION_PATHS.myWorkspace)
  }
)

export const listMyWorkspacesServer = cache(
  async (): Promise<Workspace[]> => {
    const page = await authedJson<Paginated<Workspace>>(
      `${SEGMENTATION_PATHS.myWorkspaces}?page_size=100`
    )
    return page?.results ?? []
  }
)

export const getWorkspaceBySlugServer = cache(
  async (slug: string): Promise<Workspace | null> => {
    return authedJson<Workspace>(SEGMENTATION_PATHS.workspaceBySlug(slug))
  }
)

export const getPublicWorkspaceBySlugServer = cache(
  async (slug: string): Promise<Workspace | null> => {
    return publicJson<Workspace>(
      SEGMENTATION_PATHS.publicWorkspaceBySlug(slug)
    )
  }
)

export const listWorkspaceVersionsServer = cache(
  async (
    slug: string,
    params: ListSegmentationVersionsParams = {}
  ): Promise<SegmentationVersion[]> => {
    const query = new URLSearchParams()
    if (params.surah_number !== undefined) {
      query.set("surah_number", String(params.surah_number))
    }
    if (params.status) query.set("status", params.status)
    if (params.ordering) query.set("ordering", params.ordering)
    query.set("page_size", String(params.page_size ?? 200))
    const path = `${SEGMENTATION_PATHS.workspaceVersions(slug)}?${query.toString()}`
    const page = await authedJson<Paginated<SegmentationVersion>>(path)
    return page?.results ?? []
  }
)

export const listWorkspaceTagsServer = cache(
  async (slug: string): Promise<Tag[]> => {
    const path = `${SEGMENTATION_PATHS.workspaceTags(slug)}?page_size=200`
    const page = await authedJson<Paginated<Tag>>(path)
    return page?.results ?? []
  }
)

export const listPublicWorkspaceTagsServer = cache(
  async (slug: string): Promise<Tag[]> => {
    const path = `${SEGMENTATION_PATHS.publicWorkspaceTags(slug)}?page_size=200`
    const page = await publicJson<Paginated<Tag>>(path)
    return page?.results ?? []
  }
)

export const resolveWorkspaceServer = cache(
  async (slug: string): Promise<ResolvedWorkspace | null> => {
    const owned = await getWorkspaceBySlugServer(slug)
    if (owned) {
      return { workspace: owned, access: "owner" }
    }
    const publicWorkspace = await getPublicWorkspaceBySlugServer(slug)
    if (publicWorkspace) {
      return { workspace: publicWorkspace, access: "public" }
    }
    return null
  }
)
