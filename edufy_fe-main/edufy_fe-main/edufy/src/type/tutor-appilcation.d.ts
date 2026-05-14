export interface TutorApplicationPayload {
  firstName: string
  lastName: string
  dateOfBirth: string
  gender: string
  email: string
  phone: string
  address: string
  strength?: string
  weakness?: string
  experience?: string
  subjectIds: string[]
  certificates?: string[]
}

export interface TutorApplicationResponse {
  id: string
  message: string
}

export interface TutorApplicationListItem {
  id: string
  firstName: string
  lastName: string
  email: string
  phone: string
  address: string
  gender: string
  experience?: string
  strength?: string
  weakness?: string
  gradeIds?: string[]
  subjectIds?: string[]
  certificates?: string[] | null
  status: "PENDING" | "APPROVED" | "REJECTED"
  submittedAt: string
}
