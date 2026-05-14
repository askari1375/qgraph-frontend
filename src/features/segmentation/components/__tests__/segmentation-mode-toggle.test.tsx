import { fireEvent } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { SegmentationModeToggle } from "../segmentation-mode-toggle"

import { renderWithProviders, screen } from "../../../../../tests/test-utils"

const replaceMock = vi.fn()
const pathname = "/segmentation/2"
let currentSearch = ""

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceMock }),
  usePathname: () => pathname,
  useSearchParams: () => new URLSearchParams(currentSearch),
}))

describe("SegmentationModeToggle", () => {
  it("renders both options and marks the current view as pressed", () => {
    replaceMock.mockClear()
    currentSearch = ""
    renderWithProviders(<SegmentationModeToggle current="reader" />)
    const reader = screen.getByRole("button", { name: /reader/i })
    const overview = screen.getByRole("button", { name: /overview/i })
    expect(reader.getAttribute("aria-pressed")).toBe("true")
    expect(overview.getAttribute("aria-pressed")).toBe("false")
  })

  it("navigates to ?view=overview when overview is clicked from reader", () => {
    replaceMock.mockClear()
    currentSearch = ""
    renderWithProviders(<SegmentationModeToggle current="reader" />)
    fireEvent.click(screen.getByRole("button", { name: /overview/i }))
    expect(replaceMock).toHaveBeenCalledTimes(1)
    expect(replaceMock).toHaveBeenCalledWith(
      "/segmentation/2?view=overview",
      expect.objectContaining({ scroll: false })
    )
  })

  it("removes ?view when reader is clicked from overview", () => {
    replaceMock.mockClear()
    currentSearch = "view=overview"
    renderWithProviders(<SegmentationModeToggle current="overview" />)
    fireEvent.click(screen.getByRole("button", { name: /reader/i }))
    expect(replaceMock).toHaveBeenCalledTimes(1)
    expect(replaceMock).toHaveBeenCalledWith(
      "/segmentation/2",
      expect.objectContaining({ scroll: false })
    )
  })

  it("preserves other query parameters when switching modes", () => {
    replaceMock.mockClear()
    currentSearch = "v=ver-1"
    renderWithProviders(<SegmentationModeToggle current="reader" />)
    fireEvent.click(screen.getByRole("button", { name: /overview/i }))
    const target = replaceMock.mock.calls[0][0] as string
    expect(target).toContain("v=ver-1")
    expect(target).toContain("view=overview")
  })

  it("does not navigate when the current view is clicked", () => {
    replaceMock.mockClear()
    currentSearch = ""
    renderWithProviders(<SegmentationModeToggle current="reader" />)
    fireEvent.click(screen.getByRole("button", { name: /reader/i }))
    expect(replaceMock).not.toHaveBeenCalled()
  })
})
