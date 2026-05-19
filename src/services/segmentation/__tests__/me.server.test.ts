import { http, HttpResponse } from "msw"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { API_URL } from "@/lib/env"

import { SEGMENTATION_PATHS } from "../paths"

import { server } from "../../../../tests/msw/server"

vi.mock("server-only", () => ({}))
vi.mock("next/headers", () => ({
  cookies: vi.fn(),
}))

const {
  getCurrentSegmentationVersion,
  getOwnedSegmentationVersion,
  getAllOwnedSegments,
} = await import("../me.server")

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

describe("getOwnedSegmentationVersion", () => {
  it("returns the parsed version on 200", async () => {
    server.use(
      http.get(
        `${API_URL}${SEGMENTATION_PATHS.ownerVersion("owned-1")}`,
        () =>
          HttpResponse.json({
            id: 5,
            public_id: "owned-1",
            workspace: 2,
            surah: 13,
            surah_number: 13,
            title: "My Ra'd draft",
            status: "draft",
            origin: "user",
            base_version: 99,
            created_at: "2026-05-19T00:00:00Z",
            updated_at: "2026-05-19T00:00:00Z",
          })
      )
    )
    const v = await getOwnedSegmentationVersion("owned-1")
    expect(v?.public_id).toBe("owned-1")
    expect(v?.status).toBe("draft")
  })

  it("returns null on 404 or 403", async () => {
    server.use(
      http.get(
        `${API_URL}${SEGMENTATION_PATHS.ownerVersion("missing")}`,
        () => HttpResponse.json({ detail: "Not found" }, { status: 404 })
      )
    )
    expect(await getOwnedSegmentationVersion("missing")).toBeNull()

    server.use(
      http.get(
        `${API_URL}${SEGMENTATION_PATHS.ownerVersion("forbidden")}`,
        () => HttpResponse.json({ detail: "Forbidden" }, { status: 403 })
      )
    )
    expect(await getOwnedSegmentationVersion("forbidden")).toBeNull()
  })
})

describe("getAllOwnedSegments", () => {
  it("paginates and returns all segments sorted by start_ayah_number", async () => {
    server.use(
      http.get(
        `${API_URL}${SEGMENTATION_PATHS.ownerVersionSegments("draft-1")}`,
        ({ request }) => {
          const page = new URL(request.url).searchParams.get("page")
          if (page === "1") {
            return HttpResponse.json({
              count: 4,
              next: "next-page",
              previous: null,
              results: [
                {
                  id: 2,
                  public_id: "s-2",
                  start_ayah: 6,
                  end_ayah: 10,
                  start_ayah_number: 6,
                  end_ayah_number: 10,
                  title: "",
                  summary: "",
                  origin: "user",
                  tags: [],
                },
                {
                  id: 1,
                  public_id: "s-1",
                  start_ayah: 1,
                  end_ayah: 5,
                  start_ayah_number: 1,
                  end_ayah_number: 5,
                  title: "",
                  summary: "",
                  origin: "user",
                  tags: [],
                },
              ],
            })
          }
          return HttpResponse.json({
            count: 4,
            next: null,
            previous: null,
            results: [
              {
                id: 3,
                public_id: "s-3",
                start_ayah: 11,
                end_ayah: 15,
                start_ayah_number: 11,
                end_ayah_number: 15,
                title: "",
                summary: "",
                origin: "user",
                tags: [],
              },
            ],
          })
        }
      )
    )
    const segments = await getAllOwnedSegments("draft-1")
    expect(segments?.map((s) => s.public_id)).toEqual(["s-1", "s-2", "s-3"])
  })

  it("returns null on 404", async () => {
    server.use(
      http.get(
        `${API_URL}${SEGMENTATION_PATHS.ownerVersionSegments("nope")}`,
        () => HttpResponse.json({ detail: "Not found" }, { status: 404 })
      )
    )
    expect(await getAllOwnedSegments("nope")).toBeNull()
  })
})
