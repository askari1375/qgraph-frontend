import { getTranslations } from "next-intl/server"

export async function Hero() {
  const t = await getTranslations("hero")

  return (
    <section className="relative w-full overflow-hidden">
      <div className="mx-auto flex max-w-2xl flex-col items-center gap-6 px-6 pt-6 pb-10 text-center md:pt-8 md:pb-14">
        <h1 className="text-balance text-4xl font-semibold leading-[1.05] tracking-tight md:text-6xl">
          {t("title")}
        </h1>
        <p className="text-balance max-w-xl text-base text-muted-foreground md:text-lg">
          {t("subtitle")}
        </p>
      </div>
    </section>
  )
}
