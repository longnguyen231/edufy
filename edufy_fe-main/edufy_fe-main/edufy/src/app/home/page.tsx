"use client";

import {
  ArrowRight,
  BookOpen,
  CheckCircle,
  Clock,
  Heart,
  MessageCircle,
  Search,
  Sparkles,
  Star,
  Users,
} from "lucide-react"
import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { toast } from "sonner"

import ProfileAvatar from "@/src/component/ProfileAvatar"
import { Button } from "@/src/component/ui/Button"
import { Card, CardContent } from "@/src/component/ui/Card"
import tutorService from "@/src/service/tutor"
import type { TopTutor } from "@/src/type/tutor"
import { useAuth } from "@/src/hook/useAuth"
import StudentNeedsModal from "@/src/component/student/StudentNeedsModal"

const highlightStats = [
  {
    icon: Users,
    label: "Gia sư hoạt động",
    value: "1.2K+",
  },
  {
    icon: BookOpen,
    label: "Môn học đa dạng",
    value: "65+",
  },
  {
    icon: Star,
    label: "Đánh giá trung bình",
    value: "4.9/5",
  },
]

const featureCards = [
  {
    icon: Sparkles,
    title: "Lộ trình cá nhân hóa",
    description:
      "Phân tích năng lực và thiết kế chương trình riêng cho từng học viên với sự đồng hành của gia sư.",
  },
  {
    icon: CheckCircle,
    title: "Kiểm duyệt nghiêm ngặt",
    description:
      "Mỗi gia sư được sàng lọc qua 3 vòng phỏng vấn và kiểm tra hồ sơ đảm bảo độ tin cậy tuyệt đối.",
  },
  {
    icon: Clock,
    title: "Lịch học linh hoạt",
    description:
      "Chủ động chọn khung giờ, hình thức học trực tuyến hoặc trực tiếp phù hợp với lịch trình của bạn.",
  },
  {
    icon: MessageCircle,
    title: "Hỗ trợ 24/7",
    description:
      "Đội ngũ tư vấn viên luôn sẵn sàng giải đáp và hỗ trợ trong suốt quá trình học tập của bạn.",
  },
]

const MAX_TOP_TUTORS = 5
const MAX_TOP_FAVOURITE_TUTORS = 6
const buildNeedsStorageKey = (user?: { id?: string; email?: string | null }) => {
  if (user?.id) return `edufy-student-needs-${user.id}`
  if (user?.email) return `edufy-student-needs-${user.email}`
  return null
}

const buildTutorDisplayName = (tutor: TopTutor) => {
  const first = tutor.firstName?.trim() ?? ""
  const last = tutor.lastName?.trim() ?? ""
  const fullName = `${first} ${last}`.trim()
  if (fullName.length > 0) {
    return fullName
  }
  if (tutor.username?.trim()) {
    return tutor.username.trim()
  }
  if (tutor.email?.trim()) {
    return tutor.email.trim()
  }
  return "Gia sư Edufy"
}

const formatStudentCount = (value: number | null | undefined) => {
  if (typeof value === "number" && value >= 0) {
    if (value === 0) {
      return "Chưa có học viên chính thức"
    }
    return `${value} học viên đang theo học`
  }
  return "Đang cập nhật số liệu"
}

const formatFavouriteCount = (value: number | null | undefined) => {
  if (typeof value === "number" && value >= 0) {
    if (value === 0) {
      return "Vừa được học viên yêu thích"
    }
    if (value === 1) {
      return "1 lượt yêu thích"
    }
    return `${value} lượt yêu thích`
  }
  return "Đang cập nhật lượt yêu thích"
}

