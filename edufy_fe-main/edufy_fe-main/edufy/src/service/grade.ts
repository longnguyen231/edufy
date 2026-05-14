import authenticatedApi from "./api"
import type { BaseResponse } from "@/src/type/response"
import type { Grade, GradeDetail } from "@/src/type/grade"

const getGrades = async (): Promise<Grade[]> => {
  const response = await authenticatedApi.get<BaseResponse<Grade[]>>("/v1/grades")
  return response.data.data ?? []
}

const getGradeById = async (id: string): Promise<GradeDetail | null> => {
  const response = await authenticatedApi.get<BaseResponse<GradeDetail>>(`/v1/grades/${id}`)
  return response.data.data
}

const gradeService = {
  getGrades,
  getGradeById,
}

export default gradeService
