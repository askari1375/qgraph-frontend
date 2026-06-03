import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"

import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"
import { AppGrid } from "@/features/landing/app-grid"
import { AyahCard } from "@/features/landing/ayah-card"
import { Hero } from "@/features/landing/hero"
import { LogomarkDivider } from "@/features/landing/logomark-divider"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("hero")
  return {
    description: t("subtitle"),
    alternates: { canonical: "/" },
    openGraph: {
      title: "QGraph",
      description: t("subtitle"),
      url: "/",
    },
    twitter: {
      card: "summary_large_image",
      title: "QGraph",
      description: t("subtitle"),
    },
  }
}

export default function LandingPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <AyahCard />
        <LogomarkDivider />
        <Hero />
        <AppGrid />
      </main>
      <SiteFooter />
    </>
  )
}
