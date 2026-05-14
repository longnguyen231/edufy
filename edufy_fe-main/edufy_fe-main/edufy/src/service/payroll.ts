import { authenticatedApi } from "./api"
import type { BaseResponse } from "@/src/type/response"
import type {
  TutorMonthlySession,
  TutorMonthlyStatistic,
  TutorPayrollAttachment,
  TutorPayrollRequestPayload,
  TutorPayrollSessionItem,
  TutorPayrollSessionListFilters,
  TutorPayrollSummary,
} from "@/src/type/payroll"

const normalizeStatus = (value?: string | null): TutorPayrollSummary["status"] => {
  const normalized = value?.toUpperCase()
  switch (normalized) {
    case "APPROVED":
      return "APPROVED"
    case "REJECTED":
      return "REJECTED"
    case "COMPLETED":
      return "COMPLETED"
    default:
      return "PENDING"
  }
}

const mapTutorPayroll = (payload: Partial<TutorPayrollSummary> & { totalAmount?: number | null }) => {
  const amount = typeof payload.amount === "number" ? payload.amount : typeof payload.totalAmount === "number" ? payload.totalAmount : 0
  return {
    id: payload.id ?? "",
    tutorId: payload.tutorId ?? null,
    tutorName: payload.tutorName ?? null,
    bankName: payload.bankName ?? "",
    accountName: payload.accountName ?? "",
    accountNumber: payload.accountNumber ?? "",
    bankBin: payload.bankBin ?? null,
    shortName: payload.shortName ?? null,
    logo: payload.logo ?? null,
    amount,
    totalAmount: payload.totalAmount ?? amount,
    month: payload.month ?? 0,
    year: payload.year ?? 0,
    status: normalizeStatus((payload as { status?: string | null }).status),
    tutorReason: payload.tutorReason ?? null,
    adminReason: payload.adminReason ?? null,
    tutorUrls: Array.isArray(payload.tutorUrls) ? payload.tutorUrls : null,
    urls: Array.isArray(payload.urls) ? payload.urls : null,
    createdAt: payload.createdAt ?? null,
    updatedAt: payload.updatedAt ?? null,
  }
}

export const createTutorPayrollRequest = async (payload: TutorPayrollRequestPayload): Promise<void> => {
  const response = await authenticatedApi.post<BaseResponse<null>>("/v1/payrolls", payload)
  if (response.data.status?.toLowerCase() !== "success") {
    throw new Error(response.data.message || "Không thể tạo đơn nhận lương.")
  }
}

type StatisticFilter = { month?: number; year?: number }

const normalizeFilter = ({ month, year }: StatisticFilter = {}) => ({
  month: typeof month === "number" && Number.isFinite(month) ? month : undefined,
  year: typeof year === "number" && Number.isFinite(year) ? year : undefined,
})

const getTutorMonthlyStatistic = async (filters: StatisticFilter = {}): Promise<TutorMonthlyStatistic> => {
  const normalizedFilters = normalizeFilter(filters)
  const response = await authenticatedApi.get<BaseResponse<Partial<TutorMonthlyStatistic> | null>>(
    "/v1/sessions/monthly-statistic",
    {
      params: normalizedFilters,
    },
  )
  const now = new Date()
  const payload = response.data.data ?? {}
  return {
    month:
      typeof payload.month === "number"
        ? payload.month
        : typeof normalizedFilters.month === "number"
          ? normalizedFilters.month
          : now.getMonth() + 1,
    year:
      typeof payload.year === "number"
        ? payload.year
        : typeof normalizedFilters.year === "number"
          ? normalizedFilters.year
          : now.getFullYear(),
    totalSessions: typeof payload.totalSessions === "number" ? payload.totalSessions : 0,
    totalAmount: typeof payload.totalAmount === "number" ? payload.totalAmount : 0,
  }
}

const getTutorMonthlySessions = async (filters: StatisticFilter = {}): Promise<TutorMonthlySession[]> => {
  const normalizedFilters = normalizeFilter(filters)
  const response = await authenticatedApi.get<BaseResponse<Array<Record<string, unknown>> | null>>("/v1/sessions/monthly", {
    params: normalizedFilters,
  })
  const data = response.data.data ?? []
  return data.map((item) => ({
    id: String(item.id ?? ""),
    name: typeof item.name === "string" ? item.name : "Chưa cập nhật",
    date: typeof item.date === "string" ? item.date : "",
    startHour: typeof item.startHour === "string" ? item.startHour : "",
    endHour: typeof item.endHour === "string" ? item.endHour : "",
    price: typeof item.price === "number" ? item.price : 0,
    subjectName: typeof item.subjectName === "string" ? item.subjectName : null,
    status: typeof item.status === "string" ? item.status : null,
  }))
}

const payrollService = {
  createTutorPayrollRequest,
  getTutorMonthlyStatistic,
  getTutorMonthlySessions,
  async getTutorPayrolls(): Promise<TutorPayrollSummary[]> {
    const response = await authenticatedApi.get<BaseResponse<Array<Partial<TutorPayrollSummary>> | null>>("/v1/payrolls/tutor")
    return (response.data.data ?? []).map((item) => mapTutorPayroll(item))
  },
  async getTutorPayrollAttachments(payrollId: string): Promise<TutorPayrollAttachment[]> {
    const response = await authenticatedApi.get<BaseResponse<Array<{ urls?: string | null }> | null>>(
      `/v1/payrolls/${payrollId}/attachment`,
    )
    return (response.data.data ?? [])
      .map((item) => item.urls?.trim())
      .filter((url): url is string => Boolean(url))
  },
  async getTutorPayrollSessions(
    payrollId: string,
    filters: Partial<TutorPayrollSessionListFilters> = {},
  ): Promise<TutorPayrollSessionItem[]> {
    const response = await authenticatedApi.get<BaseResponse<Array<Record<string, unknown>> | null>>(
      `/v1/payrolls/${payrollId}/sessions`,
      {
        params: {
          page: 0,
          size: 50,
          "filter.name": filters.name ?? null,
          "filter.subjectId": filters.subjectId ?? null,
          "filter.startDate": filters.startDate ?? null,
          "filter.endDate": filters.endDate ?? null,
          "filter.startHour": filters.startHour ?? null,
          "filter.endHour": filters.endHour ?? null,
          "filter.minPrice": filters.minPrice ?? null,
          "filter.maxPrice": filters.maxPrice ?? null,
        },
      },
    )
    const data = response.data.data ?? []
    return data.map((item) => ({
      id: String(item.id ?? ""),
      name: String(item.name ?? "Chưa cập nhật"),
      date: typeof item.date === "string" ? item.date : null,
      startDate: typeof item.startDate === "string" ? item.startDate : "",
      endDate: typeof item.endDate === "string" ? item.endDate : null,
      startHour: typeof item.startHour === "string" ? item.startHour : "",
      endHour: typeof item.endHour === "string" ? item.endHour : "",
      price: typeof item.price === "number" ? item.price : 0,
      status: typeof item.status === "string" ? item.status : null,
      tutor:
        typeof item.tutor === "object" && item.tutor
          ? {
              id: String((item.tutor as { id?: string }).id ?? ""),
              username: String((item.tutor as { username?: string }).username ?? ""),
              avatar: typeof (item.tutor as { avatar?: string | null }).avatar === "string" ? (item.tutor as { avatar: string }).avatar : null,
            }
          : null,
    }))
  },
}

export default payrollService
