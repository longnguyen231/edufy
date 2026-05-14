export interface TutorFeedback {
  id: string | number
  studentAccId?: string | number | null
  studentUsername?: string | null
  star: number
  content: string
  createdDate?: string | null
}

export interface FeedbackCreatePayload {
  sessionId: string
  star: number
  studentAccId: string
  content: string
}

export interface FeedbackUpdatePayload {
  id: string
  star: number
  studentAccId: string
  content: string
}

export type FeedbackQueryOptions = {
  page?: number
  size?: number
  tutorId: string
}

export type FeedbackAverageResponse = {
  tutorId: string
  total: number
  average: number
  ratingDistribution: {
    one: number
    two: number
    three: number
    four: number
    five: number
  }
}
