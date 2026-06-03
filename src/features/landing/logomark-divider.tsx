import { getTranslations } from "next-intl/server"
import Image from "next/image"

import { Separator } from "@/components/ui/separator"

export async function LogomarkDivider() {
  const t = await getTranslations("brand")
  const alt = t("logoAlt")

  return (
    <div className="mx-auto flex max-w-2xl items-center gap-6 px-6 py-10 md:py-14">
      <Separator className="flex-1 opacity-50" />
      <span className="relative block size-12 md:size-14">
        <Image
          src="/icon_light.png"
          alt={alt}
          fill
          sizes="(min-width: 768px) 56px, 48px"
          priority
          className="block object-contain dark:hidden"
        />
        <Image
          src="/icon_dark.png"
          alt=""
          fill
          sizes="(min-width: 768px) 56px, 48px"
          aria-hidden
          className="hidden object-contain dark:block"
        />
      </span>
      <Separator className="flex-1 opacity-50" />
    </div>
  )
}
