export const QURAN_PATHS = {
  surahs: "/api/v1/quran/surahs/",
  surahDetail: (number: number) => `/api/v1/quran/surahs/${number}/`,
  surahAyahs: (number: number) => `/api/v1/quran/surahs/${number}/ayahs/`,
  translationSources: "/api/v1/quran/translations/sources/",
  translationSourceDetail: (id: number) =>
    `/api/v1/quran/translations/sources/${id}/`,
} as const

export type QuranStaticPath = typeof QURAN_PATHS.surahs
