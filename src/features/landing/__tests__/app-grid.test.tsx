import { describe, expect, it } from "vitest"

import { AppGrid } from "@/features/landing/app-grid"

import { renderWithProviders, screen } from "../../../../tests/test-utils"

describe("AppGrid", () => {
  it("renders navigation cards to quran, segmentation, search, and references", async () => {
    const element = await AppGrid()
    renderWithProviders(element)

    // Anchor to the start of the accessible name so the regex matches each
    // card's title and not a stray mention of the same word in another card's
    // body (e.g. "Find verses … across the Qur'an" in the Search card).
    expect(screen.getByRole("link", { name: /^qur'an/i })).toHaveAttribute(
      "href",
      "/quran"
    )
    expect(
      screen.getByRole("link", { name: /^segmentation/i })
    ).toHaveAttribute("href", "/segmentation")
    expect(
      screen.getByRole("link", { name: /^advanced search/i })
    ).toHaveAttribute("href", "/search")
    expect(screen.getByRole("link", { name: /^references/i })).toHaveAttribute(
      "href",
      "/references"
    )
  })
})
