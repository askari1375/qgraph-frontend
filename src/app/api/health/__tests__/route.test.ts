import { describe, expect, it } from "vitest"

import { GET } from "../route"

describe("GET /api/health", () => {
  it("returns a healthy response", async () => {
    const response = GET()

    await expect(response.json()).resolves.toEqual({ status: "ok" })
    expect(response.status).toBe(200)
  })
})
