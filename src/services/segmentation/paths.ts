export const SEGMENTATION_PATHS = {
  featuredWorkspace: "/api/v1/segmentation/public/workspaces/featured/",
  workspaceVersions: (slug: string) =>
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
  ownerWorkspaceVersions: (slug: string) =>
    `/api/v1/segmentation/workspaces/${slug}/segmentation-versions/`,
  activateVersion: (publicId: string) =>
    `/api/v1/segmentation/segmentation-versions/${publicId}/activate/`,
  updateVersion: (publicId: string) =>
    `/api/v1/segmentation/segmentation-versions/${publicId}/`,
} as const
