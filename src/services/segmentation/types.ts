export type WorkspaceVisibility = "private" | "public" | "unlisted"
export type SegmentationStatus = "draft" | "active" | "archived"
export type SegmentationOrigin = "ai" | "user"

export type Workspace = {
  id: number
  slug: string
  title: string
  description: string
  visibility: WorkspaceVisibility
  is_default: boolean
  is_featured: boolean
  created_at: string
  updated_at: string
}

export type SegmentationVersion = {
  id: number
  public_id: string
  workspace: number
  surah: number
  surah_number: number
  title: string
  status: SegmentationStatus
  origin: SegmentationOrigin
  base_version: number | null
  created_at: string
  updated_at: string
}

export type Tag = {
  id: number
  public_id: string
  workspace: number
  name: string
  color: string
  description: string
  origin: SegmentationOrigin
  created_at?: string
  updated_at?: string
}

export type SegmentWithTags = {
  id: number
  public_id: string
  start_ayah: number
  end_ayah: number
  start_ayah_number: number
  end_ayah_number: number
  title: string
  summary: string
  origin: SegmentationOrigin
  tags: Tag[]
}

export type CurrentSegmentationVersion = {
  source: "personal" | "featured"
  version: SegmentationVersion
}

export type SavePersonalSnapshotSegment = {
  start_ayah_number: number
  end_ayah_number: number
  title?: string
  summary?: string
  tags?: string[]
}

export type SavePersonalSnapshotPayload = {
  base_version_public_id: string
  title?: string
  segments: SavePersonalSnapshotSegment[]
}

export type Paginated<T> = {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

export type ListSegmentationVersionsParams = {
  surah_number?: number
  status?: SegmentationStatus
  ordering?: string
  search?: string
  page?: number
  page_size?: number
}

export type ListSegmentsParams = {
  ordering?: string
  search?: string
  page?: number
  page_size?: number
}

export type ListVersionTagsParams = {
  ordering?: string
  search?: string
  page?: number
  page_size?: number
}

export type WorkspaceAccess = "owner" | "public"

export type ResolvedWorkspace = {
  workspace: Workspace
  access: WorkspaceAccess
}

export type SnapshotSegment = {
  start_ayah_number: number
  end_ayah_number: number
  title?: string
  summary?: string
  tags?: string[]
}

export type WorkspaceSnapshotPayload =
  | {
      base_version_public_id: string
      title?: string
      segments: SnapshotSegment[]
    }
  | {
      surah_number: number
      title?: string
      segments: SnapshotSegment[]
    }

export type CreateWorkspaceTagPayload = {
  name: string
  color?: string
  description?: string
}

export type UpdateTagPayload = {
  name?: string
  color?: string
  description?: string
}

export type ImportTagsPayload =
  | { source_tag_public_id: string }
  | { source_tag_public_ids: string[] }

export type ImportTagsBulkResult = {
  created: Tag[]
  skipped: Array<{ source_tag_public_id: string; reason: string }>
  errors: Array<{ source_tag_public_id: string; reason: string }>
}

export type ListWorkspacesParams = {
  page?: number
  page_size?: number
}

export type ListWorkspaceTagsParams = {
  q?: string
  page?: number
  page_size?: number
}
