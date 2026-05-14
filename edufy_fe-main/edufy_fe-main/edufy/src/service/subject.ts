import authenticatedApi from "./api"
import type { BaseResponse } from "@/src/type/response"
import type { Subject } from "@/src/type/subject"

const getSubjects = async (): Promise<Subject[]> => {
  const response = await authenticatedApi.get<BaseResponse<Subject[]>>("/v1/subjects")
  return response.data.data ?? []
}

const subjectService = {
  getSubjects,
}

export default subjectService
