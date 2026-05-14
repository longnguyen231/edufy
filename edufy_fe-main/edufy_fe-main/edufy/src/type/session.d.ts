export type SessionStatus =
  | "PENDING"
  | "CONFIRMED"
  | "CANCELLED_BY_STUDENT"
  | "CANCELLED_BY_TUTOR"
  | "COMPLETED"
  | "CANCELLED"
  | "HOLDING"

export interface SessionSummary {
  id: string
  name: string
  date: string
  startHour: string
  endHour: string
  price: number
  subjectName: string
  status: SessionStatus | null
}

export interface SessionListResult {
  data: SessionSummary[]
  metadata: {
    page: number
    size: number
    total: number
  }
}

export interface SessionDetailTutor {
  id: string
  username: string
  email: string
  firstName: string | null
  lastName: string | null
  dateOfBirth: string | null
  phoneNumber: string | null
  address: string | null
  gender: number | null
  description: string | null
  avatar: string | null
  cvUrl: string | null
  subjects: unknown
}

export interface StudentSessionDetail {
  name: string
  date: string
  startHour: string
  endHour: string
  status: SessionStatus | null
  bankName: string | null
  price: number
  transactionCode: string | null
  subjectName: string
  tutor: SessionDetailTutor
}

export interface TutorSessionStudent {
  email: string | null
  username: string
  firstName: string | null
  lastName: string | null
  avatar: string | null
  phone: string | null
  dateOfBirth: string | null
}

export interface TutorSessionDetail {
  name: string
  date: string
  startHour: string
  endHour: string
  status: SessionStatus | null
  bankName: string | null
  price: number
  transactionCode: string | null
  subjectName: string
  student: TutorSessionStudent
}
