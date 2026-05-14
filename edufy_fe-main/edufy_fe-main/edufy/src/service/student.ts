import { authenticatedApi } from "./api"
import type { StudentProfile, UpdateStudentProfilePayload } from "../type/student"
import type { BaseResponse } from "../type/response"

const getStudentProfile = async (accountId: string) : Promise<StudentProfile> => {
  const response = await authenticatedApi.get<BaseResponse<StudentProfile>>(
    `/v1/students/${accountId}`,
  )
  return response.data.data!
}

const updateStudentProfile = async (
  profileId: string,
  payload: UpdateStudentProfilePayload,
) : Promise<StudentProfile> => {
  const response = await authenticatedApi.put<BaseResponse<StudentProfile>>(
    `/v1/students/${profileId}`,
    payload,
  )
  return response.data.data!
}

const getStudentAvatar = async (): Promise<string | null> => {
  const response = await authenticatedApi.get<BaseResponse<string | null>>("/v1/students/avatar")
  const avatarUrl = response.data.data
  if (typeof avatarUrl !== "string") {
    return null
  }
  const trimmed = avatarUrl.trim()
  return trimmed.length > 0 ? trimmed : null
}

const studentService = {
  getStudentProfile,
  updateStudentProfile,
  getStudentAvatar,
}

export default studentService
