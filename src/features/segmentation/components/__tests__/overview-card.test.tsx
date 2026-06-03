import { describe, expect, it } from "vitest"

import type { Ayah } from "@/services/quran"

import { makeArabicOverviewContent } from "../../lib/overview-content"
import { OverviewCard } from "../overview-card"

import { renderWithProviders } from "../../../../../tests/test-utils"

function ayah(n: number): Ayah {
  return {
    number_global: 1000 + n,
    surah_number: 2,
    number_in_surah: n,
    text_ar: `آية ${n}`,
  }
}

describe("OverviewCard", () => {
  it("renders each ayah's Arabic text in source order", () => {
    renderWithProviders(
      <OverviewCard
        content={makeArabicOverviewContent([ayah(1), ayah(2), ayah(3)])}
        color={null}
        ariaLabel="Ayahs 1-3"
      />
    )
    const card = document.querySelector(
      "[data-overview-card]"
    ) as HTMLElement | null
    expect(card).not.toBeNull()
    const text = card!.textContent ?? ""
    expect(text.indexOf("آية 1")).toBeGreaterThanOrEqual(0)
    expect(text.indexOf("آية 1")).toBeLessThan(text.indexOf("آية 2"))
    expect(text.indexOf("آية 2")).toBeLessThan(text.indexOf("آية 3"))
  })

  it("applies tinted CSS vars when a valid color is provided", () => {
    renderWithProviders(
      <OverviewCard
        content={makeArabicOverviewContent([ayah(1)])}
        color="#a855f7"
        ariaLabel="Ayah 1"
      />
    )
    const card = document.querySelector(
      "[data-overview-card]"
    ) as HTMLElement
    expect(card.getAttribute("data-tinted")).toBe("")
    expect(card.style.getPropertyValue("--seg-tint-light")).toMatch(/oklch\(/)
    expect(card.style.getPropertyValue("--seg-tint-dark")).toMatch(/oklch\(/)
    expect(card.style.getPropertyValue("--seg-border-light")).toMatch(/oklch\(/)
    expect(card.style.getPropertyValue("--seg-border-dark")).toMatch(/oklch\(/)
  })

  it("renders as an untinted gap card when color is null", () => {
    renderWithProviders(
      <OverviewCard
        content={makeArabicOverviewContent([ayah(1)])}
        color={null}
        ariaLabel="gap"
      />
    )
    const card = document.querySelector(
      "[data-overview-card]"
    ) as HTMLElement
    expect(card.getAttribute("data-tinted")).toBeNull()
    expect(card.style.getPropertyValue("--seg-tint-light")).toBe("")
  })

  it("ignores unparseable colors and falls back to the gap style", () => {
    renderWithProviders(
      <OverviewCard
        content={makeArabicOverviewContent([ayah(1)])}
        color="not-a-color"
        ariaLabel="Ayah 1"
      />
    )
    const card = document.querySelector(
      "[data-overview-card]"
    ) as HTMLElement
    expect(card.getAttribute("data-tinted")).toBeNull()
  })

  it("emits an inline ayah marker for each ayah", () => {
    renderWithProviders(
      <OverviewCard
        content={makeArabicOverviewContent([ayah(1), ayah(2)])}
        color={null}
        ariaLabel="x"
      />
    )
    const card = document.querySelector(
      "[data-overview-card]"
    ) as HTMLElement
    const markers = card.querySelectorAll("[data-ayah-marker]")
    expect(markers).toHaveLength(2)
    expect(markers[0].getAttribute("data-ayah-number")).toBe("1")
    expect(markers[1].getAttribute("data-ayah-number")).toBe("2")
  })

  it("applies the requested aria-label", () => {
    renderWithProviders(
      <OverviewCard
        content={makeArabicOverviewContent([ayah(1)])}
        color={null}
        ariaLabel="Ayahs 1"
      />
    )
    const card = document.querySelector(
      "[data-overview-card]"
    ) as HTMLElement
    expect(card.getAttribute("aria-label")).toBe("Ayahs 1")
  })

  it("can render as a fixed-height area block without card margins", () => {
    renderWithProviders(
      <OverviewCard
        content={makeArabicOverviewContent([ayah(1)])}
        color={null}
        ariaLabel="Ayahs 1"
        heightPx={120}
        heightFraction={0.25}
      />
    )
    const card = document.querySelector(
      "[data-overview-card]"
    ) as HTMLElement
    expect(card.style.height).toBe("120px")
    expect(card.getAttribute("data-height-fraction")).toBe("0.2500")
    expect(card.className).not.toContain("mb-3")
  })

  it("applies overview font scaling through the content scale variable", () => {
    renderWithProviders(
      <OverviewCard
        content={makeArabicOverviewContent([ayah(1)])}
        color={null}
        ariaLabel="Ayah 1"
      />
    )

    const text = document.querySelector("[data-overview-card] p") as HTMLElement
    expect(text.style.fontSize).toContain("--overview-content-scale")
  })

  it("shows a low-detail range label when requested", () => {
    renderWithProviders(
      <OverviewCard
        content={makeArabicOverviewContent([ayah(1), ayah(2)])}
        color={null}
        ariaLabel="Ayahs 1-2"
        lowDetail
        rangeLabel="1–2"
      />
    )
    const card = document.querySelector(
      "[data-overview-card]"
    ) as HTMLElement
    expect(card.getAttribute("data-low-detail")).toBe("")
    expect(card.textContent).toContain("1–2")
    expect(card.textContent).not.toContain("آية 1")
  })

  it("renders plain overview content with its own direction", () => {
    renderWithProviders(
      <OverviewCard
        content={{
          kind: "plain",
          text: "A short summary",
          dir: "ltr",
          lang: "en",
        }}
        color={null}
        ariaLabel="summary"
      />
    )
    const text = document.querySelector("[data-overview-card] p") as HTMLElement
    expect(text.textContent).toBe("A short summary")
    expect(text.getAttribute("dir")).toBe("ltr")
    expect(text.getAttribute("lang")).toBe("en")
  })

  it("keeps plain content visible in low-detail mode", () => {
    renderWithProviders(
      <OverviewCard
        content={{
          kind: "plain",
          text: "Persian translation text",
          dir: "rtl",
          lang: "fa",
        }}
        color={null}
        ariaLabel="translation"
        lowDetail
        rangeLabel="1–2"
      />
    )
    const card = document.querySelector(
      "[data-overview-card]"
    ) as HTMLElement
    expect(card.textContent).toContain("Persian translation text")
    expect(card.textContent).not.toContain("1–2")
  })
})
