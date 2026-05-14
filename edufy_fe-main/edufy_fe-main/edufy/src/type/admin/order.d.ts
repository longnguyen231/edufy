import type { PageResponse, SessionSummary as AdminSessionSummary } from "./session";
import type { AdminTransactionSummary } from "./transaction";
import type { OrderStatus } from "../order";

export interface AdminOrderSummary {
  id: string;
  studentId: string;
  studentName: string;
  totalAmount: number;
  status: OrderStatus;
  paymentStatus: string | null;
  sessionCount: number;
  createdDate: string;
  lastModifiedDate: string;
}

export interface AdminOrderItemSummary {
  id: string;
  orderId: string;
  sessionId: string;
  sessionName: string;
  sessionDate: string;
  sessionStartHour: string;
  sessionEndHour: string;
  price: number;
  status: string;
  createdDate: string;
}

export interface AdminRefundSummary {
  id: string;
  orderItemId: string;
  amount: number;
  status: string;
  reason: string;
  createdDate: string;
  completedDate: string | null;
}

export interface AdminOrderDetail {
  sessionCount: number;
  id: string;
  studentId: string;
  studentName: string;
  totalAmount: number;
  status: OrderStatus;
  paymentStatus: string | null;
  sessions: AdminSessionSummary[];
  orderItems: AdminOrderItemSummary[];
  transactions: AdminTransactionSummary[];
  refunds: AdminRefundSummary[];
  createdDate: string;
  lastModifiedDate: string;
}

export interface AdminOrderSearchParams {
  page?: number;
  size?: number;
  sort?: string;
  keyword?: string;
  studentId?: string;
  statuses?: string[];
  paymentStatus?: string;
  amountFrom?: number;
  amountTo?: number;
  createdFrom?: string;
  createdTo?: string;
}

export interface AdminOrderReconcilePayload {
  adminId?: string;
  action?: string;
  transactionCode?: string;
  orderItemIds?: string[];
  memo?: string;
}

export interface AdminOrderListResponse extends PageResponse<AdminOrderSummary> {}
