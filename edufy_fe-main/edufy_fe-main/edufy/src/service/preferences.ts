import { authenticatedApi } from "./api"
import type { BaseResponse } from "@/src/type/response"
import type { Preferences, PreferencesPayload } from "@/src/type/student"

const updateStudentPreferences = async (
  accountId: string,
  payload: PreferencesPayload,
) => {
  const response = await authenticatedApi.put<BaseResponse<void>>(
    `/v1/preferences/students/${accountId}`,
    payload,
  )
  return response.data
}

const updateTutorPreferences = async (
  accountId: string,
  payload: PreferencesPayload,
) => {
  const response = await authenticatedApi.put<BaseResponse<void>>(
    `/v1/preferences/tutors/${accountId}`,
    payload,
  )
  return response.data
}

const getStudentPreferences = async (accountId: string) => {
  const response = await authenticatedApi.get<BaseResponse<Preferences>>(
    `/v1/preferences/students/${accountId}`,
  )
  return response.data.data ?? { subjects: [] }
}

const getTutorPreferences = async (accountId: string) => {
  const response = await authenticatedApi.get<BaseResponse<Preferences>>(
    `/v1/preferences/tutors/${accountId}`,
  )
  return response.data.data ?? { subjects: [] }
}

const preferenceService = {
  updateStudentPreferences,
  getStudentPreferences,
  updateTutorPreferences,
  getTutorPreferences,
}

export default preferenceService