const HomePage = () => {
  const { user, isAuthenticated } = useAuth()
  const [showNeedsModal, setShowNeedsModal] = useState(false)

  const needsStorageKey = useMemo(() => buildNeedsStorageKey(user ?? undefined), [user])
  const isStudent = (user?.role ?? "").toLowerCase() === "student"

  useEffect(() => {
    if (!isAuthenticated || !isStudent || !needsStorageKey) return
    if (typeof window === "undefined") return
    try {
      const stored = window.localStorage.getItem(needsStorageKey)
      if (!stored) {
        setShowNeedsModal(true)
      }
    } catch (error) {
      console.error("Không thể đọc nhu cầu học tập đã lưu:", error)
    }
  }, [isAuthenticated, isStudent, needsStorageKey])

  const markNeedsCaptured = (payload: { gradeId: string; subjectIds: string[]; skipped?: boolean }) => {
    if (!needsStorageKey || typeof window === "undefined") return
    try {
      const stored = { ...payload, savedAt: new Date().toISOString() }
      window.localStorage.setItem(needsStorageKey, JSON.stringify(stored))
    } catch (error) {
      console.error("Không thể lưu nhu cầu học tập:", error)
    }
  }

  const handleSkipNeeds = () => {
    markNeedsCaptured({ gradeId: "", subjectIds: [], skipped: true })
    setShowNeedsModal(false)
  }

  const handleSaveNeeds = (payload: { gradeIds: string[]; subjectIds: string[] }) => {
    markNeedsCaptured({
      gradeId: payload.gradeIds[0] ?? "",
      subjectIds: payload.subjectIds,
      skipped: false,
    })
    setShowNeedsModal(false)
    toast.success("Đã ghi nhận nhu cầu học tập của bạn.")
  }

  const {
    data: topTutorData,
    isLoading: isTopTutorLoading,
    isError: isTopTutorError,
    error: topTutorError,
    refetch: refetchTopTutors,
  } = useQuery<TopTutor[]>({
    queryKey: ["home-top-tutors"],
    queryFn: () => tutorService.getTopTutors(),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  })

  const {
    data: topFavouriteTutorData,
    isLoading: isTopFavouriteTutorLoading,
    isError: isTopFavouriteTutorError,
    error: topFavouriteTutorError,
    refetch: refetchTopFavouriteTutors,
  } = useQuery<TopTutor[]>({
    queryKey: ["home-top-favourite-tutors"],
    queryFn: () => tutorService.getTopFavouriteTutors(),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  })

  const resolvedTopTutors = useMemo(() => {
    const list = topTutorData ?? []
    return list.slice(0, MAX_TOP_TUTORS)
  }, [topTutorData])

  const resolvedTopFavouriteTutors = useMemo(() => {
    const list = topFavouriteTutorData ?? []
    return list.slice(0, MAX_TOP_FAVOURITE_TUTORS)
  }, [topFavouriteTutorData])

  const renderTopTutorGrid = () => {
    if (isTopTutorLoading) {
      return (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: Math.min(4, MAX_TOP_TUTORS) }).map((_, index) => (
            <div
              key={`top-tutor-skeleton-${index}`}
              className="flex animate-pulse flex-col gap-4 rounded-2xl border border-dashed border-orange-200/60 bg-white/60 p-6 shadow-inner"
            >
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-2xl bg-orange-100" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-28 rounded-full bg-orange-100" />
                  <div className="h-3 w-20 rounded-full bg-orange-50" />
                </div>
              </div>
              <div className="space-y-3">
                <div className="h-3 w-full rounded-full bg-orange-50" />
                <div className="h-3 w-3/4 rounded-full bg-orange-50" />
                <div className="flex gap-2">
                  <div className="h-6 w-16 rounded-full bg-orange-100" />
                  <div className="h-6 w-16 rounded-full bg-orange-100" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )
    }

    if (isTopTutorError) {
      return (
        <div className="space-y-4">
          <div className="rounded-2xl border border-red-100 bg-red-50/80 p-6 text-sm text-red-700">
            <p className="font-semibold">Không thể tải danh sách gia sư.</p>
            <p className="mt-1 text-red-600">
              {topTutorError?.message || "Vui lòng kiểm tra kết nối và thử lại."}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            className="w-full border-red-200 text-red-600 hover:border-red-300 hover:bg-red-50 sm:w-auto"
            onClick={() => refetchTopTutors()}
          >
            Thử lại ngay
          </Button>
        </div>
      )
    }

    if (resolvedTopTutors.length === 0) {
      return (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white/80 p-8 text-center text-sm text-slate-600">
          Chưa có dữ liệu gia sư nổi bật. Vui lòng quay lại sau.
        </div>
      )
    }

    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {resolvedTopTutors.map((tutor, index) => {
          const displayName = buildTutorDisplayName(tutor)
          const subjects = tutor.subjects ?? []
          const visibleSubjects = subjects.slice(0, 3)
          const hiddenSubjectCount = Math.max(subjects.length - visibleSubjects.length, 0)
          const description = tutor.description?.trim() || "Gia sư đang cập nhật mô tả chi tiết."

          return (
            <Link
                key={tutor.id}
                href={`/tutor/${tutor.id}`}
                className="group flex h-full flex-col gap-4 rounded-2xl border border-primary/10 bg-white/90 p-6 shadow-lg shadow-orange-100/60 transition-all hover:-translate-y-1 hover:border-primary/40 hover:shadow-xl"
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
                    {`Top ${index + 1}`}
                  </div>
                  <ProfileAvatar
                    name={displayName}
                    src={tutor.avatar}
                    className="h-12 w-12 shrink-0"
                    imageClassName="rounded-full"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-base font-semibold text-slate-900">{displayName}</p>
                    {tutor.username && (
                      <p className="truncate text-xs text-slate-500">@{tutor.username}</p>
                    )}
                  </div>
                </div>

                <p className="line-clamp-2 text-sm text-slate-600">{description}</p>

                <div className="flex flex-wrap gap-2">
                  {visibleSubjects.map((subject) => (
                    <span
                      key={`${tutor.id}-${subject.id}`}
                      className="rounded-full bg-primary/5 px-3 py-1 text-xs font-medium text-primary"
                    >
                      {subject.name}
                    </span>
                  ))}
                  {hiddenSubjectCount > 0 && (
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-500">
                      +{hiddenSubjectCount}
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between text-sm text-slate-500">
                  <span>{formatStudentCount(tutor.studentCount)}</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-primary">
                    Xem hồ sơ
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            )
          })}
      </div>
    )
  }

  const renderFavouriteTutorShowcase = () => {
    if (isTopFavouriteTutorLoading) {
      return (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: Math.min(4, MAX_TOP_FAVOURITE_TUTORS) }).map((_, index) => (
            <div
              key={`top-favourite-skeleton-${index}`}
              className="flex animate-pulse flex-col gap-4 rounded-2xl border border-dashed border-rose-200/60 bg-white/60 p-6 shadow-inner"
            >
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-2xl bg-rose-100" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-28 rounded-full bg-rose-100" />
                  <div className="h-3 w-20 rounded-full bg-rose-50" />
                </div>
              </div>
              <div className="space-y-3">
                <div className="h-3 w-full rounded-full bg-rose-50" />
                <div className="h-3 w-3/4 rounded-full bg-rose-50" />
                <div className="flex gap-2">
                  <div className="h-6 w-16 rounded-full bg-rose-100" />
                  <div className="h-6 w-16 rounded-full bg-rose-100" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )
    }

    if (isTopFavouriteTutorError) {
      return (
        <div className="space-y-4">
          <div className="rounded-2xl border border-rose-100 bg-rose-50/80 p-6 text-sm text-rose-700">
            <p className="font-semibold">Không thể tải danh sách gia sư được yêu thích nhất.</p>
            <p className="mt-1 text-rose-600">
              {topFavouriteTutorError?.message || "Vui lòng kiểm tra kết nối và thử lại."}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            className="w-full border-rose-200 text-rose-600 hover:border-rose-300 hover:bg-rose-50 sm:w-auto"
            onClick={() => refetchTopFavouriteTutors()}
          >
            Tải lại danh sách
          </Button>
        </div>
      )
    }

    if (resolvedTopFavouriteTutors.length === 0) {
      return (
        <div className="rounded-2xl border border-dashed border-rose-200 bg-white/80 p-8 text-center text-sm text-slate-600">
          Đang ghi nhận dữ liệu yêu thích từ học viên. Vui lòng quay lại sau.
        </div>
      )
    }

    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {resolvedTopFavouriteTutors.map((tutor, index) => {
          const displayName = buildTutorDisplayName(tutor)
          const subjects = tutor.subjects ?? []
          const visibleSubjects = subjects.slice(0, 3)
          const hiddenSubjectCount = Math.max(subjects.length - visibleSubjects.length, 0)
          const description = tutor.description?.trim() || "Gia sư đang cập nhật mô tả chi tiết."

          return (
            <Link
              key={`favourite-tutor-${tutor.id}`}
              href={`/tutor/${tutor.id}`}
              className="group flex h-full flex-col gap-4 rounded-2xl border border-rose-200/60 bg-white/90 p-6 shadow-lg shadow-rose-100/60 transition-all hover:-translate-y-1 hover:border-rose-400 hover:shadow-xl"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-xs font-semibold uppercase tracking-[0.2em] text-rose-600">
                  {`Top ${index + 1}`}
                </div>
                <ProfileAvatar
                  name={displayName}
                  src={tutor.avatar}
                  className="h-12 w-12 shrink-0"
                  imageClassName="rounded-full"
                />
                <div className="min-w-0">
                  <p className="truncate text-base font-semibold text-slate-900">{displayName}</p>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    {tutor.username && <span className="truncate">@{tutor.username}</span>}
                    <span className="inline-flex items-center gap-1 text-rose-600">
                      <Heart className="h-3.5 w-3.5 fill-current" />
                      {formatFavouriteCount(tutor.favouriteCount)}
                    </span>
                  </div>
                </div>
              </div>

              <p className="line-clamp-2 text-sm text-slate-600">{description}</p>

              <div className="flex flex-wrap gap-2">
                {visibleSubjects.map((subject) => (
                  <span
                    key={`favourite-${tutor.id}-${subject.id}`}
                    className="rounded-full bg-rose-50 px-3 py-1 text-xs font-medium text-rose-700"
                  >
                    {subject.name}
                  </span>
                ))}
                {hiddenSubjectCount > 0 && (
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-500">
                    +{hiddenSubjectCount}
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between text-sm text-slate-500">
                <span>{formatStudentCount(tutor.studentCount)}</span>
                <span className="inline-flex items-center gap-1 font-semibold text-rose-600">
                  Xem hồ sơ
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
            </Link>
          )
        })}
      </div>
    )
  }

  return (
    <div className="space-y-24 pb-24">
      <section className="relative overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: "url('/images/education-hero-bg.jpg')" }}
        />
        <div className="absolute inset-0 bg-gradient-to-br from-black/80 via-black/55 to-primary/70" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(249,115,22,0.25),transparent_55%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_right,rgba(251,146,60,0.25),transparent_60%)]" />

        <div className="relative container mx-auto px-4 py-24 lg:py-32">
          <div className="grid gap-16 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
            <div className="space-y-10 text-white">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-4 py-2 text-sm font-medium text-white shadow-lg shadow-black/30 backdrop-blur">
                <Sparkles className="h-4 w-4" />
                Giải pháp gia sư toàn diện
              </div>

              <div className="space-y-6">
                <h1 className="text-4xl font-extrabold leading-tight text-white drop-shadow-2xl sm:text-5xl lg:text-6xl">
                  Cất cánh thành công cùng
                  <span className="bg-gradient-to-r from-orange-200 via-amber-100 to-white bg-clip-text text-transparent">
                    {" "}Edufy
                  </span>
                </h1>
                <p className="max-w-xl text-lg text-white/90 sm:text-xl">
                  Từ tìm kiếm gia sư đến quản lý buổi học, Edufy mang đến trải nghiệm học tập mượt mà, truyền cảm hứng và tràn đầy năng lượng.
                </p>
              </div>

              <div className="flex flex-col gap-4 sm:flex-row">
                <Link href="/tutor">
                  <Button size="lg" className="bg-primary text-primary-foreground shadow-lg shadow-primary/40 transition-transform hover:scale-[1.02] cursor-pointer">
                    <Search className="mr-2 h-5 w-5" />
                    Tìm gia sư ngay
                  </Button>
                </Link>
                {/* <Link href="/apply/register">
                  <Button
                    variant="outline"
                    size="lg"
                    className="gap-2 border-white/40 !bg-transparent text-white shadow-sm transition-colors hover:border-white hover:!bg-white/15 hover:!text-white cursor-pointer"
                  >
                    Trở thành gia sư
                    <ArrowRight className="h-5 w-5" />
                  </Button>
                </Link> */}
              </div>

              <div className="grid gap-6 sm:grid-cols-3">
                {highlightStats.map((stat) => {
                  const Icon = stat.icon
                  return (
                    <div
                      key={stat.label}
                      className="rounded-2xl border border-white/20 bg-white/10 p-6 text-center text-white shadow-lg shadow-black/30 backdrop-blur-xl transition-transform hover:-translate-y-1 hover:shadow-black/40 cursor-pointer"
                    >
                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white/15 text-white">
                        <Icon className="h-6 w-6" />
                      </div>
                      <p className="mt-4 text-2xl font-bold">{stat.value}</p>
                      <p className="text-sm font-medium text-white/70">{stat.label}</p>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="relative">
              <div className="absolute inset-0 -rotate-6 rounded-3xl bg-gradient-to-br from-white/20 via-transparent to-orange-200/40 blur-2xl" />
              <Card className="relative overflow-hidden border-none bg-white/90 p-8 shadow-2xl backdrop-blur">
                <CardContent className="space-y-8 p-0">
                  <div className="space-y-3">
                    <p className="text-sm font-semibold uppercase tracking-[0.3em] text-primary/80">
                      Tài khoản học viên
                    </p>
                    <h2 className="text-2xl font-semibold text-slate-900">Tự động ghép đôi với gia sư lý tưởng</h2>
                    <p className="text-sm text-muted-foreground">
                      Dựa trên mục tiêu, phong cách học và thời gian rảnh của bạn, hệ thống của chúng tôi đề xuất gia sư phù hợp chỉ trong vài phút.
                    </p>
                  </div>

                  <div className="grid gap-4">
                    {[
                      "Nhắc lịch học thông minh",
                      "Theo dõi tiến độ chi tiết",
                      "Báo cáo gửi phụ huynh hằng tuần",
                    ].map((item) => (
                      <div key={item} className="flex items-center gap-3">
                        <CheckCircle className="h-5 w-5 text-primary" />
                        <span className="text-sm font-medium text-slate-600">{item}</span>
                      </div>
                    ))}
                  </div>

                  
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      <section className="container mx-auto px-4">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold text-slate-900 sm:text-4xl">
            Tại sao hàng ngàn gia đình tin tưởng <span className="text-primary">Edufy</span>
          </h2>
          <p className="mt-4 text-base text-slate-600">
            Chúng tôi kết hợp công nghệ hiện đại cùng đội ngũ gia sư tận tâm để mang tới trải nghiệm học tập tinh gọn, hiệu quả và đầy cảm hứng.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {featureCards.map((feature) => {
            const Icon = feature.icon
            return (
              <Card
                key={feature.title}
                className="group h-full border-primary/10 bg-white/95 p-6 shadow-lg shadow-orange-100 transition-all hover:-translate-y-1 hover:shadow-xl cursor-pointer"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-white">
                  <Icon className="h-6 w-6" />
                </div>
                <CardContent className="mt-6 space-y-4 p-0">
                  <h3 className="text-lg font-semibold text-slate-900">{feature.title}</h3>
                  <p className="text-sm leading-relaxed text-slate-600">{feature.description}</p>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </section>

      <section className="container mx-auto px-4">
        <div className="flex flex-col gap-4 rounded-3xl border border-primary/10 bg-gradient-to-br from-orange-50 via-white to-orange-100/80 p-8 shadow-lg">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-2">
              <p className="text-sm font-semibold uppercase tracking-[0.3em] text-primary">
                Gia sư nổi bật
              </p>
              <h2 className="text-3xl font-bold text-slate-900 sm:text-4xl">Top gia sư truyền cảm hứng</h2>
              <p className="text-base text-slate-600">
                Danh sách được cập nhật theo tín nhiệm học viên, giúp bạn nhanh chóng chọn người đồng hành phù hợp cho mọi mục tiêu học tập.
              </p>
            </div>
            <Link href="/tutor" className="inline-flex">
              <Button variant="outline" className="gap-2 border-primary/30 bg-white text-primary hover:border-primary/60">
                Xem toàn bộ gia sư
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>

          <Card className="border-primary/15 bg-white/95 shadow-xl">
            <CardContent className="p-4 sm:p-6">
              {renderTopTutorGrid()}
            </CardContent>
          </Card>
        </div>
      </section>

      <section className="container mx-auto px-4">
        <div className="flex flex-col gap-4 rounded-3xl border border-rose-100 bg-gradient-to-br from-rose-50 via-white to-rose-100/60 p-8 shadow-lg">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-2">
              <p className="text-sm font-semibold uppercase tracking-[0.3em] text-rose-600">
                Gia sư được yêu thích
              </p>
              <h2 className="text-3xl font-bold text-slate-900 sm:text-4xl">Top gia sư được học viên bình chọn</h2>
              <p className="text-base text-slate-600">
                Danh sách dựa trên lượt yêu thích thật của học viên, giúp bạn nhanh chóng tìm được người đồng hành đầy cảm hứng và phù hợp nhất.
              </p>
            </div>
            <Link href="/tutor" className="inline-flex">
              <Button variant="outline" className="gap-2 border-rose-200 bg-white text-rose-600 hover:border-rose-400">
                Khám phá thêm gia sư
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>

          <Card className="border-rose-100/70 bg-white/95 shadow-xl shadow-rose-100">
            <CardContent className="p-4 sm:p-6">
              {renderFavouriteTutorShowcase()}
            </CardContent>
          </Card>
        </div>
      </section>

      {isStudent ? (
        <StudentNeedsModal
          isOpen={showNeedsModal}
          onSkip={handleSkipNeeds}
          onSave={handleSaveNeeds}
          accountId={user?.id}
        />
      ) : null}

    </div>
  )
}

export default HomePage;
