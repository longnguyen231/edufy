import type { PageResponse } from "./session"

export interface AdminFeedback {
  id: string
  createdDate: string | null
  studentAccId: string | null
  studentUsername: string | null
  avatarUrl: string | null
  star: number
  content: string | null
}

export interface FeedbackSummary {
  total: number
  goodCount: number
  badCount: number
  average: number
}

export interface TutorFeedbackMetric {
  tutorId: string
  tutorName?: string
  total: number
  average: number
  goodCount: number
  badCount: number
}

export interface AdminFeedbackPage {
  page: PageResponse<AdminFeedback>
  summary: FeedbackSummary
  topPositiveTutors: TutorFeedbackMetric[]
  topNegativeTutors: TutorFeedbackMetric[]
}

export interface AdminFeedbackSearchParams {
  tutorId?: string
  studentId?: string
  keyword?: string
  minStar?: number
  maxStar?: number
  createdFrom?: string
  createdTo?: string
  page?: number
  size?: number
  sort?: string
}
