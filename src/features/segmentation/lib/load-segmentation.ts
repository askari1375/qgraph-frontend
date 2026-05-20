import { getAllSurahAyahs } from "@/services/quran"
import { getAllSegments } from "@/services/segmentation"
import { getAllOwnedSegments } from "@/services/segmentation/me.server"

import { groupSegments, type SegmentBlock } from "./group-segments"

export async function loadSegmentation(
  surahNumber: number,
  versionPublicId: string
): Promise<{ blocks: SegmentBlock[] }> {
  const [ayahs, segments] = await Promise.all([
    getAllSurahAyahs(surahNumber),
    getAllSegments(versionPublicId),
  ])
  return { blocks: groupSegments(ayahs, segments) }
}

export async function loadOwnedSegmentation(
  surahNumber: number,
  versionPublicId: string
): Promise<{ blocks: SegmentBlock[] } | null> {
  const [ayahs, segments] = await Promise.all([
    getAllSurahAyahs(surahNumber),
    getAllOwnedSegments(versionPublicId),
  ])
  if (segments === null) return null
  return { blocks: groupSegments(ayahs, segments) }
}

/**
 * Load a source version's blocks for a new-draft initialization. Tries the
 * owned (authed) fetch first; falls back to the public segments endpoint.
 * Returns null if both fail.
 */
export async function loadSourceSegmentation(
  surahNumber: number,
  sourcePublicId: string
): Promise<{ blocks: SegmentBlock[] } | null> {
  const ayahs = await getAllSurahAyahs(surahNumber)
  const owned = await getAllOwnedSegments(sourcePublicId)
  if (owned !== null) {
    return { blocks: groupSegments(ayahs, owned) }
  }
  try {
    const publicSegments = await getAllSegments(sourcePublicId)
    return { blocks: groupSegments(ayahs, publicSegments) }
  } catch {
    return null
  }
}
