export type OrderStatus =
  | "PENDING"
  | "PAID"
  | "REFUNDED"
  | "REFUND_PENDING"
  | "PARTIALLY_REFUND_PENDING"
  | "PARTIALLY_REFUNDED"
  | "CANCELLED"
  | "FAILED"

export type OrderItemStatus =
  | "PENDING"
  | "BOOKED"
  | "CANCELLED"
  | "REFUND_PENDING"
  | "REFUNDED"
  | "COMPLETED"
  | "FAILED"

export interface OrderItem {
  id: string
  orderId: string
  sessionId: string | null
  sessionName: string
  status: OrderItemStatus
  price: number
  createdDate: string
  sessionDate: string | null
  sessionStartHour: string | null
  sessionEndHour: string | null
  sessionStatus: string | null
}

export type OrderItemDetail = OrderItem

export interface OrderListResult {
  data: OrderItem[]
  metadata: {
    page: number
    size: number
    total: number
  }
}
