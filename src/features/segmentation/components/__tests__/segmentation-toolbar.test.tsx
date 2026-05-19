import { describe, expect, it, vi } from "vitest"

import type { SegmentationVersion } from "@/services/segmentation"

import { SegmentationToolbar } from "../segmentation-toolbar"

import { renderWithProviders, screen } from "../../../../../tests/test-utils"

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/segmentation/21",
  useSearchParams: () => new URLSearchParams(""),
}))

function makeVersion(public_id: string): SegmentationVersion {
  return {
    id: 1,
    public_id,
    workspace: 1,
    surah: 21,
    surah_number: 21,
    title: "Version",
    status: "active",
    origin: "ai",
    base_version: null,
    created_at: "2026-05-19T00:00:00Z",
    updated_at: "2026-05-19T00:00:00Z",
  }
}

describe("SegmentationToolbar", () => {
  it("renders neither badge nor customize CTA by default (anonymous flow)", () => {
    renderWithProviders(
      <SegmentationToolbar
        versions={[makeVersion("v1")]}
        currentVersionPublicId="v1"
        view="reader"
        align="narrow"
      />
    )
    expect(screen.queryByText("Your current version")).not.toBeInTheDocument()
    expect(screen.queryByText("Featured starting point")).not.toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: /customize this version/i })
    ).not.toBeInTheDocument()
  })

  it("renders the personal source badge when source='personal'", () => {
    renderWithProviders(
      <SegmentationToolbar
        versions={[makeVersion("v1")]}
        currentVersionPublicId="v1"
        view="reader"
        align="narrow"
        source="personal"
      />
    )
    expect(screen.getByText("Your current version")).toBeInTheDocument()
  })

  it("renders the featured badge and a disabled customize CTA when configured", () => {
    renderWithProviders(
      <SegmentationToolbar
        versions={[makeVersion("v1")]}
        currentVersionPublicId="v1"
        view="reader"
        align="narrow"
        source="featured"
        showCustomizeCta
      />
    )
    expect(screen.getByText("Featured starting point")).toBeInTheDocument()
    const cta = screen.getByRole("button", { name: /customize this version/i })
    expect(cta).toBeDisabled()
    expect(cta).toHaveAttribute("aria-disabled", "true")
    expect(cta).toHaveAttribute("title", "Coming soon")
  })
})
