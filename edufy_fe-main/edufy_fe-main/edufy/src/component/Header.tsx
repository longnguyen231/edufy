"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { usePathname, useRouter } from "next/navigation"
import { useQuery } from "@tanstack/react-query"
import {
  Menu,
  GraduationCap,
  User,
  Users,
  Phone,
  Info,
  LogIn,
  UserPlus,
  LogOut,
  MessageCircle,
  Bell,
  Loader2,
  AlertCircle,
  RotateCcw,
  CalendarClock,
  Heart,
  Receipt,
  EllipsisVertical,
  Newspaper,
  ClipboardPen,
  History,
  ChevronDown,
} from "lucide-react"

import { formatDistanceToNow } from "date-fns"
import { vi } from "date-fns/locale"

import { cn } from "../lib/utils"
import { Button } from "./ui/Button"
import { Sheet, SheetContent, SheetTrigger } from "./ui/Sheet"
import { getKeycloakLoginUrl } from "../lib/keycloak"
import { useAuth } from "../hook/useAuth"
import { signOut as signOutAction } from "../redux/slices/reduce"
import { extractServerMessage } from "../util/error"
import authService from "../service/auth"
import studentService from "../service/student"
import tutorService from "../service/tutor"
import { clearAccessTokenCookie } from "../util/auth-cookie"
import { useChat } from "../hook/useChat"
import {
  extractTimestamp,
  formatRelativeTime,
  useNotificationStream,
} from "../hook/useNotificationStream"
import ProfileAvatar from "./ProfileAvatar"
import { STUDENT_AVATAR_QUERY_KEY, TUTOR_AVATAR_QUERY_KEY } from "@/src/constant/queryKeys"

const baseNavigation = [
  { name: "Trang chủ", href: "/home", icon: GraduationCap },
  { name: "Danh sách gia sư", href: "/tutor", icon: Users },
  { name: "Tin tức", href: "/news", icon: Newspaper },
  { name: "Trở thành gia sư", href: "/tutor/apply", icon: UserPlus },
  { name: "Liên hệ", href: "/contact", icon: Phone },
  { name: "Về chúng tôi", href: "/about", icon: Info },
]

const tutorNavigation = [
  { name: "Trang chủ gia sư", href: "/tutor/home", icon: GraduationCap },
  { name: "Tin tức", href: "/news", icon: Newspaper },
  { name: "Liên hệ", href: "/contact", icon: Phone },
  { name: "Về chúng tôi", href: "/about", icon: Info },
]

const DEFAULT_SIGN_OUT_ERROR = "Đăng xuất thất bại. Vui lòng thử lại."

const PAYROLL_MENU_ITEMS = [
  {
    title: "Xem lương hiện tại",
    description: "Cập nhật thu nhập và chứng từ của kỳ mới nhất",
    href: "/tutor/payroll/list#payroll-current",
    icon: Receipt,
  },
  {
    title: "Làm đơn nhận lương",
    description: "Gửi yêu cầu chuyển khoản theo biểu mẫu chuẩn",
    href: "/tutor/payroll/request",
    icon: ClipboardPen,
  }
]

type NotificationPreview = {
  clientId: string
  title: string
  body: string
  sender: string
  avatar?: string
  initials: string
  url?: string
  timeLabel: string
  unread: boolean
}

const toNotificationText = (value?: string | null): string | undefined => {
  if (typeof value !== "string") {
    return undefined
  }
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : undefined
}

const getInitials = (value?: string): string => {
  if (!value) {
    return "E"
  }
  const parts = value
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
  if (parts.length === 0) {
    return "E"
  }
  return parts
    .map((part) => part.charAt(0)?.toUpperCase() ?? "")
    .join("")
    .slice(0, 2) || "E"
}

const normalizeUrl = (value?: string | null): string | undefined => {
  const text = toNotificationText(value)
  if (!text) {
    return undefined
  }
  return text
}

