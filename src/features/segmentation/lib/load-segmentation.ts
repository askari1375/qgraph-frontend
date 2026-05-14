import { getAllSurahAyahs } from "@/services/quran"
import { getAllSegments } from "@/services/segmentation"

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
