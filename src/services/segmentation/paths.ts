export const SEGMENTATION_PATHS = {
  featuredWorkspace: "/api/v1/segmentation/public/workspaces/featured/",
  publicWorkspaces: "/api/v1/segmentation/public/workspaces/",
  publicWorkspaceBySlug: (slug: string) =>
    `/api/v1/segmentation/public/workspaces/${slug}/`,
  publicWorkspaceTags: (slug: string) =>
    `/api/v1/segmentation/public/workspaces/${slug}/tags/`,
  publicWorkspaceVersions: (slug: string) =>
    `/api/v1/segmentation/public/workspaces/${slug}/segmentation-versions/`,
  versionSegments: (publicId: string) =>
    `/api/v1/segmentation/public/segmentation-versions/${publicId}/segments/`,
  versionTags: (publicId: string) =>
    `/api/v1/segmentation/public/segmentation-versions/${publicId}/tags/`,
  currentVersion: (surahNumber: number) =>
    `/api/v1/segmentation/me/surahs/${surahNumber}/current-version/`,
  savePersonalSnapshot:
    "/api/v1/segmentation/me/segmentation-versions/save-snapshot/",
  ownerVersion: (publicId: string) =>
    `/api/v1/segmentation/segmentation-versions/${publicId}/`,
  ownerVersionSegments: (publicId: string) =>
    `/api/v1/segmentation/segmentation-versions/${publicId}/segments/`,
  myWorkspace: "/api/v1/segmentation/me/workspace/",
  myWorkspaces: "/api/v1/segmentation/workspaces/",
  workspaceBySlug: (slug: string) =>
    `/api/v1/segmentation/workspaces/${slug}/`,
  workspaceVersions: (slug: string) =>
    `/api/v1/segmentation/workspaces/${slug}/segmentation-versions/`,
  workspaceSaveSnapshot: (slug: string) =>
    `/api/v1/segmentation/workspaces/${slug}/segmentation-versions/save-snapshot/`,
  workspaceTags: (slug: string) =>
    `/api/v1/segmentation/workspaces/${slug}/tags/`,
  workspaceTagsImport: (slug: string) =>
    `/api/v1/segmentation/workspaces/${slug}/tags/import/`,
  tag: (publicId: string) => `/api/v1/segmentation/tags/${publicId}/`,
  activateVersion: (publicId: string) =>
    `/api/v1/segmentation/segmentation-versions/${publicId}/activate/`,
  updateVersion: (publicId: string) =>
    `/api/v1/segmentation/segmentation-versions/${publicId}/`,
} as const
