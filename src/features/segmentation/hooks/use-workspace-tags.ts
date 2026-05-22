"use client"

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"

import {
  createWorkspaceTag,
  listWorkspaceTags,
} from "@/services/segmentation"
import type { CreateWorkspaceTagPayload, Tag } from "@/services/segmentation"

const WORKSPACE_TAGS_QUERY_KEY = ["segmentation", "workspace-tags"] as const

export function workspaceTagsKey(slug: string) {
  return [...WORKSPACE_TAGS_QUERY_KEY, slug] as const
}

/**
 * Shared query for a workspace's tags. Used by the tags-management page and by
 * the editor's tag palette so an inline-created tag shows up in both.
 */
export function useWorkspaceTags(slug: string, initialTags?: Tag[]) {
  return useQuery<Tag[]>({
    queryKey: workspaceTagsKey(slug),
    initialData: initialTags,
    queryFn: async () => {
      const page = await listWorkspaceTags(slug, { page_size: 200 })
      return page.results
    },
    staleTime: 30_000,
  })
}

export function useCreateWorkspaceTag(slug: string) {
  const queryClient = useQueryClient()
  return useMutation<Tag, unknown, CreateWorkspaceTagPayload>({
    mutationFn: (payload) => createWorkspaceTag(slug, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: workspaceTagsKey(slug) })
    },
  })
}
