import { http, HttpResponse } from "msw"
import { describe, expect, it } from "vitest"

import { API_URL } from "@/lib/env"

import { SEGMENTATION_PATHS } from "../paths"
import type { SegmentationVersion, Workspace } from "../types"
import {
  createWorkspaceSnapshot,
  getFeaturedWorkspace,
  getPublicWorkspaceBySlug,
  getWorkspaceBySlug,
  listMyWorkspaces,
  listPublicWorkspaceVersions,
  listPublicWorkspaces,
  listSegmentationVersions,
  listWorkspaceVersions,
} from "../workspaces"

import { server } from "../../../../tests/msw/server"

const PERSONAL_WORKSPACE: Workspace = {
  id: 42,
  slug: "my-study",
  title: "My Study",
  description: "",
  visibility: "private",
  is_default: true,
  is_featured: false,
  created_at: "2026-05-01T00:00:00Z",
  updated_at: "2026-05-01T00:00:00Z",
}

const NEW_DRAFT_VERSION: SegmentationVersion = {
  id: 999,
  public_id: "99999999-9999-9999-9999-999999999999",
  workspace: 42,
  surah: 2,
  surah_number: 2,
  title: "My Draft",
  status: "draft",
  origin: "user",
  base_version: null,
  created_at: "2026-05-01T00:00:00Z",
  updated_at: "2026-05-01T00:00:00Z",
}

describe("getFeaturedWorkspace", () => {
  it("returns the featured public workspace from the backend", async () => {
    const ws = await getFeaturedWorkspace()
    expect(ws.slug).toBe("public")
    expect(ws.is_default).toBe(true)
    expect(ws.is_featured).toBe(true)
    expect(ws.visibility).toBe("public")
  })
})

describe("listSegmentationVersions (deprecated public listing)", () => {
  it("forwards surah_number, status, and ordering query params", async () => {
    let seenParams: URLSearchParams | null = null
    server.use(
      http.get(
        `${API_URL}/api/v1/segmentation/public/workspaces/:slug/segmentation-versions/`,
        ({ request }) => {
          seenParams = new URL(request.url).searchParams
          return HttpResponse.json({
            count: 0,
            next: null,
            previous: null,
            results: [],
          })
        }
      )
    )

    await listSegmentationVersions("public", {
      surah_number: 5,
      status: "active",
      ordering: "recent",
    })

    expect(seenParams!.get("surah_number")).toBe("5")
    expect(seenParams!.get("surah")).toBeNull()
    expect(seenParams!.get("status")).toBe("active")
    expect(seenParams!.get("ordering")).toBe("recent")
  })

  it("hits the public slug-scoped path", async () => {
    let seenUrl = ""
    server.use(
      http.get(
        `${API_URL}/api/v1/segmentation/public/workspaces/:slug/segmentation-versions/`,
        ({ request }) => {
          seenUrl = new URL(request.url).pathname
          return HttpResponse.json({
            count: 0,
            next: null,
            previous: null,
            results: [],
          })
        }
      )
    )

    await listSegmentationVersions("custom-slug")

    expect(seenUrl).toBe(
      SEGMENTATION_PATHS.publicWorkspaceVersions("custom-slug")
    )
  })
})

describe("listPublicWorkspaces", () => {
  it("hits the public workspaces list path and forwards pagination", async () => {
    let seenUrl = ""
    let seenParams: URLSearchParams | null = null
    server.use(
      http.get(
        `${API_URL}/api/v1/segmentation/public/workspaces/`,
        ({ request }) => {
          const u = new URL(request.url)
          seenUrl = u.pathname
          seenParams = u.searchParams
          return HttpResponse.json({
            count: 0,
            next: null,
            previous: null,
            results: [],
          })
        }
      )
    )

    await listPublicWorkspaces({ page: 2, page_size: 50 })

    expect(seenUrl).toBe(SEGMENTATION_PATHS.publicWorkspaces)
    expect(seenParams!.get("page")).toBe("2")
    expect(seenParams!.get("page_size")).toBe("50")
  })
})

describe("getPublicWorkspaceBySlug", () => {
  it("hits the public workspace retrieve path", async () => {
    let seenUrl = ""
    server.use(
      http.get(
        `${API_URL}/api/v1/segmentation/public/workspaces/:slug/`,
        ({ request }) => {
          seenUrl = new URL(request.url).pathname
          return HttpResponse.json({
            ...PERSONAL_WORKSPACE,
            slug: "featured-quran-club",
            visibility: "public",
          })
        }
      )
    )

    const ws = await getPublicWorkspaceBySlug("featured-quran-club")

    expect(seenUrl).toBe(
      SEGMENTATION_PATHS.publicWorkspaceBySlug("featured-quran-club")
    )
    expect(ws.slug).toBe("featured-quran-club")
  })
})

