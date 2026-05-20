import { getTranslations } from "next-intl/server"

import { SurahRow } from "@/features/quran/components/surah-row"
import { cn } from "@/lib/utils"
import type { Surah } from "@/services/quran"

export async function WorkspaceSurahPicker({
  surahs,
  basePath,
  markedSurahNumbers,
}: {
  surahs: Surah[]
  basePath: string
  markedSurahNumbers?: ReadonlySet<number>
}) {
  const t = await getTranslations("quran.reader")
  const tWs = await getTranslations("segmentation.workspaceReader")

  if (surahs.length === 0) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-3 rounded-xl border border-dashed border-border/60 px-6 py-12 text-center">
        <h2 className="text-base font-medium tracking-tight">
          {tWs("emptyPickerTitle")}
        </h2>
        <p className="text-sm text-muted-foreground">{tWs("emptyPickerBody")}</p>
      </div>
    )
  }

  return (
    <ul className="divide-y divide-border/60" role="list">
      {surahs.map((surah) => {
        const isMarked = markedSurahNumbers?.has(surah.number) ?? false
        return (
          <li
            key={surah.number}
            className={cn(
              "relative",
              isMarked &&
                "before:absolute before:start-0 before:top-2 before:bottom-2 before:w-0.5 before:rounded-full before:bg-primary/70"
            )}
            data-has-version={isMarked || undefined}
          >
            <SurahRow
              surah={surah}
              basePath={basePath}
              revelationLabel={
                surah.revelation_place ? t(surah.revelation_place) : undefined
              }
            />
            {isMarked ? (
              <span
                aria-label={tWs("hasVersionBadge")}
                className="pointer-events-none absolute end-2 top-2 inline-flex items-center rounded-full bg-primary/10 px-1.5 py-0.5 text-[0.55rem] uppercase tracking-[0.18em] text-primary"
              >
                {tWs("hasVersionBadge")}
              </span>
            ) : null}
          </li>
        )
      })}
    </ul>
  )
}
