import { useTranslations } from "next-intl"

import { BrandOrnament } from "@/components/brand-mark"

export function SourceBadge() {
  const t = useTranslations("segmentation.toolbar")
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-muted/40 px-2.5 py-0.5 text-[0.7rem] font-medium tracking-tight text-foreground/80"
      data-source="featured"
    >
      <BrandOrnament className="size-2.5 text-muted-foreground/70" />
      {t("sourceFeatured")}
    </span>
  )
}
