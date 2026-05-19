import { http, HttpResponse } from "msw"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { API_URL } from "@/lib/env"

import { SEGMENTATION_PATHS } from "../paths"

import { server } from "../../../../tests/msw/server"

vi.mock("server-only", () => ({}))
vi.mock("next/headers", () => ({
  cookies: vi.fn(),
}))

const { getCurrentSegmentationVersion } = await import("../me.server")

const { cookies } = await import("next/headers")
const cookiesMock = vi.mocked(cookies)

function setCookies(header: string) {
  cookiesMock.mockResolvedValue({
    getAll: () =>
      header
        ? header
            .split("; ")
            .filter(Boolean)
            .map((part) => {
              const [name, ...rest] = part.split("=")
              return { name, value: rest.join("=") }
            })
        : [],
  } as unknown as Awaited<ReturnType<typeof cookies>>)
}

beforeEach(() => {
  setCookies("sessionid=abc; csrftoken=xyz")
})

afterEach(() => {
  vi.clearAllMocks()
})

describe("getCurrentSegmentationVersion", () => {
  it("returns the parsed payload when the user has a personal active version", async () => {
    server.use(
      http.get(
        `${API_URL}${SEGMENTATION_PATHS.currentVersion(21)}`,
        () =>
          HttpResponse.json({
            source: "personal",
            version: {
              id: 7,
              public_id: "personal-7",
              workspace: 2,
              surah: 21,
              surah_number: 21,
              title: "My Anbiya",
              status: "active",
              origin: "user",
              base_version: null,
              created_at: "2026-05-19T00:00:00Z",
              updated_at: "2026-05-19T00:00:00Z",
            },
          })
      )
    )

    const result = await getCurrentSegmentationVersion(21)

    expect(result?.source).toBe("personal")
    expect(result?.version.public_id).toBe("personal-7")
  })

  it("returns the featured version when no personal active version exists", async () => {
    server.use(
      http.get(
        `${API_URL}${SEGMENTATION_PATHS.currentVersion(22)}`,
        () =>
          HttpResponse.json({
            source: "featured",
            version: {
              id: 99,
              public_id: "featured-99",
              workspace: 1,
              surah: 22,
              surah_number: 22,
              title: "Featured",
              status: "active",
              origin: "ai",
              base_version: null,
              created_at: "2026-05-19T00:00:00Z",
              updated_at: "2026-05-19T00:00:00Z",
            },
          })
      )
    )

    const result = await getCurrentSegmentationVersion(22)

    expect(result?.source).toBe("featured")
    expect(result?.version.public_id).toBe("featured-99")
  })

  it("returns null on 404 (no personal, no featured)", async () => {
    server.use(
      http.get(`${API_URL}${SEGMENTATION_PATHS.currentVersion(99)}`, () =>
        HttpResponse.json({ detail: "Not found" }, { status: 404 })
      )
    )

    expect(await getCurrentSegmentationVersion(99)).toBeNull()
  })

  it("returns null when the request has no cookies (signed-out)", async () => {
    setCookies("")
    expect(await getCurrentSegmentationVersion(101)).toBeNull()
  })

  it("rethrows non-404 server errors", async () => {
    server.use(
      http.get(`${API_URL}${SEGMENTATION_PATHS.currentVersion(102)}`, () =>
        HttpResponse.json({ detail: "boom" }, { status: 500 })
      )
    )

    await expect(getCurrentSegmentationVersion(102)).rejects.toThrow(/500/)
  })
})
