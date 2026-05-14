import type { BaseResponse } from "@/src/type/response"
import type {
  TutorDetail,
  TutorDetailSession,
  TutorDirectoryItem,
  TutorDirectorySubject,
  TutorListQuery,
  TutorListResponse,
  TutorSessionStatus,
} from "@/src/type/tutor"

export const DEFAULT_TUTOR_PAGE_SIZE = 9

const toNumberOrNull = (value: unknown): number | null => {
  if (typeof value === "number") {
    return Number.isNaN(value) ? null : value
  }

  if (typeof value === "string") {
    const parsed = Number(value)
    return Number.isNaN(parsed) ? null : parsed
  }

  return null
}

const ensureTimeFormatForFilter = (value?: string | null) => {
  if (!value) {
    return undefined
  }

  if (/^\d{2}:\d{2}:\d{2}$/.test(value)) {
    return value
  }

  if (/^\d{2}:\d{2}$/.test(value)) {
    return `${value}:00`
  }

  return undefined
}

const ensureTimeFormatForSession = (value?: string | null) => {
  if (!value) {
    return null
  }

  if (/^\d{2}:\d{2}:\d{2}$/.test(value)) {
    return value
  }

  if (/^\d{2}:\d{2}$/.test(value)) {
    return `${value}:00`
  }

  return null
}

const formatMoneyValue = (value?: number | null) => {
  if (value == null || Number.isNaN(value)) {
    return undefined
  }

  return value.toFixed(2)
}

const normalizeTutorSubject = (
  subject: Partial<TutorDirectorySubject>,
): TutorDirectorySubject | null => {
  if (!subject?.id || !subject?.name) {
    return null
  }

  return {
    id: subject.id,
    name: subject.name,
  }
}

const normalizeTutorItem = (item: Partial<TutorDirectoryItem>): TutorDirectoryItem => ({
  id: item.id ?? "",
  firstName: item.firstName ?? null,
  lastName: item.lastName ?? null,
  fullName: item.fullName ?? null,
  avatar: item.avatar ?? null,
  description: item.description ?? null,
  subjects: Array.isArray(item.subjects)
    ? item.subjects
        .map((subject) => normalizeTutorSubject(subject ?? {}))
        .filter((subject): subject is TutorDirectorySubject => Boolean(subject))
    : [],
  email: item.email ?? null,
  username: item.username ?? null,
  phoneNumber: item.phoneNumber ?? null,
  gender: item.gender ?? null,
  address: item.address ?? null,
  pricePerHour: toNumberOrNull(item.pricePerHour),
  minPrice: toNumberOrNull(item.minPrice),
  maxPrice: toNumberOrNull(item.maxPrice),
  rating: item.rating ?? null,
  subscriptionBoostWeight: toNumberOrNull(item.subscriptionBoostWeight),
  saved: typeof item.saved === "boolean" ? item.saved : null,
})

export const buildTutorListQueryParams = (query: TutorListQuery = {}) => {
  const params: Record<string, string | number> = {
    page: Math.max(0, query.page ?? 0),
    size: query.size ?? DEFAULT_TUTOR_PAGE_SIZE,
  }

  if (query.sortDir) {
    params.sortDir = query.sortDir
  }

  if (query.name && query.name.trim()) {
    params["filter.name"] = query.name.trim()
  }

  if (query.subjectId) {
    params["filter.subjectId"] = query.subjectId
  }

  const minPrice = formatMoneyValue(query.minPrice)
  if (minPrice) {
    params["filter.minPrice"] = minPrice
  }

  const maxPrice = formatMoneyValue(query.maxPrice)
  if (maxPrice) {
    params["filter.maxPrice"] = maxPrice
  }

  if (query.date) {
    params["filter.date"] = query.date
  }

  const startHour = ensureTimeFormatForFilter(query.startHour)
  if (startHour) {
    params["filter.startHour"] = startHour
  }

  const endHour = ensureTimeFormatForFilter(query.endHour)
  if (endHour) {
    params["filter.endHour"] = endHour
  }

  return params
}

export const normalizeTutorListResponse = (
  response: BaseResponse<Partial<TutorDirectoryItem>[]>,
  fallbackPage: number,
  fallbackSize: number,
): TutorListResponse => {
  const payload = response.data ?? []
  const metadata = response.metadata ?? {}

  const items = Array.isArray(payload)
    ? payload
        .filter((item): item is Partial<TutorDirectoryItem> => Boolean(item && item.id))
        .map((item) => normalizeTutorItem(item))
    : []

  return {
    items,
    total: Number((metadata as any)?.total ?? items.length) || 0,
    page: Number((metadata as any)?.page ?? fallbackPage) || 0,
    size: Number((metadata as any)?.size ?? fallbackSize) || DEFAULT_TUTOR_PAGE_SIZE,
  }
}

const normalizeSession = (session: Partial<TutorDetailSession>): TutorDetailSession | null => {
  const rawId = session?.id
  if (!rawId) {
    return null
  }

  const sessionId = typeof rawId === "string" ? rawId : String(rawId)

  return {
    id: sessionId,
    name: session.name ?? "Buổi học cá nhân hoá",
    date: session.date ?? null,
    startHour: ensureTimeFormatForSession(session.startHour),
    endHour: ensureTimeFormatForSession(session.endHour),
    price: toNumberOrNull(session.price),
    subjectName: session.subjectName ?? null,
    status: ((): TutorSessionStatus | null => {
      const value = (session as any)?.status
      if (!value || typeof value !== "string") {
        return null
      }
      const upper = value.toUpperCase()
      if (
        upper === "PENDING" ||
        upper === "CONFIRMED" ||
        upper === "CANCELLED_BY_STUDENT" ||
        upper === "CANCELLED_BY_TUTOR" ||
        upper === "COMPLETED" ||
        upper === "CANCELLED"
      ) {
        return upper as TutorSessionStatus
      }
      return null
    })(),
  }
}

export const normalizeTutorDetail = (
  response: BaseResponse<Partial<TutorDirectoryItem> | null>,
): TutorDetail => {
  const payload = response.data ?? {}

  const subjects = Array.isArray(payload?.subjects)
    ? payload.subjects
        .map((subject) => normalizeTutorSubject(subject ?? {}))
        .filter((subject): subject is TutorDirectorySubject => Boolean(subject))
    : []

  const attachments = Array.isArray(payload?.attachments)
    ? payload.attachments
        .map((url) => (typeof url === "string" ? url.trim() : ""))
        .filter((url): url is string => Boolean(url))
    : []

  const sessions = Array.isArray((payload as any)?.sessions)
    ? (payload as any).sessions
        .map((session: Partial<TutorDetailSession>) => normalizeSession(session))
        .filter((session: any): session is TutorDetailSession => Boolean(session))
    : []

  return {
    id: payload?.id ?? "",
    firstName: payload?.firstName ?? null,
    lastName: payload?.lastName ?? null,
    fullName: payload?.fullName ?? null,
    avatar: payload?.avatar ?? null,
    description: payload?.description ?? null,
    subjects,
    email: payload?.email ?? null,
    username: payload?.username ?? null,
    phoneNumber: payload?.phoneNumber ?? null,
    gender: payload?.gender ?? null,
    address: payload?.address ?? null,
    pricePerHour: toNumberOrNull(payload?.pricePerHour),
    minPrice: toNumberOrNull(payload?.minPrice),
    maxPrice: toNumberOrNull(payload?.maxPrice),
    rating: toNumberOrNull(payload?.rating),
    subscriptionBoostWeight: toNumberOrNull((payload as any)?.subscriptionBoostWeight),
    attachments,
    sessions,
  }
}
