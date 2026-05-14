import type { NextRequest } from "next/server"
import { NextResponse } from "next/server"

import {
  FINANCE_ALLOWED_ROUTES,
  FINANCE_DEFAULT_ROUTE,
  SCHEDULE_ALLOWED_ROUTES,
  SCHEDULE_DEFAULT_ROUTE,
  CUSTOMER_ALLOWED_ROUTES,
  CUSTOMER_DEFAULT_ROUTE,
  ACCOUNT_ALLOWED_ROUTES,
  ACCOUNT_DEFAULT_ROUTE,
} from "@/src/util/admin-access"
import { ACCESS_TOKEN_COOKIE_KEY } from "@/src/util/auth-cookie"
import type { TokenPayload } from "@/src/type/token"
import { ACCOUNT } from "@/src/common/constant/constants"

const STUDENT_HOME_PATH = "/home"
const ADMIN_HOME_PATH = "/admin"
const TUTOR_HOME_PATH = "/tutor/home"
const PUBLIC_ONLY_PATHS = ["/callback", "/sign", "/preview"]
const PUBLIC_LINK_PATTERNS = [/^\/[^/]+\/renew-request(?:\/.*)?$/]

type PrimaryRole = "student" | "tutor" | "admin" | "finance" | "schedule" | "customer" | "account"

const normalizeRole = (value?: string | null) => value?.trim().toLowerCase() ?? ""

const pickPrimaryRole = (candidates: string[]): PrimaryRole | undefined => {
  const normalized = candidates.map(normalizeRole)
  if (normalized.some((role) => role.includes("admin"))) return "admin"
  if (normalized.some((role) => role.includes("account"))) return "account"
  if (normalized.some((role) => role.includes("finance"))) return "finance"
  if (normalized.some((role) => role.includes("schedule"))) return "schedule"
  if (normalized.some((role) => role.includes("customer"))) return "customer"
  if (normalized.some((role) => role.includes("tutor"))) return "tutor"
  if (normalized.some((role) => role.includes("student"))) return "student"
  return undefined
}

const decodeBase64Url = (segment: string) => {
  const normalized = segment.replace(/-/g, "+").replace(/_/g, "/")
  const padding = (4 - (normalized.length % 4)) % 4
  const padded = normalized.padEnd(normalized.length + padding, "=")
  if (typeof atob === "function") {
    return atob(padded)
  }
  if (typeof Buffer !== "undefined") {
    return Buffer.from(padded, "base64").toString("binary")
  }
  return ""
}

const decodeJwtPayload = (token: string): TokenPayload | null => {
  try {
    const parts = token.split(".")
    if (parts.length < 2) {
      return null
    }
    const decoded = decodeBase64Url(parts[1])
    if (!decoded) {
      return null
    }
    return JSON.parse(decoded) as TokenPayload
  } catch (_error) {
    return null
  }
}

const collectRoles = (payload: TokenPayload): string[] => {
  const resourceRoles = Object.entries(payload.resource_access ?? {})
    .filter(([client]) => client !== ACCOUNT)
    .flatMap(([, value]) => value?.roles ?? [])
  const realmRoles = payload.realm_access?.roles ?? []
  return Array.from(new Set([...resourceRoles, ...realmRoles]))
}

const isPathAllowed = (pathname: string, allowed: string[]) =>
  allowed.some((route) => pathname === route || pathname.startsWith(`${route}/`))

const getRoleHomePath = (role: PrimaryRole): string => {
  switch (role) {
    case "admin":
      return ADMIN_HOME_PATH
    case "finance":
      return FINANCE_DEFAULT_ROUTE
    case "schedule":
      return SCHEDULE_DEFAULT_ROUTE
    case "customer":
      return CUSTOMER_DEFAULT_ROUTE
    case "account":
      return ACCOUNT_DEFAULT_ROUTE
    case "tutor":
      return TUTOR_HOME_PATH
    case "student":
    default:
      return STUDENT_HOME_PATH
  }
}

const needsRedirectForRole = (role: PrimaryRole, pathname: string): string | null => {
  if (PUBLIC_ONLY_PATHS.some((prefix) => pathname.startsWith(prefix))) {
    return null
  }

  const roleHome = getRoleHomePath(role)
  if (pathname === "/") {
    return roleHome
  }

  const isAdminArea = pathname.startsWith("/admin")
  const isTutorArea = pathname.startsWith("/tutor")

  switch (role) {
    case "admin":
      if (!isAdminArea) {
        return ADMIN_HOME_PATH
      }
      return null
    case "finance":
      if (!isAdminArea || !isPathAllowed(pathname, FINANCE_ALLOWED_ROUTES)) {
        return FINANCE_DEFAULT_ROUTE
      }
      return null
    case "schedule":
      if (!isAdminArea || !isPathAllowed(pathname, SCHEDULE_ALLOWED_ROUTES)) {
        return SCHEDULE_DEFAULT_ROUTE
      }
      return null
    case "customer":
      if (!isAdminArea || !isPathAllowed(pathname, CUSTOMER_ALLOWED_ROUTES)) {
        return CUSTOMER_DEFAULT_ROUTE
      }
      return null
    case "account":
      if (!isAdminArea || !isPathAllowed(pathname, ACCOUNT_ALLOWED_ROUTES)) {
        return ACCOUNT_DEFAULT_ROUTE
      }
      return null
    case "tutor":
      if (!isTutorArea) {
        return TUTOR_HOME_PATH
      }
      return null
    case "student":
    default:
      if (isAdminArea || isTutorArea) {
        return STUDENT_HOME_PATH
      }
      return null
  }
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  if (PUBLIC_ONLY_PATHS.some((prefix) => pathname.startsWith(prefix)) || PUBLIC_LINK_PATTERNS.some((rx) => rx.test(pathname))) {
    return NextResponse.next()
  }

  const tokenCookie = request.cookies.get(ACCESS_TOKEN_COOKIE_KEY)
  if (!tokenCookie?.value) {
    return NextResponse.next()
  }

  const payload = decodeJwtPayload(decodeURIComponent(tokenCookie.value))
  if (!payload) {
    return NextResponse.next()
  }

  const roles = collectRoles(payload)
  const primaryRole = pickPrimaryRole(roles)
  if (!primaryRole) {
    return NextResponse.next()
  }

  const redirectPath = needsRedirectForRole(primaryRole, pathname)
  if (!redirectPath || redirectPath === pathname) {
    return NextResponse.next()
  }

  const url = new URL(redirectPath, request.url)
  return NextResponse.redirect(url)
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
}