describe("listPublicWorkspaceVersions", () => {
  it("hits the public workspace versions path and forwards filters", async () => {
    let seenUrl = ""
    let seenParams: URLSearchParams | null = null
    server.use(
      http.get(
        `${API_URL}/api/v1/segmentation/public/workspaces/:slug/segmentation-versions/`,
        ({ request }) => {
          const u = new URL(request.url)
          seenUrl = u.pathname
          seenParams = u.searchParams
          return HttpResponse.json({
            count: 0,
            next: null,
            previous: null,
            results: [],
          })
        }
      )
    )

    await listPublicWorkspaceVersions("public", {
      surah_number: 2,
      status: "active",
    })

    expect(seenUrl).toBe(SEGMENTATION_PATHS.publicWorkspaceVersions("public"))
    expect(seenParams!.get("surah_number")).toBe("2")
    expect(seenParams!.get("status")).toBe("active")
  })
})

describe("listMyWorkspaces", () => {
  it("hits the authed workspaces list path", async () => {
    let seenUrl = ""
    let seenParams: URLSearchParams | null = null
    server.use(
      http.get(
        `${API_URL}/api/v1/segmentation/workspaces/`,
        ({ request }) => {
          const u = new URL(request.url)
          seenUrl = u.pathname
          seenParams = u.searchParams
          return HttpResponse.json({
            count: 1,
            next: null,
            previous: null,
            results: [PERSONAL_WORKSPACE],
          })
        }
      )
    )

    const res = await listMyWorkspaces({ page_size: 25 })

    expect(seenUrl).toBe(SEGMENTATION_PATHS.myWorkspaces)
    expect(seenParams!.get("page_size")).toBe("25")
    expect(res.results[0].slug).toBe("my-study")
  })
})

describe("getWorkspaceBySlug", () => {
  it("hits the authed workspace retrieve path", async () => {
    let seenUrl = ""
    server.use(
      http.get(
        `${API_URL}/api/v1/segmentation/workspaces/:slug/`,
        ({ request }) => {
          seenUrl = new URL(request.url).pathname
          return HttpResponse.json(PERSONAL_WORKSPACE)
        }
      )
    )

    const ws = await getWorkspaceBySlug("my-study")

    expect(seenUrl).toBe(SEGMENTATION_PATHS.workspaceBySlug("my-study"))
    expect(ws.is_default).toBe(true)
  })
})

describe("listWorkspaceVersions", () => {
  it("hits the authed workspace versions path and forwards filters", async () => {
    let seenUrl = ""
    let seenParams: URLSearchParams | null = null
    server.use(
      http.get(
        `${API_URL}/api/v1/segmentation/workspaces/:slug/segmentation-versions/`,
        ({ request }) => {
          const u = new URL(request.url)
          seenUrl = u.pathname
          seenParams = u.searchParams
          return HttpResponse.json({
            count: 0,
            next: null,
            previous: null,
            results: [],
          })
        }
      )
    )

    await listWorkspaceVersions("my-study", {
      surah_number: 2,
      status: "draft",
    })

    expect(seenUrl).toBe(SEGMENTATION_PATHS.workspaceVersions("my-study"))
    expect(seenParams!.get("surah_number")).toBe("2")
    expect(seenParams!.get("status")).toBe("draft")
  })
})

describe("createWorkspaceSnapshot", () => {
  it("POSTs to the workspace-scoped save-snapshot path", async () => {
    let seenUrl = ""
    let seenBody: unknown = null
    server.use(
      http.post(
        `${API_URL}/api/v1/segmentation/workspaces/:slug/segmentation-versions/save-snapshot/`,
        async ({ request }) => {
          seenUrl = new URL(request.url).pathname
          seenBody = await request.json()
          return HttpResponse.json(NEW_DRAFT_VERSION, { status: 201 })
        }
      )
    )

    const created = await createWorkspaceSnapshot("my-study", {
      surah_number: 2,
      title: "My Draft",
      segments: [
        { start_ayah_number: 1, end_ayah_number: 286 },
      ],
    })

    expect(seenUrl).toBe(SEGMENTATION_PATHS.workspaceSaveSnapshot("my-study"))
    expect(seenBody).toMatchObject({
      surah_number: 2,
      title: "My Draft",
      segments: [{ start_ayah_number: 1, end_ayah_number: 286 }],
    })
    expect(created.public_id).toBe(NEW_DRAFT_VERSION.public_id)
  })

  it("supports source-based payload with base_version_public_id", async () => {
    let seenBody: unknown = null
    server.use(
      http.post(
        `${API_URL}/api/v1/segmentation/workspaces/:slug/segmentation-versions/save-snapshot/`,
        async ({ request }) => {
          seenBody = await request.json()
          return HttpResponse.json(NEW_DRAFT_VERSION, { status: 201 })
        }
      )
    )

    await createWorkspaceSnapshot("my-study", {
      base_version_public_id: "src-id",
      segments: [
        { start_ayah_number: 1, end_ayah_number: 3 },
        { start_ayah_number: 4, end_ayah_number: 7 },
      ],
    })

    expect(seenBody).toMatchObject({
      base_version_public_id: "src-id",
      segments: [
        { start_ayah_number: 1, end_ayah_number: 3 },
        { start_ayah_number: 4, end_ayah_number: 7 },
      ],
    })
    expect(
      (seenBody as { surah_number?: number }).surah_number
    ).toBeUndefined()
  })
})
