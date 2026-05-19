import { describe, expect, it } from "vitest"

import { SourceBadge } from "../source-badge"

import { renderWithProviders, screen } from "../../../../../tests/test-utils"

describe("SourceBadge", () => {
  it("renders the featured starting point label", () => {
    renderWithProviders(<SourceBadge />)
    expect(screen.getByText("Featured starting point")).toBeInTheDocument()
  })

  it("exposes a data-source attribute for downstream styling/tests", () => {
    const { container } = renderWithProviders(<SourceBadge />)
    expect(container.querySelector("[data-source='featured']")).not.toBeNull()
  })
})
