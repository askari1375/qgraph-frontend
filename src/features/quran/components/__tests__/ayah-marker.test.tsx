import { describe, expect, it } from "vitest"

import { AyahMarker } from "../ayah-marker"

import { renderWithProviders } from "../../../../../tests/test-utils"

describe("AyahMarker", () => {
  it("renders the verse number in Arabic-Indic digits inside the marker", () => {
    renderWithProviders(<AyahMarker number={7} />)

    const marker = document.querySelector(
      "[data-ayah-marker]"
    ) as HTMLElement | null

    expect(marker).not.toBeNull()
    expect(marker!.getAttribute("data-ayah-number")).toBe("7")
    expect(marker!.textContent).toBe("٧")
  })

  it("renders multi-digit numbers without overflowing the marker box", () => {
    renderWithProviders(<AyahMarker number={286} />)

    const marker = document.querySelector(
      "[data-ayah-marker]"
    ) as HTMLElement | null

    expect(marker).not.toBeNull()
    expect(marker!.textContent).toBe("٢٨٦")
    // 3-digit numbers shrink so they still fit inside the circle.
    expect(marker!.innerHTML).toContain("text-[0.42em]")
  })

  it("does not expose the ornament SVG to assistive tech", () => {
    renderWithProviders(<AyahMarker number={1} />)

    const marker = document.querySelector(
      "[data-ayah-marker]"
    ) as HTMLElement
    expect(marker.getAttribute("aria-hidden")).toBe("true")
  })

  it("merges caller className with the base layout classes", () => {
    renderWithProviders(
      <AyahMarker number={1} className="ms-2 text-foreground/70" />
    )

    const marker = document.querySelector(
      "[data-ayah-marker]"
    ) as HTMLElement
    expect(marker.className).toContain("ms-2")
    expect(marker.className).toContain("text-foreground/70")
    expect(marker.className).toContain("inline-flex")
  })
})
