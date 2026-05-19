import { describe, expect, it } from "vitest"

import { SourceBadge } from "../source-badge"

import { renderWithProviders, screen } from "../../../../../tests/test-utils"

describe("SourceBadge", () => {
  it("renders the personal label when source is personal", () => {
    renderWithProviders(<SourceBadge source="personal" />)
    expect(screen.getByText("Your current version")).toBeInTheDocument()
  })

  it("renders the featured label when source is featured", () => {
    renderWithProviders(<SourceBadge source="featured" />)
    expect(screen.getByText("Featured starting point")).toBeInTheDocument()
  })

  it("marks the source via data-source for downstream styling/tests", () => {
    const { container } = renderWithProviders(<SourceBadge source="personal" />)
    expect(container.querySelector("[data-source='personal']")).not.toBeNull()
  })
})
