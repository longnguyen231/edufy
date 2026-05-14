import type { PageResponse } from "./session"

export interface AdminGrade {
  id: string
  name: string
  subjectCount: number
  tutorCount: number
  sessionCount: number
}

export interface AdminGradePage extends PageResponse<AdminGrade> {}

export interface AdminGradeSearchParams {
  keyword?: string
  page?: number
  size?: number
  sort?: string
}

export interface AdminGradePayload {
  name: string
}
