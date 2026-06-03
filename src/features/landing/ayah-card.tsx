import { getTranslations } from "next-intl/server"

export async function AyahCard() {
  const t = await getTranslations("ayah")

  return (
    <section className="w-full">
      <div className="mx-auto flex max-w-2xl flex-col items-center gap-8 px-6 pt-16 pb-8 text-center md:pt-24 md:pb-12">
        <span className="text-[0.7rem] uppercase tracking-[0.22em] text-muted-foreground">
          {t("surahLabel")}
        </span>
        <figure className="flex flex-col items-center gap-6">
          <blockquote
            dir="rtl"
            lang="ar"
            className="font-[family-name:var(--font-arabic)] text-2xl leading-[1.95] md:text-[2.5rem] md:leading-[1.85]"
          >
            {t("arabic")}
          </blockquote>
          <figcaption className="flex flex-col items-center gap-2 text-muted-foreground">
            <span className="text-balance text-sm leading-relaxed md:text-base">
              {t("translation")}
            </span>
            <span className="text-[0.7rem] uppercase tracking-[0.22em] opacity-80">
              {t("reference")}
            </span>
          </figcaption>
        </figure>
      </div>
    </section>
  )
}
