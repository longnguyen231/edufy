export type AdminContractStatus = "DRAFT" | "PENDING" | "ACTIVE" | "REJECTED" | "SIGNED" | "TERMINATED" | "SUSPENDED";

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  page: number;
  size: number;
}

export interface ContractTemplateOption {
  id: string;
  title: string;
  updatedAt?: string | null;
}

export interface AdminContractSummary {
  id: string;
  title: string;
  code: string;
  status: AdminContractStatus;
  contractType: string | null;
  tutorId: string | null;
  contractTemplateId: string | null;
  // counterparty is fixed to Edufy, so omit optional selection
  counterpartyId?: string | null;
  startDate: string | null;
  endDate: string | null;
  effectiveDate: string | null;
  expiresAt: string | null;
  updatedAt: string | null;
  tagIds: string[];
  renewable: boolean;
  expiringSoon?: boolean;
  hasLockedVersion?: boolean;
  hasSignedPdf?: boolean;
  tutorWantRenew?: boolean;
}

export interface AdminContractDetail {
  id: string;
  title: string;
  code: string;
  status: AdminContractStatus;
  contractType: string | null;
  tutorId: string | null;
  contractTemplateId: string | null;
  counterpartyId?: string | null;
  adminNotes: string | null;
  contractRate: string | number | null;
  paymentTerm: string | null;
  paymentAccount: string | null;
  startDate: string | null;
  endDate: string | null;
  effectiveDate: string | null;
  expiresAt: string | null;
  submittedAt: string | null;
  approvedAt: string | null;
  rejectedReason: string | null;
  latestVersionId: string | null;
  tagIds: string[];
  attachmentIds: string[];
  renewable: boolean;
  expiringSoon?: boolean;
  hasLockedVersion?: boolean;
  hasSignedPdf?: boolean;
  allowedActions?: string[];
  signedPdfUrl?: string | null;
  tutorWantRenew?: boolean;
}

export interface ContractVersionView {
  id: string;
  versionNo: number | null;
  contentHtml: string | null;
  contentPdfUrl: string | null;
  lockedAt: string | null;
  lockedBy: string | null;
  locked: boolean;
  createdAt: string | null;
}

export interface ContractTimelineEntry {
  id: string;
  createdAt: string | null;
  actorId: string | null;
  actorRole: string | null;
  action: string;
  message: string | null;
  metadata: string | null;
}

export interface ContractFieldChange {
  from: unknown;
  to: unknown;
}

export interface ContractHistoryEntry {
  id: string;
  contractId: string;
  actionType: string | null;
  status: string | null;
  createdBy: string | null;
  createdAt: string | null;
  snapshot: Record<string, unknown>;
  changes: Record<string, ContractFieldChange>;
}

export interface AdminContractSearchParams {
  query?: string;
  statuses?: AdminContractStatus[];
  counterpartyId?: string;
  tag?: string[];
  renewable?: boolean;
  effectiveFrom?: string;
  effectiveTo?: string;
  expiresFrom?: string;
  expiresTo?: string;
  updatedFrom?: string;
  updatedTo?: string;
  page?: number;
  size?: number;
  sort?: string;
}

export interface AdminContractCreatePayload {
  title: string;
  contractTemplateId?: string;
  tutorId: string;
  contractType: string;
  counterpartyId: string;
  startDate: string;
  endDate: string;
  effectiveDate: string;
  expiresAt: string;
  contractRate: number;
  paymentTerm: string;
  paymentAccount: string;
  adminNotes?: string | null;
  contentHtml?: string | null;
}

export interface AdminContractRenewPayload {
  startDate: string;
  endDate: string;
  effectiveDate: string;
  expiresAt: string;
  contractRate?: number;
  paymentTerm?: string;
  paymentAccount?: string;
  titleOverride?: string | null;
  contractTypeOverride?: string | null;
  counterpartyOverride?: string | null;
  contractTemplateOverride?: string | null;
  adminNotes?: string | null;
  contentHtml?: string | null;
}

export interface AdminContractUpdatePayload {
  title: string;
  counterpartyId: string;
  contractRate: number;
  paymentTerm: string;
  paymentAccount: string;
  startDate: string;
  endDate: string;
  effectiveDate: string;
  expiresAt?: string | null;
  tagIds?: string[];
  adminNotes?: string | null;
}

export interface AdminContractSubmitPayload {
  versionId: string;
  message?: string | null;
}

export interface AdminContractApprovePayload {
  comment?: string | null;
}

export interface AdminContractRejectPayload {
  reason: string;
}

export interface AdminContractReopenPayload {
  note?: string | null;
}

export interface ContractVersionCreatePayload {
  sourceVersionId?: string | null;
  contentHtml: string;
  changeNote?: string | null;
}
