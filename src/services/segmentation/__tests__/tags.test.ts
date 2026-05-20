import { http, HttpResponse } from "msw"
import { describe, expect, it } from "vitest"

import { API_URL } from "@/lib/env"

import { SEGMENTATION_PATHS } from "../paths"
import {
  createWorkspaceTag,
  deleteTag,
  importTagsToWorkspace,
  listPublicWorkspaceTags,
  listWorkspaceTags,
  updateTag,
} from "../tags"
import type { ImportTagsBulkResult, Tag } from "../types"

import { server } from "../../../../tests/msw/server"

const TAG: Tag = {
  id: 1,
  public_id: "tag-uuid-1",
  workspace: 42,
  name: "creation",
  color: "#22c55e",
  description: "",
  origin: "user",
}

describe("listWorkspaceTags", () => {
  it("hits the workspace-scoped tags path and forwards the q param", async () => {
    let seenUrl = ""
    let seenParams: URLSearchParams | null = null
    server.use(
      http.get(
        `${API_URL}/api/v1/segmentation/workspaces/:slug/tags/`,
        ({ request }) => {
          const u = new URL(request.url)
          seenUrl = u.pathname
          seenParams = u.searchParams
          return HttpResponse.json({
            count: 1,
            next: null,
            previous: null,
            results: [TAG],
          })
        }
      )
    )

    const res = await listWorkspaceTags("my-study", { q: "creat" })

    expect(seenUrl).toBe(SEGMENTATION_PATHS.workspaceTags("my-study"))
    expect(seenParams!.get("q")).toBe("creat")
    expect(res.results[0].name).toBe("creation")
  })
})

describe("createWorkspaceTag", () => {
  it("POSTs to the workspace-scoped tags path with the payload", async () => {
    let seenUrl = ""
    let seenBody: unknown = null
    server.use(
      http.post(
        `${API_URL}/api/v1/segmentation/workspaces/:slug/tags/`,
        async ({ request }) => {
          seenUrl = new URL(request.url).pathname
          seenBody = await request.json()
          return HttpResponse.json(TAG, { status: 201 })
        }
      )
    )

    const created = await createWorkspaceTag("my-study", {
      name: "creation",
      color: "#22c55e",
    })

    expect(seenUrl).toBe(SEGMENTATION_PATHS.workspaceTags("my-study"))
    expect(seenBody).toMatchObject({ name: "creation", color: "#22c55e" })
    expect(created.public_id).toBe("tag-uuid-1")
  })
})

describe("updateTag", () => {
  it("PATCHes the tag retrieve path with the partial payload", async () => {
    let seenUrl = ""
    let seenBody: unknown = null
    server.use(
      http.patch(
        `${API_URL}/api/v1/segmentation/tags/:publicId/`,
        async ({ request }) => {
          seenUrl = new URL(request.url).pathname
          seenBody = await request.json()
          return HttpResponse.json({ ...TAG, color: "#000000" })
        }
      )
    )

    const updated = await updateTag("tag-uuid-1", { color: "#000000" })

    expect(seenUrl).toBe(SEGMENTATION_PATHS.tag("tag-uuid-1"))
    expect(seenBody).toMatchObject({ color: "#000000" })
    expect(updated.color).toBe("#000000")
  })
})

describe("deleteTag", () => {
  it("DELETEs the tag retrieve path", async () => {
    let seenUrl = ""
    server.use(
      http.delete(
        `${API_URL}/api/v1/segmentation/tags/:publicId/`,
        ({ request }) => {
          seenUrl = new URL(request.url).pathname
          return new HttpResponse(null, { status: 204 })
        }
      )
    )

    await deleteTag("tag-uuid-1")

    expect(seenUrl).toBe(SEGMENTATION_PATHS.tag("tag-uuid-1"))
  })
})

describe("importTagsToWorkspace", () => {
  it("posts a single import payload and returns the created tag", async () => {
    let seenUrl = ""
    let seenBody: unknown = null
    server.use(
      http.post(
        `${API_URL}/api/v1/segmentation/workspaces/:slug/tags/import/`,
        async ({ request }) => {
          seenUrl = new URL(request.url).pathname
          seenBody = await request.json()
          return HttpResponse.json(TAG, { status: 201 })
        }
      )
    )

    const result = await importTagsToWorkspace("my-study", {
      source_tag_public_id: "src-tag-1",
    })

    expect(seenUrl).toBe(SEGMENTATION_PATHS.workspaceTagsImport("my-study"))
    expect(seenBody).toMatchObject({ source_tag_public_id: "src-tag-1" })
    expect((result as Tag).public_id).toBe("tag-uuid-1")
  })

  it("posts a bulk import payload and returns created/skipped/errors", async () => {
    const bulk: ImportTagsBulkResult = {
      created: [TAG],
      skipped: [{ source_tag_public_id: "src-tag-2", reason: "duplicate_name" }],
      errors: [{ source_tag_public_id: "src-tag-3", reason: "not_found" }],
    }
    let seenBody: unknown = null
    server.use(
      http.post(
        `${API_URL}/api/v1/segmentation/workspaces/:slug/tags/import/`,
        async ({ request }) => {
          seenBody = await request.json()
          return HttpResponse.json(bulk)
        }
      )
    )

    const result = await importTagsToWorkspace("my-study", {
      source_tag_public_ids: ["src-tag-1", "src-tag-2", "src-tag-3"],
    })

    expect(seenBody).toMatchObject({
      source_tag_public_ids: ["src-tag-1", "src-tag-2", "src-tag-3"],
    })
    expect((result as ImportTagsBulkResult).created).toHaveLength(1)
    expect((result as ImportTagsBulkResult).skipped[0].reason).toBe(
      "duplicate_name"
    )
    expect((result as ImportTagsBulkResult).errors[0].reason).toBe("not_found")
  })
})

describe("listPublicWorkspaceTags", () => {
  it("hits the public workspace tags path", async () => {
    let seenUrl = ""
    server.use(
      http.get(
        `${API_URL}/api/v1/segmentation/public/workspaces/:slug/tags/`,
        ({ request }) => {
          seenUrl = new URL(request.url).pathname
          return HttpResponse.json({
            count: 1,
            next: null,
            previous: null,
            results: [TAG],
          })
        }
      )
    )

    const res = await listPublicWorkspaceTags("public")

    expect(seenUrl).toBe(SEGMENTATION_PATHS.publicWorkspaceTags("public"))
    expect(res.results).toHaveLength(1)
  })
})
