import { getTranslations } from "next-intl/server"

import { SurahRow } from "@/features/quran/components/surah-row"
import type { Surah } from "@/services/quran"

export async function WorkspaceSurahPicker({
  surahs,
  basePath,
}: {
  surahs: Surah[]
  basePath: string
}) {
  const t = await getTranslations("quran.reader")

  if (surahs.length === 0) {
    const tEmpty = await getTranslations("segmentation.workspaceReader")
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-3 rounded-xl border border-dashed border-border/60 px-6 py-12 text-center">
        <h2 className="text-base font-medium tracking-tight">
          {tEmpty("emptyPickerTitle")}
        </h2>
        <p className="text-sm text-muted-foreground">{tEmpty("emptyPickerBody")}</p>
      </div>
    )
  }

  return (
    <ul className="divide-y divide-border/60" role="list">
      {surahs.map((surah) => (
        <li key={surah.number}>
          <SurahRow
            surah={surah}
            basePath={basePath}
            revelationLabel={
              surah.revelation_place ? t(surah.revelation_place) : undefined
            }
          />
        </li>
      ))}
    </ul>
  )
}
