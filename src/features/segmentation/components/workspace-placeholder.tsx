import Link from "next/link"
import { getTranslations } from "next-intl/server"

import { BrandOrnament } from "@/components/brand-mark"
import { Button } from "@/components/ui/button"

export async function WorkspacePlaceholder({
  title,
  body,
}: {
  title: string
  body: string
}) {
  const t = await getTranslations("segmentation.placeholder")

  return (
    <main className="flex-1">
      <section className="mx-auto flex max-w-md flex-col items-center gap-6 px-6 py-28 text-center">
        <span className="inline-flex items-center gap-3 text-[0.65rem] uppercase tracking-[0.22em] text-muted-foreground">
          <BrandOrnament className="size-2.5 opacity-70" />
          <span>{t("comingSoonKicker")}</span>
          <BrandOrnament className="size-2.5 opacity-70" />
        </span>
        <h1 className="text-balance text-2xl font-semibold tracking-tight md:text-3xl">
          {title}
        </h1>
        <p className="text-sm text-muted-foreground">{body}</p>
        <Button variant="link" asChild>
          <Link href="/segmentation">{t("backToDashboard")}</Link>
        </Button>
      </section>
    </main>
  )
}
