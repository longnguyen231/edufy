import jwt from "jsonwebtoken"
import { TokenPayload } from "../type/token"
import { ACCOUNT } from "../common/constant/constants"

const normalizeRole = (value: string) => value.trim().toLowerCase()

type PrimaryRole = "student" | "tutor" | "admin" | "finance" | "schedule" | "customer" | "account" | undefined

const pickPrimaryRole = (candidates: string[]): PrimaryRole => {
  const normalized = candidates.map(normalizeRole)
  if (normalized.some((role) => role.includes("admin"))) {
    return "admin"
  }
  if (normalized.some((role) => role.includes("account"))) {
    return "account"
  }
  if (normalized.some((role) => role.includes("finance"))) {
    return "finance"
  }
  if (normalized.some((role) => role.includes("schedule"))) {
    return "schedule"
  }
  if (normalized.some((role) => role.includes("customer"))) {
    return "customer"
  }
  if (normalized.some((role) => role.includes("tutor"))) {
    return "tutor"
  }
  if (normalized.some((role) => role.includes("student"))) {
    return "student"
  }
  return undefined
}

export const tokenToUser = (token?: string) => {
  if (!token) return null
  try {
    const clean = token.replace(/^Bearer\s+/i, "")
    const decoded = jwt.decode(clean)
    if (!decoded || typeof decoded === "string") return null
    const payload = decoded as TokenPayload

    const resourceRoles = Object.entries(payload.resource_access ?? {})
      .filter(([client]) => client !== ACCOUNT)
      .flatMap(([, access]) => access.roles ?? [])
    const realmRoles = payload.realm_access?.roles ?? []
    const collectedRoles = Array.from(new Set([...resourceRoles, ...realmRoles]))
    const primaryRole = pickPrimaryRole(collectedRoles)

    return {
      id: payload.sub,
      email: payload.email,
      name: payload.name,
      username: payload.preferred_username,
      role: primaryRole,
      roles: collectedRoles,
    }
  } catch (_error) {
    return null
  }
}
