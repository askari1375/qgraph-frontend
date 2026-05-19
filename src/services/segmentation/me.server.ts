import "server-only"

import { cache } from "react"

import { cookies } from "next/headers"

import { API_URL } from "@/lib/env"

import { SEGMENTATION_PATHS } from "./paths"
import type {
  CurrentSegmentationVersion,
  Paginated,
  SegmentationVersion,
  SegmentWithTags,
} from "./types"

async function readCookieHeader(): Promise<string> {
  const cookieStore = await cookies()
  return cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ")
}

export const getCurrentSegmentationVersion = cache(
  async (surahNumber: number): Promise<CurrentSegmentationVersion | null> => {
    const cookieHeader = await readCookieHeader()
    if (!cookieHeader) return null

    const response = await fetch(
      `${API_URL}${SEGMENTATION_PATHS.currentVersion(surahNumber)}`,
      {
        headers: { cookie: cookieHeader },
        cache: "no-store",
      }
    )

    if (response.status === 404) return null
    if (!response.ok) {
      throw new Error(
        `Failed to load current segmentation version (status ${response.status})`
      )
    }

    return (await response.json()) as CurrentSegmentationVersion
  }
)

export const getOwnedSegmentationVersion = cache(
  async (publicId: string): Promise<SegmentationVersion | null> => {
    const cookieHeader = await readCookieHeader()
    if (!cookieHeader) return null

    const response = await fetch(
      `${API_URL}${SEGMENTATION_PATHS.ownerVersion(publicId)}`,
      {
        headers: { cookie: cookieHeader },
        cache: "no-store",
      }
    )

    if (response.status === 404 || response.status === 403) return null
    if (!response.ok) {
      throw new Error(
        `Failed to load owned segmentation version (status ${response.status})`
      )
    }

    return (await response.json()) as SegmentationVersion
  }
)

export const getAllOwnedSegments = cache(
  async (publicId: string): Promise<SegmentWithTags[] | null> => {
    const cookieHeader = await readCookieHeader()
    if (!cookieHeader) return null

    const results: SegmentWithTags[] = []
    let page = 1
    while (true) {
      const url = `${API_URL}${SEGMENTATION_PATHS.ownerVersionSegments(
        publicId
      )}?page=${page}&page_size=200`
      const response = await fetch(url, {
        headers: { cookie: cookieHeader },
        cache: "no-store",
      })
      if (response.status === 404 || response.status === 403) return null
      if (!response.ok) {
        throw new Error(
          `Failed to load owned segments (status ${response.status})`
        )
      }
      const body = (await response.json()) as Paginated<SegmentWithTags>
      results.push(...body.results)
      if (!body.next) break
      page += 1
    }
    return results.sort((a, b) => a.start_ayah_number - b.start_ayah_number)
  }
)
