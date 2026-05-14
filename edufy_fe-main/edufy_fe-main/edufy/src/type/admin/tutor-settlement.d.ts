import type { TutorSessionStatus } from "@/src/type/tutor"

export interface TutorSettlementSession {
  id: string
  name: string
  subjectName: string | null
  date: string | null
  startHour: string | null
  endHour: string | null
  tuitionFee: number
  status: TutorSessionStatus
}

export interface TutorSettlementSummary {
  tutorId: string
  tutorName: string | null
  sessions: TutorSettlementSession[]
}