const Header = () => {
  const [isOpen, setIsOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [signOutError, setSignOutError] = useState<string | null>(null)
  const [isNotificationOpen, setIsNotificationOpen] = useState(false)
  const [isPayrollMenuOpen, setIsPayrollMenuOpen] = useState(false)
  const [isMobilePayrollMenuOpen, setIsMobilePayrollMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement | null>(null)
  const inboxRef = useRef<HTMLDivElement | null>(null)
  const notificationRef = useRef<HTMLDivElement | null>(null)
  const payrollMenuRef = useRef<HTMLDivElement | null>(null)

  const pathname = usePathname()
  const router = useRouter()
  const { isAuthenticated, user, refreshToken, dispatch } = useAuth()
  const {
    conversations,
    openConversation,
    isInboxOpen,
    toggleInbox,
    totalUnread,
    markConversationAsRead,
    isConversationListLoading,
    conversationListError,
    hasRequestedConversationList,
    refreshConversationList,
  } = useChat()
  const {
    notifications,
    hasUnseen,
    markAllAsSeen,
    markNotificationAsRead,
    deleteNotification,
    loadMore: loadMoreNotifications,
    hasNextPage: hasMoreNotifications,
    isFetchingNextPage: isLoadingMoreNotifications,
    isLoadingNotifications,
  } = useNotificationStream()
  const [openNotificationMenuId, setOpenNotificationMenuId] = useState<string | null>(null)
  const [openHeaderNotificationMenu, setOpenHeaderNotificationMenu] = useState(false)

  const isTutor = useMemo(() => {
    if (user?.role === "tutor") {
      return true
    }
    if (Array.isArray(user?.roles)) {
      return user.roles.some((role) => typeof role === "string" && role.toLowerCase().includes("tutor"))
    }
    return false
  }, [user])

  const isStudent = useMemo(() => {
    if (user?.role === "student") {
      return true
    }
    if (Array.isArray(user?.roles)) {
      return user.roles.some((role) => typeof role === "string" && role.toLowerCase().includes("student"))
    }
    return false
  }, [user])

  const navigationItems = useMemo(() => {
    if (isTutor) {
      const tutorNav = [...tutorNavigation]
      const sessionsLink = { name: "Buổi dạy của tôi", href: "/tutor/sessions", icon: CalendarClock }
      if (!tutorNav.some((item) => item.href === sessionsLink.href)) {
        tutorNav.splice(1, 0, sessionsLink)
      }
      return tutorNav
    }
    const baseNav = baseNavigation.filter((item) => {
      if (isStudent && item.href === "/tutor/apply") {
        return false
      }
      return true
    })
    if (isStudent) {
      const sessionsLink = { name: "Buổi học của tôi", href: "/sessions", icon: CalendarClock }
      if (!baseNav.some((item) => item.href === sessionsLink.href)) {
        baseNav.splice(1, 0, sessionsLink)
      }
    }
    return baseNav
  }, [isStudent, isTutor])

  const activeNavigationHref = useMemo(() => {
    let matchedHref = ""

    navigationItems.forEach((item) => {
      const href = item.href
      if (href === "/") {
        if (pathname === "/") {
          matchedHref = href
        }
        return
      }

      const isExactMatch = pathname === href
      const isNestedMatch = pathname.startsWith(`${href}/`)

      if ((isExactMatch || isNestedMatch) && href.length > matchedHref.length) {
        matchedHref = href
      }
    })

    return matchedHref
  }, [navigationItems, pathname])

  const displayName = useMemo(() => {
    if (!user) {
      return "Tài khoản của tôi"
    }
    return (
      user.name?.trim() ||
      user.username?.trim() ||
      user.email?.split("@")[0] ||
      "Tài khoản của tôi"
    )
  }, [user])

  const shouldFetchStudentAvatar = isAuthenticated && isStudent
  const { data: studentAvatarUrl } = useQuery<string | null>({
    queryKey: STUDENT_AVATAR_QUERY_KEY,
    queryFn: () => studentService.getStudentAvatar(),
    enabled: shouldFetchStudentAvatar,
    staleTime: 5 * 60 * 1000,
  })

  const shouldFetchTutorAvatar = isAuthenticated && isTutor
  const { data: tutorAvatarUrl } = useQuery<string | null>({
    queryKey: TUTOR_AVATAR_QUERY_KEY,
    queryFn: () => tutorService.getTutorAvatar(),
    enabled: shouldFetchTutorAvatar,
    staleTime: 5 * 60 * 1000,
  })

  const roleBasedAvatar = studentAvatarUrl ?? tutorAvatarUrl ?? null

  const secondaryLabel = useMemo(() => {
    if (!user) {
      return ""
    }
    return user.email || user.username || ""
  }, [user])

  const username = useMemo(() => {
    if (!user?.username) {
      return ""
    }
    return user.username.trim()
  }, [user])

  const avatarUrl = useMemo(() => {
    if (!user) {
      return null
    }
    if (roleBasedAvatar) {
      return roleBasedAvatar
    }
    const candidate =
      (user as { avatar?: string } | null)?.avatar ??
      (user as { avatarUrl?: string } | null)?.avatarUrl ??
      (user as { profilePicture?: string } | null)?.profilePicture ??
      (user as { picture?: string } | null)?.picture ??
      null
    if (typeof candidate !== "string") {
      return null
    }
    const trimmed = candidate.trim()
    return trimmed.length > 0 ? trimmed : null
  }, [roleBasedAvatar, user])

  const preparedNotifications = useMemo<NotificationPreview[]>(() => {
    return notifications.map((item) => {
      const title = toNotificationText(item.title) ?? "Thông báo mới"
      const body = toNotificationText(item.message) ?? "Bạn vừa nhận được một thông báo mới từ hệ thống."
      const sender = toNotificationText(item.usernameSender) ?? "Hệ thống Edufy"
      const avatar = toNotificationText(item.avatarSender)
      const url = normalizeUrl(item.url)
      const timestamp = extractTimestamp(item.createdAt) ?? item.receivedAt

      return {
        clientId: item.clientId,
        title,
        body,
        sender,
        avatar,
        url,
        initials: getInitials(sender || title),
        timeLabel: formatRelativeTime(timestamp),
        unread: !item.seen,
      }
    })
  }, [notifications])

  const notificationEmpty = preparedNotifications.length === 0
  const handleNotificationScroll = useCallback(
    (event: React.UIEvent<HTMLDivElement>) => {
      const target = event.currentTarget
      if (!hasMoreNotifications || isLoadingMoreNotifications) {
        return
      }
      const threshold = 32
      const reachedBottom = target.scrollTop + target.clientHeight >= target.scrollHeight - threshold
      if (reachedBottom) {
        loadMoreNotifications()
      }
    },
    [hasMoreNotifications, isLoadingMoreNotifications, loadMoreNotifications],
  )

  const iconButtonClass = cn(
    "relative flex h-11 w-11 items-center justify-center rounded-full bg-white/80 text-muted-foreground transition-all",
    "border border-border/50 shadow-sm shadow-black/5 backdrop-blur-sm hover:-translate-y-[2px] hover:border-primary/40 hover:bg-primary/10 hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
  )

  const profileHref = useMemo(() => {
    const id = (user as { id?: string } | null)?.id
    if (!id) {
      return isTutor ? "/tutor/profile" : "/profile"
    }
    return isTutor ? `/tutor/profile/${id}` : `/profile/${id}`
  }, [isTutor, user])

  useEffect(() => {
    if (!userMenuOpen) {
      return
    }
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [userMenuOpen])

  useEffect(() => {
    setUserMenuOpen(false)
    toggleInbox(false)
    setIsNotificationOpen(false)
  }, [pathname, toggleInbox])

  useEffect(() => {
    if (!userMenuOpen) {
      setSignOutError(null)
    }
  }, [userMenuOpen])

  useEffect(() => {
    if (!isInboxOpen) {
      return
    }
    const handleClickOutside = (event: MouseEvent) => {
      if (inboxRef.current && !inboxRef.current.contains(event.target as Node)) {
        toggleInbox(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [isInboxOpen, toggleInbox])

  useEffect(() => {
    if (!isNotificationOpen) {
      return
    }
    markAllAsSeen()
    const handleClickOutside = (event: MouseEvent) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setIsNotificationOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [isNotificationOpen, markAllAsSeen])

  const closeMenus = () => {
    setUserMenuOpen(false)
    setIsOpen(false)
    setSignOutError(null)
    toggleInbox(false)
    setIsNotificationOpen(false)
    setIsPayrollMenuOpen(false)
    setIsMobilePayrollMenuOpen(false)
  }

  const redirectToKeycloakLogin = () => {
    getKeycloakLoginUrl({ prompt: "login" })
  }

  const finalizeSignOut = () => {
    dispatch(signOutAction())
    clearAccessTokenCookie()
    closeMenus()
    redirectToKeycloakLogin()
  }

  useEffect(() => {
    if (!isPayrollMenuOpen) {
      return
    }
    const handleClickOutside = (event: MouseEvent) => {
      if (payrollMenuRef.current && !payrollMenuRef.current.contains(event.target as Node)) {
        setIsPayrollMenuOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [isPayrollMenuOpen])

  const togglePayrollMenu = () => {
    setUserMenuOpen(false)
    toggleInbox(false)
    setIsNotificationOpen(false)
    setIsPayrollMenuOpen((previous) => !previous)
  }

  const handlePayrollNavigation = () => {
    closeMenus()
  }

  useEffect(() => {
    if (!isOpen) {
      setIsMobilePayrollMenuOpen(false)
    }
  }, [isOpen])

  const handleSignOut = async () => {
    if (signingOut) {
      return
    }

    try {
      setSigningOut(true)
      setSignOutError(null)
      if (!refreshToken) {
        finalizeSignOut()
        return
      }
      await authService.logout(refreshToken)
      finalizeSignOut()
    } catch (error) {
      setSignOutError(extractServerMessage(error) || DEFAULT_SIGN_OUT_ERROR)
    } finally {
      setSigningOut(false)
    }
  }

  const handleLogin = () => {
    closeMenus()
    getKeycloakLoginUrl()
  }

  return (
    <nav className="sticky top-0 z-50 w-full bg-white/95 shadow-[0_12px_32px_rgba(249,115,22,0.08)] backdrop-blur">
      <div className="container mx-auto px-4">
        <div className="relative flex h-16 items-center justify-between gap-4">
          <Link href={isTutor ? "/tutor/home" : "/home"} className="flex items-center space-x-2 transition-colors hover:text-primary">
            <GraduationCap className="h-8 w-8 text-primary" />
            <span className="font-montserrat text-2xl font-black text-primary">Edufy</span>
          </Link>

          <div className="pointer-events-none absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 items-center gap-6 md:flex md:flex-nowrap">
            {navigationItems.map((item) => {
              const Icon = item.icon
              const isActive =
                item.href === "/"
                  ? pathname === item.href
                  : item.href === activeNavigationHref

              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={cn(
                    "pointer-events-auto flex items-center space-x-2 text-sm font-medium text-muted-foreground transition-colors hover:text-primary",
                    isActive && "text-primary",
                  )}
                >
                  <Icon className="h-4 w-4" />
                  <span className="whitespace-nowrap">{item.name}</span>
                </Link>
              )
            })}
          </div>

          <div className="hidden md:flex ml-auto items-center gap-3 pr-4 md:pl-52 lg:pl-72">
            {isAuthenticated && isTutor ? (
              <div className="relative" ref={payrollMenuRef}>
                <button
                  type="button"
                  onClick={togglePayrollMenu}
                  aria-expanded={isPayrollMenuOpen}
                  className="flex items-center gap-2 rounded-full border border-orange-200 bg-white px-4 py-2 text-sm font-semibold text-orange-600 shadow-sm transition hover:border-orange-300 hover:bg-orange-50 cursor-pointer"
                >
                  <span role="img" aria-hidden="true">💰</span>
                  Lương
                  <ChevronDown className={cn("h-4 w-4 transition", isPayrollMenuOpen ? "rotate-180" : "")} />
                </button>
                {isPayrollMenuOpen ? (
                  <div className="absolute right-0 z-50 mt-3 w-72 rounded-2xl border border-orange-100 bg-white/95 p-3 shadow-2xl shadow-orange-200/70 backdrop-blur">
                    <p className="px-2 text-xs font-semibold uppercase tracking-[0.3em] text-orange-400">Trung tâm lương</p>
                    <div className="mt-2 space-y-1">
                      {PAYROLL_MENU_ITEMS.map((item) => {
                        const ItemIcon = item.icon
                        return (
                          <Link
                            key={item.title}
                            href={item.href}
                            onClick={handlePayrollNavigation}
                            className="flex gap-3 rounded-xl px-3 py-2 text-left transition hover:bg-orange-50"
                          >
                            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-100 text-orange-600">
                              <ItemIcon className="h-5 w-5" />
                            </span>
                            <span className="space-y-0.5">
                              <span className="block text-sm font-semibold text-slate-900">{item.title}</span>
                              <span className="block text-xs text-slate-500">{item.description}</span>
                            </span>
                          </Link>
                        )
                      })}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}
            {isAuthenticated ? (
              <div className="flex items-center gap-3">
                <div className="relative" ref={inboxRef}>
                  <button
                    type="button"
                    onClick={() => {
                      setIsNotificationOpen(false)
                      setUserMenuOpen(false)
                      toggleInbox()
                    }}
                    className={cn(iconButtonClass, "cursor-pointer", isInboxOpen && "border-primary/60 bg-primary/5 text-primary")}
                    aria-haspopup="menu"
                    aria-expanded={isInboxOpen}
                    aria-controls="chat-inbox-menu"
                  >
                    <MessageCircle className="h-4 w-4" />
                    {totalUnread > 0 && (
                      <span className="absolute -top-1 -right-1 min-h-[18px] min-w-[18px] rounded-full bg-destructive px-1 text-[11px] font-semibold text-white">
                        {totalUnread > 99 ? "99+" : totalUnread}
                      </span>
                    )}
                  </button>
                  {isInboxOpen && (
                    <div
                      id="chat-inbox-menu"
                      className="absolute left-1/2 mt-3 w-80 max-h-96 -translate-x-1/2 overflow-hidden rounded-2xl border border-border/70 bg-white/95 shadow-2xl shadow-primary/20 backdrop-blur-md"
                    >
                      <div className="flex items-center justify-between border-b border-border/60 bg-gradient-to-r from-primary/10 via-white to-transparent px-4 py-3">
                        <p className="text-sm font-semibold text-foreground">Tin nhắn</p>
                        <button
                          type="button"
                          onClick={() => toggleInbox(false)}
                          className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                        >
                          Đóng
                        </button>
                      </div>
                      <div className="max-h-72 overflow-y-auto px-2 py-2 scrollbar-thin">
                        {conversationListError ? (
                          <div className="flex flex-col items-center justify-center gap-3 px-4 py-6 text-center text-xs text-muted-foreground">
                            <AlertCircle className="h-8 w-8 text-destructive" />
                            <p className="text-sm font-semibold text-destructive">{conversationListError}</p>
                            <button
                              type="button"
                              onClick={() => {
                                void refreshConversationList()
                              }}
                              disabled={isConversationListLoading}
                              className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary transition hover:bg-primary/20 disabled:cursor-not-allowed disabled:opacity-70"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              <span>Thử lại</span>
                            </button>
                          </div>
                        ) : !hasRequestedConversationList || isConversationListLoading ? (
                          <div className="flex flex-col items-center justify-center gap-2 px-4 py-6 text-center text-xs text-muted-foreground">
                            <Loader2 className="h-6 w-6 animate-spin text-primary" />
                            <p>Đang tải danh sách trò chuyện...</p>
                          </div>
                        ) : conversations.length === 0 ? (
                          <div className="flex flex-col items-center justify-center gap-2 px-4 py-6 text-center text-xs text-muted-foreground">
                            <MessageCircle className="h-8 w-8 text-muted-foreground/60" />
                            <p>Bạn chưa có cuộc trò chuyện nào.</p>
                          </div>
                        ) : (
                          conversations.map((conversation) => {
                            const lastMessage = conversation.messages[conversation.messages.length - 1]
                            const hasText = Boolean(lastMessage?.text && lastMessage.text.trim().length > 0)
                            const attachmentsCount = Array.isArray(lastMessage?.attachments)
                              ? lastMessage.attachments.filter((url) => Boolean(url)).length
                              : 0
                            const preview = hasText
                              ? lastMessage?.text?.slice(0, 60)
                              : attachmentsCount > 0
                                ? "Đã gửi hình ảnh"
                                : "Tin nhắn mới"
                            const timestamp = lastMessage?.timestamp
                            const parsedTimestamp = timestamp ? new Date(timestamp) : null
                            const timeLabel = parsedTimestamp && !Number.isNaN(parsedTimestamp.getTime())
                              ? formatDistanceToNow(parsedTimestamp, { addSuffix: true, locale: vi })
                              : "Vừa xong"
                            const peer = conversation.partner
                            const avatar = peer.avatar || undefined
                            const partnerInitials = (peer.displayName || peer.username)
                              .split(/\s+/)
                              .filter(Boolean)
                              .map((part) => part[0]?.toUpperCase())
                              .filter(Boolean)
                              .slice(0, 2)
                              .join("") || "E"
                            return (
                              <button
                                key={peer.username}
                                type="button"
                                onClick={() => {
                                  openConversation(peer)
                                  markConversationAsRead(peer.username)
                                  toggleInbox(false)
                                }}
                                className={cn(
                                  "flex w-full cursor-pointer items-center gap-3 rounded-2xl px-3 py-2 text-left transition",
                                  conversation.unreadCount > 0
                                    ? "bg-primary/10 shadow-sm"
                                    : "hover:bg-primary/10",
                                )}
                              >
                                <div className="relative h-10 w-10 overflow-hidden rounded-full border border-border/70 bg-slate-100">
                                  {avatar ? (
                                    <Image
                                      src={avatar}
                                      alt={`Ảnh đại diện ${peer.displayName || peer.username}`}
                                      fill
                                      className="object-cover"
                                      sizes="40px"
                                    />
                                  ) : (
                                    <div className="flex h-full w-full items-center justify-center text-sm font-semibold text-white">
                                      {partnerInitials}
                                    </div>
                                  )}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center justify-between gap-2">
                                    <p className="truncate text-sm font-semibold text-foreground">{peer.displayName || peer.username}</p>
                                    <span className="shrink-0 text-[11px] text-muted-foreground">{timeLabel}</span>
                                  </div>
                                  <p className="truncate text-xs text-muted-foreground">{preview}</p>
                                </div>
                                {conversation.unreadCount > 0 && (
                                  <span className="ml-2 rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold text-primary-foreground">
                                    {conversation.unreadCount > 99 ? "99+" : conversation.unreadCount}
                                  </span>
                                )}
                              </button>
                            )
                          })
                        )}
                      </div>
                    </div>
                  )}
                </div>
                <div className="relative" ref={notificationRef}>
                  <button
                    type="button"
                    onClick={() => {
                      toggleInbox(false)
                      setUserMenuOpen(false)
                      const nextState = !isNotificationOpen
                      setIsNotificationOpen(nextState)
                      if (nextState) {
                        markAllAsSeen()
                      }
                    }}
                    className={cn(
                      iconButtonClass,
                      "cursor-pointer",
                      (isNotificationOpen || hasUnseen) && "border-primary/60 bg-primary/5 text-primary",
                    )}
                    aria-haspopup="menu"
                    aria-expanded={isNotificationOpen}
                    aria-controls="notification-menu"
                  >
                    <Bell className="h-4 w-4" />
                    {hasUnseen && (
                      <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5 items-center justify-center">
                        <span className="absolute h-full w-full animate-ping rounded-full bg-primary/60" />
                        <span className="relative h-2 w-2 rounded-full bg-primary shadow" />
                      </span>
                    )}
                  </button>
                  {isNotificationOpen && (
                    <div
                      id="notification-menu"
                      className="absolute left-1/2 mt-3 w-80 max-h-96 -translate-x-1/2 overflow-hidden rounded-2xl border border-border/70 bg-white/95 shadow-2xl shadow-primary/20 backdrop-blur-md"
                    >
                      <div className="flex items-center justify-between border-b border-border/60 bg-gradient-to-r from-primary/10 via-white to-transparent px-4 py-3">
                        <p className="text-sm font-semibold text-foreground">Thông báo</p>
                        <div className="relative flex items-center gap-2">
                          {!notificationEmpty && (
                            <button
                              type="button"
                              onClick={() => setOpenHeaderNotificationMenu((prev) => !prev)}
                              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white text-muted-foreground shadow-md shadow-primary/10 ring-1 ring-border hover:bg-orange-50 hover:text-primary"
                              aria-label="Mở menu tác vụ thông báo"
                            >
                              <EllipsisVertical className="h-4 w-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setIsNotificationOpen(false)
                              setOpenHeaderNotificationMenu(false)
                              setOpenNotificationMenuId(null)
                            }}
                            className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                          >
                            Đóng
                          </button>
                          {openHeaderNotificationMenu && !notificationEmpty && (
                            <div className="absolute right-0 top-10 z-20 w-48 overflow-hidden rounded-xl border border-border bg-white shadow-lg">
                              <button
                                type="button"
                                className="flex w-full cursor-pointer items-center px-3 py-2 text-left text-sm hover:bg-orange-50"
                                onClick={async () => {
                                  await markAllAsSeen()
                                  setOpenHeaderNotificationMenu(false)
                                }}
                              >
                                Đánh dấu tất cả đã đọc
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                      <div
                        className="max-h-72 overflow-y-auto px-1 py-2 scrollbar-thin"
                        onScroll={handleNotificationScroll}
                      >
                        {isLoadingNotifications && notificationEmpty ? (
                          <div className="flex flex-col items-center justify-center gap-2 px-4 py-6 text-center text-xs text-muted-foreground">
                            <Loader2 className="h-6 w-6 animate-spin text-primary" />
                            <p>Đang tải thông báo...</p>
                          </div>
                        ) : notificationEmpty ? (
                          <div className="flex flex-col items-center justify-center gap-2 px-4 py-6 text-center text-xs text-muted-foreground">
                            <Bell className="mx-auto h-8 w-8 text-muted-foreground/60" />
                            <p>Bạn chưa có thông báo mới.</p>
                            <p className="text-[11px] text-muted-foreground/80">
                              Khi hệ thống gửi thông báo, bạn sẽ thấy nội dung tại đây.
                            </p>
                          </div>
                        ) : (
                          <>
                            <ul className="flex flex-col divide-y divide-border/50">
                              {preparedNotifications.map((item, index) => (
                                <li key={item.clientId} className="relative group/item">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      markNotificationAsRead(notifications[index])
                                      setIsNotificationOpen(false)
                                      if (item.url) {
                                        router.push(item.url)
                                      }
                                    }}
                                    className={cn(
                                      "group relative flex w-full cursor-pointer items-start gap-3 rounded-2xl px-4 py-3 text-left transition",
                                      "hover:bg-orange-50/70",
                                    )}
                                  >
                                    <span className="relative mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-border/60 bg-white text-sm font-semibold text-primary shadow-sm">
                                      {item.avatar ? (
                                        <Image
                                          src={item.avatar}
                                          alt={item.sender}
                                          fill
                                          sizes="44px"
                                          className="object-cover"
                                        />
                                      ) : (
                                        <span>{item.initials}</span>
                                      )}
                                    </span>
                                    <span className="min-w-0 flex-1">
                                      <div className="flex items-start justify-between gap-2">
                                        <span className="truncate text-sm font-semibold text-foreground">
                                          {item.sender}
                                        </span>
                                        <span className="shrink-0 text-[11px] text-muted-foreground/80">
                                          {item.timeLabel}
                                        </span>
                                      </div>
                                      <span className="mt-0.5 block text-sm font-semibold text-slate-900">
                                        {item.title}
                                      </span>
                                      <span className="mt-1 block text-xs text-muted-foreground">
                                        {item.body}
                                      </span>
                                    </span>
                                  </button>
                                  <div className="absolute right-3 top-3 opacity-0 transition-opacity group-hover/item:opacity-100">
                                    <button
                                      type="button"
                                      onClick={(event) => {
                                        event.stopPropagation()
                                        setOpenNotificationMenuId((prev) => (prev === item.clientId ? null : item.clientId))
                                      }}
                                      className="cursor-pointer rounded-full bg-white p-1 text-muted-foreground shadow-md shadow-primary/10 ring-1 ring-border hover:bg-orange-50 hover:text-primary"
                                      aria-label="Mở menu thông báo"
                                    >
                                      <span className="inline-flex h-5 w-5 items-center justify-center">
                                        <EllipsisVertical className="h-4 w-4" />
                                      </span>
                                    </button>
                                    {openNotificationMenuId === item.clientId && (
                                      <div className="absolute right-0 z-10 mt-2 w-44 overflow-hidden rounded-xl border border-border bg-white shadow-lg">
                                        <button
                                          type="button"
                                          className="flex w-full cursor-pointer items-center px-3 py-2 text-left text-sm hover:bg-orange-50"
                                          onClick={(event) => {
                                            event.stopPropagation()
                                            markNotificationAsRead(notifications[index])
                                            setOpenNotificationMenuId(null)
                                          }}
                                        >
                                          Đánh dấu đã đọc
                                        </button>
                                        <button
                                          type="button"
                                          className="flex w-full cursor-pointer items-center px-3 py-2 text-left text-sm text-rose-500 hover:bg-rose-50"
                                          onClick={(event) => {
                                            event.stopPropagation()
                                            deleteNotification(notifications[index])
                                            setOpenNotificationMenuId(null)
                                          }}
                                        >
                                          Xóa thông báo
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                </li>
                              ))}
                            </ul>
                            <div className="mt-3 px-4 pb-1 text-center">
                              {isLoadingMoreNotifications ? (
                                <div className="flex items-center justify-center gap-2 text-xs text-primary">
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                  <span>Đang tải thêm...</span>
                                </div>
                              ) : (
                                hasMoreNotifications && (
                                  <button
                                    type="button"
                                    onClick={loadMoreNotifications}
                                    className="text-xs font-semibold text-primary hover:underline"
                                  >
                                    Tải thêm
                                  </button>
                                )
                              )}
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </div>
                <div className="relative" ref={menuRef}>
                  <button
                    type="button"
                    className={cn(iconButtonClass, "cursor-pointer p-0", userMenuOpen && "border-primary/60 bg-primary/5 text-primary")}
                    onClick={() => {
                      setIsNotificationOpen(false)
                      toggleInbox(false)
                      setUserMenuOpen((prev) => !prev)
                    }}
                    aria-haspopup="menu"
                    aria-expanded={userMenuOpen}
                    aria-controls="account-menu-desktop"
                  >
                    <ProfileAvatar
                      name={displayName}
                      src={avatarUrl}
                      sizes="40px"
                      className="relative h-10 w-10 rounded-full border border-orange-300/70 bg-gradient-to-br from-orange-400 via-orange-500 to-rose-400 text-white"
                      fallbackClassName="text-sm font-semibold text-white"
                      imageClassName="object-cover"
                    />
                  </button>
                  {userMenuOpen && (
                    <div
                      id="account-menu-desktop"
                      className="absolute left-1/2 mt-3 w-72 -translate-x-1/2 rounded-2xl border border-border/70 bg-white/95 p-4 shadow-2xl shadow-primary/20 backdrop-blur-md"
                    >
                      <div className="mb-3 flex items-center gap-3 border-b border-border/60 pb-3">
                        <ProfileAvatar
                          name={displayName}
                          src={avatarUrl}
                          sizes="48px"
                          className="relative h-12 w-12 rounded-full border border-orange-300/70 bg-gradient-to-br from-orange-400 via-orange-500 to-rose-400 text-white"
                          fallbackClassName="text-base font-semibold text-white"
                          imageClassName="object-cover"
                        />
                        <div className="min-w-0 text-left">
                          <p className="truncate text-sm font-semibold text-foreground" title={displayName}>
                            {displayName}
                          </p>
                          {username && (
                            <p className="truncate text-xs text-muted-foreground" title={`@${username}`}>
                              {username}
                            </p>
                          )}
                          {secondaryLabel && secondaryLabel !== username && (
                            <p className="truncate text-xs text-muted-foreground" title={secondaryLabel}>
                              {secondaryLabel}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="space-y-1.5 text-left">
                        {username && (
                          <div className="flex items-center gap-2 rounded-xl border border-border/70 bg-slate-50 px-3 py-2 text-sm font-semibold text-foreground">
                            <User className="h-4 w-4 text-primary" />
                            {username}
                          </div>
                        )}
                        <Button
                          variant="ghost"
                          className="w-full justify-start gap-2 rounded-xl px-3 py-2 text-sm hover:bg-primary/10 hover:text-primary"
                          asChild
                        >
                          <Link href={profileHref} onClick={closeMenus}>
                            <User className="h-4 w-4" />
                            Hồ sơ của tôi
                          </Link>
                        </Button>
                        {isStudent ? (
                          <>
                            <Button
                              variant="ghost"
                              className="w-full justify-start gap-2 rounded-xl px-3 py-2 text-sm hover:bg-rose-50 hover:text-rose-500"
                              asChild
                            >
                              <Link href="/tutor/favourites" onClick={closeMenus}>
                                <Heart className="h-4 w-4" />
                                Gia sư yêu thích
                              </Link>
                            </Button>
                            <Button
                              variant="ghost"
                              className="w-full justify-start gap-2 rounded-xl px-3 py-2 text-sm hover:bg-primary/10 hover:text-primary"
                              asChild
                            >
                              <Link href="/orders" onClick={closeMenus}>
                                <Receipt className="h-4 w-4" />
                                Đơn hàng của tôi
                              </Link>
                            </Button>
                            <Button
                              variant="ghost"
                              className="w-full justify-start gap-2 rounded-xl px-3 py-2 text-sm hover:bg-primary/10 hover:text-primary"
                              asChild
                            >
                              <Link href="/refunds/create" onClick={closeMenus}>
                                <RotateCcw className="h-4 w-4" />
                                Làm đơn hoàn tiền
                              </Link>
                            </Button>
                            <Button
                              variant="ghost"
                              className="w-full justify-start gap-2 rounded-xl px-3 py-2 text-sm hover:bg-primary/10 hover:text-primary"
                              asChild
                            >
                              <Link href="/refunds" onClick={closeMenus}>
                                <Receipt className="h-4 w-4" />
                                Lịch sử hoàn tiền
                              </Link>
                            </Button>
                          </>
                        ) : null}
                        <Button
                          variant="ghost"
                          className="w-full justify-start gap-2 rounded-xl px-3 py-2 text-sm text-destructive hover:bg-destructive/10 hover:text-destructive cursor-pointer"
                          onClick={handleSignOut}
                          disabled={signingOut}
                        >
                          <LogOut className="h-4 w-4" />
                          {signingOut ? "Đang đăng xuất..." : "Đăng xuất"}
                        </Button>
                        {signOutError && (
                          <p className="text-xs text-destructive">{signOutError}</p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  className="cursor-pointer bg-transparent text-primary hover:bg-primary/10"
                  onClick={handleLogin}
                >
                  <LogIn className="h-4 w-4" />
                  Đăng nhập
                </Button>
                <Button
                  size="sm"
                  className="cursor-pointer bg-primary text-primary-foreground shadow-sm hover:bg-primary/90"
                  asChild
                >
                  <Link href="/register">
                    <UserPlus className="h-4 w-4" />
                    Đăng ký
                  </Link>
                </Button>
              </div>
            )}
          </div>

          <Sheet open={isOpen} onOpenChange={setIsOpen}>
            <SheetTrigger asChild className="md:hidden">
              <Button
                variant="ghost"
                size="sm"
                className="ml-auto text-primary hover:bg-primary/10"
              >
                <Menu className="h-5 w-5" />
                <span className="sr-only">Mở menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[300px] sm:w-[400px]">
              <div className="mt-8 flex flex-col space-y-4">
                {navigationItems.map((item) => {
                  const Icon = item.icon
                  const isActive =
                    item.href === "/" ? pathname === item.href : pathname.startsWith(item.href)
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      onClick={closeMenus}
                      className={cn(
                        "flex items-center space-x-3 rounded-md px-3 py-2 text-lg font-medium text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary",
                        isActive && "bg-primary/10 text-primary",
                      )}
                    >
                      <Icon className="h-5 w-5" />
                      <span>{item.name}</span>
                    </Link>
                  )
                })}
                {isAuthenticated ? (
                  <div className="space-y-4 border-t pt-4">
                    <div className="flex items-center gap-3 rounded-xl border border-border/60 bg-white/80 px-3 py-2">
                      <ProfileAvatar
                        name={displayName}
                        src={avatarUrl}
                        sizes="48px"
                        className="h-12 w-12 rounded-full bg-gradient-to-br from-primary to-orange-400 text-base font-semibold text-white shadow-sm"
                        fallbackClassName="text-base font-semibold text-white"
                        imageClassName="object-cover"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">{displayName}</p>
                        {secondaryLabel && (
                          <p className="truncate text-xs text-muted-foreground">{secondaryLabel}</p>
                        )}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Button
                        variant="ghost"
                        className="w-full justify-start gap-2 hover:bg-primary/10 hover:text-primary"
                        asChild
                      >
                        <Link href={profileHref} onClick={closeMenus}>
                          <User className="h-4 w-4" />
                          Hồ sơ của tôi
                        </Link>
                      </Button>
                      {isTutor ? (
                        <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3">
                          <button
                            type="button"
                            onClick={() => setIsMobilePayrollMenuOpen((prev) => !prev)}
                            className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-semibold text-slate-800"
                            aria-expanded={isMobilePayrollMenuOpen}
                          >
                            <span>
                              <span role="img" aria-hidden="true" className="mr-2">
                                💰
                              </span>
                              Lương
                            </span>
                            <ChevronDown
                              className={cn(
                                "h-4 w-4 transition",
                                isMobilePayrollMenuOpen ? "rotate-180" : "",
                              )}
                            />
                          </button>
                          {isMobilePayrollMenuOpen ? (
                            <div className="mt-2 space-y-1">
                              {PAYROLL_MENU_ITEMS.map((item) => {
                                const ItemIcon = item.icon
                                return (
                                  <Link
                                    key={item.title}
                                    href={item.href}
                                    onClick={handlePayrollNavigation}
                                    className="flex gap-3 rounded-xl px-3 py-2 text-left transition hover:bg-white"
                                  >
                                    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-100 text-orange-600">
                                      <ItemIcon className="h-5 w-5" />
                                    </span>
                                    <span>
                                      <span className="block text-sm font-semibold text-slate-900">{item.title}</span>
                                      <span className="block text-xs text-slate-500">{item.description}</span>
                                    </span>
                                  </Link>
                                )
                              })}
                            </div>
                          ) : null}
                        </div>
                      ) : null}
                      {isStudent ? (
                        <>
                          <Button
                            variant="ghost"
                            className="w-full justify-start gap-2 hover:bg-rose-50 hover:text-rose-500"
                            asChild
                          >
                            <Link href="/tutor/favourites" onClick={closeMenus}>
                              <Heart className="h-4 w-4" />
                              Gia sư yêu thích
                            </Link>
                          </Button>
                          <Button
                            variant="ghost"
                            className="w-full justify-start gap-2 hover:bg-primary/10 hover:text-primary"
                            asChild
                          >
                            <Link href="/orders" onClick={closeMenus}>
                              <Receipt className="h-4 w-4" />
                              Đơn hàng của tôi
                            </Link>
                          </Button>
                          <Button
                            variant="ghost"
                            className="w-full justify-start gap-2 hover:bg-primary/10 hover:text-primary"
                            asChild
                          >
                            <Link href="/refunds/create" onClick={closeMenus}>
                              <RotateCcw className="h-4 w-4" />
                              Làm đơn hoàn tiền
                            </Link>
                          </Button>
                          <Button
                            variant="ghost"
                            className="w-full justify-start gap-2 hover:bg-primary/10 hover:text-primary"
                            asChild
                          >
                            <Link href="/refunds" onClick={closeMenus}>
                              <Receipt className="h-4 w-4" />
                              Lịch sử hoàn tiền
                            </Link>
                          </Button>
                        </>
                      ) : null}
                      <Button
                        variant="ghost"
                        className="w-full justify-start gap-2 text-destructive hover:bg-destructive/10 hover:text-destructive cursor-pointer"
                        onClick={handleSignOut}
                        disabled={signingOut}
                      >
                        <LogOut className="h-4 w-4" />
                        {signingOut ? "Đang đăng xuất..." : "Đăng xuất"}
                      </Button>
                      {signOutError && (
                        <p className="text-xs text-destructive">{signOutError}</p>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2 border-t pt-4">
                    <Button
                      variant="ghost"
                      className="w-full justify-start bg-transparent text-muted-foreground hover:bg-primary/10 hover:text-primary"
                      onClick={handleLogin}
                    >
                      <LogIn className="h-4 w-4" />
                      Đăng nhập
                    </Button>
                    <Button
                      className="w-full justify-start bg-primary text-primary-foreground hover:bg-primary/90"
                      asChild
                    >
                      <Link href="/register" onClick={closeMenus}>
                        <UserPlus className="h-4 w-4" />
                        Đăng ký
                      </Link>
                    </Button>
                  </div>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </nav>
  )
}

export default Header
