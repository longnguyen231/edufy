import type { PageResponse } from "./session"

export type AdminRole = "SUPER_ADMIN" | "CONTENT" | "FINANCE" | "SUPPORT" | string

export interface AdminAccount {
  id: string
  username?: string | null
  email: string
  firstName?: string | null
  lastName?: string | null
  enabled: boolean
  emailVerified: boolean
  createdDate?: string | null
  roles: AdminRole[] | null
}

export interface AdminAccountPage extends PageResponse<AdminAccount> {}

export interface AdminAccountSearchParams {
  keyword?: string
  enabled?: boolean | null
  emailVerified?: boolean | null
  role?: string | null
  page?: number
  size?: number
  sort?: string
}

export interface AdminAccountPayload {
  email: string
  firstName?: string | null
  lastName?: string | null
  password?: string | null
  role?: string | null
  sendVerifyEmail?: boolean | null
}

export interface AdminAccountMetrics {
  total: number
  active: number
  inactive: number
  verified: number
}
