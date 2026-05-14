import { authenticatedApi } from "./api"
import type { BaseResponse } from "../type/response"
import type { OrderItem, OrderItemDetail, OrderListResult, OrderStatus } from "../type/order"
import type {
  AdminOrderDetail,
  AdminOrderListResponse,
  AdminOrderReconcilePayload,
  AdminOrderSearchParams,
  AdminOrderSummary,
} from "../type/admin/order"
import type { AdminTransactionSummary } from "../type/admin/transaction"
import type { PageResponse } from "../type/admin/session"
import { exportFile, buildTimestampedName } from "@/src/util/exportFile"

type OrderFilters = {
  sessionId?: string | null
  status?: OrderStatus | string | null
  minPrice?: number | null
  maxPrice?: number | null
  createdFrom?: string | null
  createdTo?: string | null
}

type OrderQueryOptions = {
  page?: number
  size?: number
  filters?: OrderFilters
}

const normalizeDateTime = (value?: string | null) => {
  if (!value) {
    return null
  }
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

const getOrderItems = async (options: OrderQueryOptions = {}): Promise<OrderListResult> => {
  const page = options.page ?? 0
  const size = options.size ?? 10
  const filters = options.filters ?? {}

  const response = await authenticatedApi.get<BaseResponse<OrderItem[] | null>>("/v1/order/items", {
    params: {
      page,
      size,
      "filter.sessionId": filters.sessionId?.trim() || null,
      "filter.status": filters.status ?? null,
      "filter.minPrice": filters.minPrice ?? null,
      "filter.maxPrice": filters.maxPrice ?? null,
      "filter.createdFrom": normalizeDateTime(filters.createdFrom),
      "filter.createdTo": normalizeDateTime(filters.createdTo),
    },
  })

  const orders = response.data.data ?? []
  const metadata = response.data.metadata ?? {}

  return {
    data: orders,
    metadata: {
      page: metadata.page ?? page,
      size: metadata.size ?? size,
      total: metadata.total ?? orders.length,
    },
  }
}

const getOrderItemDetail = async (orderItemId: string): Promise<OrderItemDetail> => {
  const trimmedId = orderItemId?.trim()
  if (!trimmedId) {
    throw new Error("Thiếu mã mục đơn hàng.")
  }

  const response = await authenticatedApi.get<BaseResponse<OrderItemDetail | null>>(
    `/v1/order/items/${trimmedId}`,
  )

  if (!response.data.data) {
    throw new Error("Không tìm thấy chi tiết đơn hàng.")
  }

  return response.data.data
}

const buildAdminOrderSearchParams = (params: AdminOrderSearchParams = {}) => {
  const search = new URLSearchParams()
  const page = params.page ?? 0
  const size = params.size ?? 20
  search.set("page", String(page))
  search.set("size", String(size))
  if (params.sort) {
    search.set("sort", params.sort)
  }
  if (params.keyword?.trim()) {
    search.set("keyword", params.keyword.trim())
  }
  if (params.studentId?.trim()) {
    search.set("studentId", params.studentId.trim())
  }
  params.statuses?.forEach((status) => {
    if (status?.trim()) {
      search.append("statuses", status.trim())
    }
  })
  if (params.paymentStatus?.trim()) {
    search.set("paymentStatus", params.paymentStatus.trim())
  }
  if (params.amountFrom != null) {
    search.set("amountFrom", String(params.amountFrom))
  }
  if (params.amountTo != null) {
    search.set("amountTo", String(params.amountTo))
  }
  if (params.createdFrom?.trim()) {
    search.set("createdFrom", params.createdFrom.trim())
  }
  if (params.createdTo?.trim()) {
    search.set("createdTo", params.createdTo.trim())
  }
  return search
}

const emptyAdminPage = <T>(page = 0, size = 20): PageResponse<T> => ({
  content: [],
  totalElements: 0,
  totalPages: 0,
  page,
  size,
})

const getOrdersAdmin = async (
  params: AdminOrderSearchParams = {},
): Promise<PageResponse<AdminOrderSummary>> => {
  const search = buildAdminOrderSearchParams(params)
  const response = await authenticatedApi.get<BaseResponse<AdminOrderListResponse>>(
    `/v1/admin/orders?${search.toString()}`,
  )
  return response.data.data ?? emptyAdminPage<AdminOrderSummary>(params.page, params.size)
}

const getOrderDetailAdmin = async (orderId: string): Promise<AdminOrderDetail> => {
  const trimmedId = orderId?.trim()
  if (!trimmedId) {
    throw new Error("Thiếu mã đơn hàng.")
  }
  const response = await authenticatedApi.get<BaseResponse<AdminOrderDetail | null>>(
    `/v1/admin/orders/${trimmedId}`,
  )
  const detail = response.data.data
  if (!detail) {
    throw new Error("Không tìm thấy đơn hàng.")
  }
  return detail
}

const getOrderTransactionsAdmin = async (orderId: string): Promise<AdminTransactionSummary[]> => {
  const trimmedId = orderId?.trim()
  if (!trimmedId) {
    throw new Error("Thiếu mã đơn hàng để xem giao dịch.")
  }
  const response = await authenticatedApi.get<BaseResponse<AdminTransactionSummary[]>>(
    `/v1/admin/orders/${trimmedId}/transactions`,
  )
  return response.data.data ?? []
}

const reconcileOrderAdmin = async (
  orderId: string,
  payload: AdminOrderReconcilePayload,
): Promise<void> => {
  const trimmedId = orderId?.trim()
  if (!trimmedId) {
    throw new Error("Thiếu mã đơn hàng để đối soát.")
  }
  const response = await authenticatedApi.patch<BaseResponse<null>>(
    `/v1/admin/orders/${trimmedId}/reconcile`,
    {
      ...payload,
      orderId: trimmedId,
    },
  )
  const { status, message } = response.data ?? {}
  if (typeof status !== "string" || status.toLowerCase() !== "success") {
    throw new Error(message || "Không thể thực hiện đối soát đơn hàng.")
  }
}

const exportOrdersAdmin = async (params: AdminOrderSearchParams = {}) => {
  const search = buildAdminOrderSearchParams(params)
  const filename = buildTimestampedName("orders")
  await exportFile("/v1/admin/orders/export", search, filename)
}

const orderService = {
  getOrderItems,
  getOrderItemDetail,
  getOrdersAdmin,
  getOrderDetailAdmin,
  getOrderTransactionsAdmin,
  reconcileOrderAdmin,
  exportOrdersAdmin,
}

export type { OrderFilters, OrderQueryOptions, AdminOrderSearchParams, AdminOrderReconcilePayload }
export default orderService
