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
