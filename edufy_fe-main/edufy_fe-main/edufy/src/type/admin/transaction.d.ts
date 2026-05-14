import type { PageResponse } from "./session";

export type AdminTransactionStatus =
  | "PENDING"
  | "PROCESSING"
  | "SUCCESS"
  | "FAILED"
  | "CANCELLED"
  | "EXPIRED";

export interface AdminTransactionSummary {
  id: string;
  transactionCode: string;
  entityId: string;
  entityType: string;
  amount: number;
  status: AdminTransactionStatus | string;
  createdDate: string;
  expiresAt: string;
}

export interface AdminTransactionParticipant {
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  accountNumber?: string | null;
}

export interface AdminTransactionDetail extends AdminTransactionSummary {
  note?: string | null;
  payer?: AdminTransactionParticipant | null;
  beneficiary?: AdminTransactionParticipant | null;
}

export interface AdminTransactionSearchParams {
  keyword?: string;
  statuses?: AdminTransactionStatus[];
  entityType?: string;
  entityId?: string;
  amountFrom?: number;
  amountTo?: number;
  createdFrom?: string;
  createdTo?: string;
  page?: number;
  size?: number;
  sort?: string;
}

export interface AdminTransactionListResponse extends PageResponse<AdminTransactionSummary> {}
