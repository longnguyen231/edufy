import type { Metadata } from "../metadata"

export interface AdminRealmUser {
  id: string
  username?: string | null
  email?: string | null
  firstName?: string | null
  lastName?: string | null
  enabled?: boolean | null
  realmRoles?: string[] | null
}

export interface AdminRealmUserSearchParams {
  keyword?: string
  enabled?: boolean
  role?: string
  page?: number
  size?: number
}

export interface AdminRealmUserList {
  items: AdminRealmUser[]
  metadata: Metadata
}
