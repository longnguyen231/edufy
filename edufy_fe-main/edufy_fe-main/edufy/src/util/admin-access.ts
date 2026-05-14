import type { AuthUser } from "@/src/type/auth"

export type AdminScope = "admin" | "finance" | "schedule" | "customer" | "account"

export const FINANCE_DEFAULT_ROUTE = "/admin/refunds"

export const SCHEDULE_DEFAULT_ROUTE = "/admin/sessions"

export const CUSTOMER_DEFAULT_ROUTE = "/admin/supports"

export const ACCOUNT_DEFAULT_ROUTE = "/admin/accounts"

export const FINANCE_ALLOWED_ROUTES = [
  "/admin",
  "/admin/revenues",
  "/admin/refunds",
  // "/admin/refund-request", // Đã loại bỏ module hoàn tiền cũ
  "/admin/subscription-plans",
  "/admin/orders",
  "/admin/transactions",
  "/admin/contracts",
]

export const SCHEDULE_ALLOWED_ROUTES = [
  "/admin",
  "/admin/students",
  "/admin/tutors",
  "/admin/cv-management",
  "/admin/subjects",
  "/admin/sessions",
  "/admin/grades",
  "/admin/feedbacks",
  "/admin/news",
]

export const CUSTOMER_ALLOWED_ROUTES = [CUSTOMER_DEFAULT_ROUTE]

export const ACCOUNT_ALLOWED_ROUTES = [ACCOUNT_DEFAULT_ROUTE]

const normalize = (value?: string | null) => {
  const normalized = value?.trim().toLowerCase() ?? ""
  if (normalized === "custumer") {
    return "customer"
  }
  return normalized
}

const hasRole = (roles: Array<string | undefined>, target: AdminScope) =>
  roles.some((role) => normalize(role) === target)

export const resolveAdminScope = (user?: AuthUser | null): AdminScope | null => {
  if (!user) {
    return null
  }
  if (hasRole([user.role], "admin")) {
    return "admin"
  }
  if (hasRole([user.role], "account")) {
    return "account"
  }
  if (hasRole([user.role], "finance")) {
    return "finance"
  }
  if (hasRole([user.role], "schedule")) {
    return "schedule"
  }
  if (hasRole([user.role], "customer")) {
    return "customer"
  }
  const collection = Array.isArray(user.roles) ? user.roles : []
  if (hasRole(collection, "admin")) {
    return "admin"
  }
  if (hasRole(collection, "account")) {
    return "account"
  }
  if (hasRole(collection, "finance")) {
    return "finance"
  }
  if (hasRole(collection, "schedule")) {
    return "schedule"
  }
  if (hasRole(collection, "customer")) {
    return "customer"
  }
  return null
}

export const isFinanceAllowedPath = (pathname: string) => {
  return FINANCE_ALLOWED_ROUTES.some((route) =>
    pathname === route || pathname.startsWith(`${route}/`),
  )
}

export const isScheduleAllowedPath = (pathname: string) => {
  return SCHEDULE_ALLOWED_ROUTES.some((route) =>
    pathname === route || pathname.startsWith(`${route}/`),
  )
}

export const isCustomerAllowedPath = (pathname: string) => {
  return CUSTOMER_ALLOWED_ROUTES.some((route) =>
    pathname === route || pathname.startsWith(`${route}/`),
  )
}

export const isAccountAllowedPath = (pathname: string) => {
  return ACCOUNT_ALLOWED_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`))
}
