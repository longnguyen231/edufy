import authenticatedApi from "./api"
import type { BaseResponse } from "@/src/type/response"
import type {
  FavouriteTutorItem,
  FavouriteTutorListResponse,
  FavouriteTutorQuery,
} from "@/src/type/favourite"

export type FavouriteTutorSavePayload = {
  tutorId: string
}

const saveFavouriteTutor = async (payload: FavouriteTutorSavePayload) => {
  const response = await authenticatedApi.post<BaseResponse<null>>(
    "/v1/favourite/tutors",
    payload,
  )
  return response.data
}

const deleteFavouriteTutor = async (tutorId: string) => {
  if (!tutorId.trim()) {
    throw new Error("Thiếu mã gia sư để xoá khỏi danh sách yêu thích.")
  }
  const response = await authenticatedApi.delete<BaseResponse<null>>(`/v1/favourite/tutors/${tutorId}`)
  return response.data
}

const getFavouriteTutors = async (query: FavouriteTutorQuery): Promise<FavouriteTutorListResponse> => {
  const params: Record<string, string | number | undefined> = {
    page: query.page ?? 0,
    size: query.size ?? 10,
    "filter.name": query.name?.trim() || undefined,
    "filter.subjectId": query.subjectId?.trim() || undefined,
  }

  const response = await authenticatedApi.get<BaseResponse<FavouriteTutorItem[]>>(
    "/v1/tutors/favorite",
    { params },
  )

  const payload = response.data
  const metadata = payload.metadata ?? {}
  const items = Array.isArray(payload.data) ? payload.data : []

  return {
    items: items as FavouriteTutorListResponse["items"],
    page: typeof metadata.page === "number" ? metadata.page : query.page ?? 0,
    size: typeof metadata.size === "number" ? metadata.size : query.size ?? 10,
    total: typeof metadata.total === "number" ? metadata.total : items.length,
  }
}

const favouriteService = {
  saveFavouriteTutor,
  deleteFavouriteTutor,
  getFavouriteTutors,
}

export default favouriteService
