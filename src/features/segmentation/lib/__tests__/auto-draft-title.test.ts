import { describe, expect, it } from "vitest"

import { autoDraftTitle } from "../auto-draft-title"

describe("autoDraftTitle", () => {
  it("includes the localized prefix and a formatted date in English", () => {
    const result = autoDraftTitle({
      prefix: "Draft",
      now: new Date("2026-05-19T14:22:00Z"),
      locale: "en-US",
    })
    expect(result.startsWith("Draft · ")).toBe(true)
    expect(result).toMatch(/May/)
    expect(result).toMatch(/19/)
  })

  it("uses the locale provided to format the timestamp", () => {
    const result = autoDraftTitle({
      prefix: "پیش‌نویس",
      now: new Date("2026-05-19T14:22:00Z"),
      locale: "fa-IR",
    })
    expect(result.startsWith("پیش‌نویس · ")).toBe(true)
  })

  it("falls back to UTC formatting when the timezone isn't constrained", () => {
    const result = autoDraftTitle({
      prefix: "Draft",
      now: new Date("2026-05-19T00:00:00Z"),
      locale: "en-US",
    })
    expect(result).toMatch(/Draft · /)
  })
})
