import type { PageResponse } from "./session"

export interface AdminSubject {
  id: string
  name: string
  title?: string | null
  gradeId?: string | null
  tutorCount?: number | null
  sessionCount?: number | null
}

export interface AdminSubjectPage extends PageResponse<AdminSubject> {}

export interface AdminSubjectSearchParams {
  keyword?: string
  gradeId?: string
  page?: number
  size?: number
  sort?: string
}

export interface AdminSubjectPayload {
  name: string
  title?: string | null
  gradeId?: string | null
}
