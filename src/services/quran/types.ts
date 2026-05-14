export type RevelationPlace = "meccan" | "medinan"

export type Surah = {
  number: number
  arabic_name: string
  transliteration: string
  english_name?: string
  ayah_count?: number | null
  revelation_place?: RevelationPlace | null
}

export type Ayah = {
  number_global: number
  surah_number: number
  number_in_surah: number
  text_ar: string
  translation?: string | null
}

export type TranslationSource = {
  id: number
  name: string
  language_code: string
  translator?: string
  provider?: "tanzil" | "other"
  external_id: string
  last_update?: string
  source?: string
  license?: string
  notes?: string
}

export type Paginated<T> = {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

export type ListSurahsParams = {
  page?: number
  page_size?: number
  revelation_place?: RevelationPlace
  search?: string
  ordering?: string
}

export type ListSurahAyahsParams = {
  page?: number
  page_size?: number
  search?: string
  ordering?: string
  translation_source_id?: number
}

export type ListTranslationSourcesParams = {
  page?: number
  page_size?: number
  language_code?: string
  provider?: "tanzil" | "other"
  search?: string
  ordering?: string
}
