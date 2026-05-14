"use client"

import { useEffect, useMemo } from "react"
import { usePathname, useRouter } from "next/navigation"

import { useAuth } from "@/src/hook/useAuth"
import { getKeycloakLoginUrl } from "@/src/lib/keycloak"
import { tokenToUser } from "@/src/lib/token"
import { clearRedirectFlag, signIn, signOut } from "@/src/redux/slices/reduce"
import {
  FINANCE_ALLOWED_ROUTES,
  FINANCE_DEFAULT_ROUTE,
  SCHEDULE_DEFAULT_ROUTE,
  CUSTOMER_ALLOWED_ROUTES,
  CUSTOMER_DEFAULT_ROUTE,
  ACCOUNT_ALLOWED_ROUTES,
  ACCOUNT_DEFAULT_ROUTE,
  isFinanceAllowedPath,
  isScheduleAllowedPath,
  isCustomerAllowedPath,
  isAccountAllowedPath,
} from "@/src/util/admin-access"
import { persistAccessTokenCookie, clearAccessTokenCookie } from "@/src/util/auth-cookie"

const FINANCE_HOME_PATH = FINANCE_DEFAULT_ROUTE
const SCHEDULE_HOME_PATH = SCHEDULE_DEFAULT_ROUTE
const CUSTOMER_HOME_PATH = CUSTOMER_DEFAULT_ROUTE
const ACCOUNT_HOME_PATH = ACCOUNT_DEFAULT_ROUTE
const STUDENT_HOME_PATH = "/home"
const TUTOR_HOME_PATH = "/tutor/home"
const ADMIN_HOME_PATH = "/admin"
const EXCLUDED_PATTERNS = [
  /^\/callback$/,
  /^\/tutor\/(?!home$)[^/]+$/, // /tutor/:id nhưng *không* /tutor/home
  /^\/tutor\/preview\/[^/]+$/, // trang xem trước hồ sơ gia sư cho học viên
  /^\/sign\/[^/]+$/, // trang ký hợp đồng gửi qua đường dẫn trực tiếp
  /^\/preview\/[^/]+$/, // trang xem trước hợp đồng dành cho gia sư vừa ký
  /^\/[^/]+\/new-request$/, // trang tạo yêu cầu đăng ký subscription mới theo tutorId
  /^\/[^/]+\/renew-request$/, // trang yêu cầu gia hạn subscription theo tutorId
]
const KEYCLOAK_REDIRECT_SAFE_PATTERNS = [
  /^\/$/,
  /^\/home(?:\/.*)?$/,
  /^\/news(?:\/.*)?$/,
  /^\/register(?:\/.*)?$/,
  /^\/forgot-password(?:\/.*)?$/,
  /^\/register\/tutor(?:\/.*)?$/,
  /^\/about(?:\/.*)?$/,
  /^\/tutor\/apply(?:\/.*)?$/,
  /^\/tutor\/payroll\/request(?:\/.*)?$/,
  /^\/tutor\/payroll\/request\/monthly(?:\/.*)?$/,
  /^\/contact(?:\/.*)?$/,
  /^\/callback(?:\/.*)?$/,
  /^\/sign\/[^/]+(?:\/.*)?$/, // hợp đồng gửi qua link công khai
  /^\/preview\/[^/]+(?:\/.*)?$/, // trang xem trước hợp đồng sau khi ký
  /^\/[^/]+\/new-request(?:\/.*)?$/, // link tạo yêu cầu subscription mới dựa trên tutorId
  /^\/[^/]+\/renew-request(?:\/.*)?$/, // link gửi yêu cầu gia hạn subscription
]


const isExcluded = (p: string) => EXCLUDED_PATTERNS.some((rx) => rx.test(p))
const isGuestKeycloakSafePath = (p: string) => KEYCLOAK_REDIRECT_SAFE_PATTERNS.some((rx) => rx.test(p))

const isTutorArea = (pathname: string) => pathname.startsWith("/tutor")
const isAdminArea = (pathname: string) => pathname.startsWith("/admin")
const isStudentArea = (pathname: string) => pathname === "/" || pathname.startsWith("/home")

const normalizeRole = (value?: string | null) => {
  const normalized = value?.trim().toLowerCase() ?? ""
  if (normalized === "custumer") {
    return "customer"
  }
  return normalized
}

