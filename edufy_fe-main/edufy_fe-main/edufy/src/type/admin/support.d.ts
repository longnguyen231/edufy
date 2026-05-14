export type SupportEntityType = "STUDENT" | "TUTOR" | "GUEST"

export type SupportStatus = "NEW" | "DONE" | "CANCEL"

export interface AdminSupportRequest {
  id: string
  fullName: string
  phone: string | null
  email: string | null
  message: string | null
  entityType: SupportEntityType | null
  status: SupportStatus | null
  createdAt: string | null
  updatedAt: string | null
  accountId?: string | null
  assignedTo?: string | null
  loggedIn?: boolean | null
}

export interface AdminSupportSearchParams {
  keyword?: string
  entityTypes?: SupportEntityType | SupportEntityType[]
  statuses?: SupportStatus | SupportStatus[]
  createdFrom?: string
  createdTo?: string
  page?: number
  size?: number
  sort?: string
}

export interface AdminSupportList {
  items: AdminSupportRequest[]
  page: number
  size: number
  total: number
  totalPages: number
}
