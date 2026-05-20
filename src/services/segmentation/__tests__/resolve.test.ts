import { http, HttpResponse } from "msw"
import { describe, expect, it } from "vitest"

import { API_URL } from "@/lib/env"

import { resolveWorkspace } from "../resolve"
import type { Workspace } from "../types"

import { server } from "../../../../tests/msw/server"

const OWNED_WORKSPACE: Workspace = {
  id: 7,
  slug: "my-study",
  title: "My Study",
  description: "",
  visibility: "private",
  is_default: true,
  is_featured: false,
  created_at: "2026-05-01T00:00:00Z",
  updated_at: "2026-05-01T00:00:00Z",
}

const PUBLIC_WORKSPACE: Workspace = {
  ...OWNED_WORKSPACE,
  id: 1,
  slug: "the-quran-club",
  title: "The Quran Club",
  visibility: "public",
  is_default: false,
  is_featured: true,
}

type JsonBody = Record<string, unknown> | Workspace

function authedHandler(status: number, body: JsonBody = { detail: "x" }) {
  return http.get(
    `${API_URL}/api/v1/segmentation/workspaces/:slug/`,
    () => HttpResponse.json(body, { status })
  )
}

function publicHandler(status: number, body: JsonBody = { detail: "x" }) {
  return http.get(
    `${API_URL}/api/v1/segmentation/public/workspaces/:slug/`,
    () => HttpResponse.json(body, { status })
  )
}

describe("resolveWorkspace", () => {
  it("returns access=owner when the authed retrieve succeeds", async () => {
    server.use(authedHandler(200, OWNED_WORKSPACE))
    const resolved = await resolveWorkspace("my-study")
    expect(resolved.access).toBe("owner")
    expect(resolved.workspace.slug).toBe("my-study")
  })

  it("falls back to public when the authed retrieve returns 401", async () => {
    server.use(
      authedHandler(401, { detail: "Authentication credentials were not provided." }),
      publicHandler(200, PUBLIC_WORKSPACE)
    )
    const resolved = await resolveWorkspace("the-quran-club")
    expect(resolved.access).toBe("public")
    expect(resolved.workspace.visibility).toBe("public")
  })

  it("falls back to public when the authed retrieve returns 403", async () => {
    server.use(
      authedHandler(403, { detail: "You do not own this workspace." }),
      publicHandler(200, PUBLIC_WORKSPACE)
    )
    const resolved = await resolveWorkspace("the-quran-club")
    expect(resolved.access).toBe("public")
  })

  it("falls back to public when the authed retrieve returns 404", async () => {
    server.use(
      authedHandler(404, { detail: "Not found." }),
      publicHandler(200, PUBLIC_WORKSPACE)
    )
    const resolved = await resolveWorkspace("the-quran-club")
    expect(resolved.access).toBe("public")
  })

  it("rethrows when the authed retrieve fails with a non-fallback status", async () => {
    server.use(authedHandler(500, { detail: "Server error" }))
    await expect(resolveWorkspace("my-study")).rejects.toMatchObject({
      status: 500,
    })
  })

  it("rejects with the public error when both authed and public fail", async () => {
    server.use(
      authedHandler(404, { detail: "Not found." }),
      publicHandler(404, { detail: "Not found." })
    )
    await expect(resolveWorkspace("ghost")).rejects.toMatchObject({
      status: 404,
    })
  })
})
