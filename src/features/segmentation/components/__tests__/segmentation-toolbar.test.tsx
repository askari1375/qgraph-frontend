import { fireEvent } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { SegmentationToolbar } from "../segmentation-toolbar"

import { renderWithProviders, screen } from "../../../../../tests/test-utils"

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/segmentation/21",
  useSearchParams: () => new URLSearchParams(""),
}))

describe("SegmentationToolbar", () => {
  it("renders no edit CTA by default (anonymous flow)", () => {
    renderWithProviders(<SegmentationToolbar view="reader" align="narrow" />)
    expect(
      screen.queryByRole("button", { name: /^edit$/i })
    ).not.toBeInTheDocument()
  })

  it("renders no CTA when showCustomizeCta is true but no handler is provided", () => {
    renderWithProviders(
      <SegmentationToolbar view="reader" align="narrow" showCustomizeCta />
    )
    expect(
      screen.queryByRole("button", { name: /^edit$/i })
    ).not.toBeInTheDocument()
  })

  it("renders an enabled CTA that calls onEnterEdit when both showCustomizeCta and onEnterEdit are set", () => {
    const onEnterEdit = vi.fn()
    renderWithProviders(
      <SegmentationToolbar
        view="reader"
        align="narrow"
        showCustomizeCta
        onEnterEdit={onEnterEdit}
      />
    )
    const cta = screen.getByRole("button", { name: /^edit$/i })
    expect(cta).not.toBeDisabled()
    fireEvent.click(cta)
    expect(onEnterEdit).toHaveBeenCalledTimes(1)
  })
})
