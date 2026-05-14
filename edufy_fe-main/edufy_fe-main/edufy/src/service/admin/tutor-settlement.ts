import { authenticatedApi } from "../api"
import { normalizeTutorDetail } from "@/src/lib/tutor-normalizer"
import type { BaseResponse } from "@/src/type/response"
import type { TutorSettlementSession, TutorSettlementSummary } from "@/src/type/admin/tutor-settlement"
import type { TutorDirectoryItem, TutorSessionStatus } from "@/src/type/tutor"

const buildTutorName = (payload: Partial<TutorDirectoryItem>): string | null => {
  if (payload.fullName) {
    return payload.fullName
  }
  const parts = [payload.lastName, payload.firstName].filter(Boolean)
  return parts.length > 0 ? parts.join(" ") : null
}

const getTutorCompletedSessions = async (tutorId: string): Promise<TutorSettlementSummary> => {
  const response = await authenticatedApi.get<BaseResponse<Partial<TutorDirectoryItem> | null>>(
    `/v1/tutors/${tutorId}/sessions`,
  )

  const detail = normalizeTutorDetail(response.data)

  const sessions: TutorSettlementSession[] = (detail.sessions ?? [])
    .filter((session) => session.status === "COMPLETED")
    .map((session) => {
      const status = (session.status ?? "COMPLETED") as TutorSessionStatus
      return {
        id: session.id,
        name: session.name,
        subjectName: session.subjectName ?? null,
        date: session.date,
        startHour: session.startHour,
        endHour: session.endHour,
        tuitionFee: session.price ?? 0,
        status,
      }
    })

  return {
    tutorId: detail.id || tutorId,
    tutorName: buildTutorName(detail),
    sessions,
  }
}

export const tutorSettlementService = {
  getTutorCompletedSessions,
}

export default tutorSettlementService
