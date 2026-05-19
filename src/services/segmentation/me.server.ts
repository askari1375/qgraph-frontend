import "server-only"

import { cache } from "react"

import { cookies } from "next/headers"

import { API_URL } from "@/lib/env"

import { SEGMENTATION_PATHS } from "./paths"
import type { CurrentSegmentationVersion } from "./types"

export const getCurrentSegmentationVersion = cache(
  async (surahNumber: number): Promise<CurrentSegmentationVersion | null> => {
    const cookieStore = await cookies()
    const cookieHeader = cookieStore
      .getAll()
      .map((c) => `${c.name}=${c.value}`)
      .join("; ")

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