const AuthGuard = ({ children }: { children: React.ReactNode }) => {
  const {
    accessToken,
    refreshToken,
    isAuthenticated,
    isRedirectToLogin,
    user,
    dispatch,
  } = useAuth()

  const router = useRouter()
  const pathname = usePathname() || "/"

  const decodedUser = useMemo(() => tokenToUser(accessToken ?? undefined), [accessToken])

  useEffect(() => {
    const currentPath = pathname || (typeof window !== "undefined" ? window.location.pathname || "/" : "/")
    if (!accessToken) {
      clearAccessTokenCookie()
      if (!isGuestKeycloakSafePath(currentPath)) {
        dispatch(signOut())
      }
      return
    }

    if (!decodedUser) {
      clearAccessTokenCookie()
      if (isAuthenticated) {
        dispatch(signOut())
      }
      return
    }

    persistAccessTokenCookie(accessToken)

    const isSyncedUser = Boolean(user?.id) && user?.id === decodedUser.id

    if (!isSyncedUser || user?.role !== decodedUser.role) {
      dispatch(
        signIn({
          user: decodedUser,
          accessToken,
          refreshToken: refreshToken ?? undefined,
        }),
      )
    }

    if (isExcluded(currentPath)) {
      return
    }

    const rawRole = normalizeRole(decodedUser.role)
    const primaryRole: "student" | "tutor" | "admin" | "finance" | "schedule" | "customer" | "account" =
      rawRole === "tutor" ||
      rawRole === "admin" ||
      rawRole === "finance" ||
      rawRole === "schedule" ||
      rawRole === "customer" ||
      rawRole === "account"
        ? rawRole
        : "student"
    let targetPath = STUDENT_HOME_PATH
    switch (primaryRole) {
      case "tutor":
        targetPath = TUTOR_HOME_PATH
        break
      case "admin":
        targetPath = ADMIN_HOME_PATH
        break
      case "schedule":
        targetPath = SCHEDULE_HOME_PATH
        break
      case "customer":
        targetPath = CUSTOMER_HOME_PATH
        break
      case "finance":
        targetPath = FINANCE_HOME_PATH
        break
      case "account":
        targetPath = ACCOUNT_HOME_PATH
        break
      default:
        targetPath = STUDENT_HOME_PATH
    }

    if (currentPath === "/") {
      router.replace(targetPath)
      return
    }

    if (primaryRole === "admin") {
      if (!isAdminArea(currentPath)) {
        router.replace(ADMIN_HOME_PATH)
      }
      return
    }

    if (primaryRole === "schedule") {
      if (!isAdminArea(currentPath) || !isScheduleAllowedPath(currentPath)) {
        router.replace(SCHEDULE_HOME_PATH)
      }
      return
    }

    if (primaryRole === "finance") {
      if (!isAdminArea(currentPath) || !isFinanceAllowedPath(currentPath)) {
        const fallback = FINANCE_ALLOWED_ROUTES[0] ?? FINANCE_HOME_PATH
        router.replace(fallback)
      }
      return
    }

    if (primaryRole === "customer") {
      if (!isAdminArea(currentPath) || !isCustomerAllowedPath(currentPath)) {
        const fallback = CUSTOMER_ALLOWED_ROUTES[0] ?? CUSTOMER_HOME_PATH
        router.replace(fallback)
      }
      return
    }

    if (primaryRole === "account") {
      if (!isAdminArea(currentPath) || !isAccountAllowedPath(currentPath)) {
        const fallback = ACCOUNT_ALLOWED_ROUTES[0] ?? ACCOUNT_HOME_PATH
        router.replace(fallback)
      }
      return
    }

    if (primaryRole === "tutor") {
      if (isStudentArea(currentPath) && currentPath !== TUTOR_HOME_PATH) {
        router.replace(TUTOR_HOME_PATH)
      }
      return
    }

    if (isTutorArea(currentPath) && currentPath !== "/tutor" && currentPath !== STUDENT_HOME_PATH) {
      router.replace(STUDENT_HOME_PATH)
    }
  }, [
    accessToken,
    decodedUser,
    dispatch,
    isAuthenticated,
    pathname,
    refreshToken,
    router,
    user,
  ])
  useEffect(() => {
    const currentPath = pathname || (typeof window !== "undefined" ? window.location.pathname || "/" : "/")
    if (!isRedirectToLogin || Boolean(accessToken)) {
      return
    }
    if (isGuestKeycloakSafePath(currentPath)) {
      dispatch(clearRedirectFlag())
      return
    }
    if (typeof window === "undefined") {
      return
    }
    getKeycloakLoginUrl()
  }, [accessToken, dispatch, isRedirectToLogin, pathname])


  return <>{children}</>
}

export default AuthGuard
