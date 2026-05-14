"use client"

import Image from "next/image"
import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { ArrowLeft, ArrowRight, Loader2, MapPin, Phone, RefreshCw, User } from "lucide-react"

import { Button } from "@/src/component/ui/Button"
import tutorService from "@/src/service/tutor"
import type { PersonalizedTutorRecommendation } from "@/src/type/tutor"

type TutorRecommendationListProps = {
  userId?: string | null
  currentTutorId?: string | null
}

const formatTutorName = (tutor: PersonalizedTutorRecommendation) => {
  const parts = [tutor.lastName, tutor.firstName].filter((part) => Boolean(part?.trim()))
  if (parts.length > 0) {
    return parts.join(" ")
  }
  return tutor.username || "Gia sư Edufy"
}

const getInitials = (tutor: PersonalizedTutorRecommendation) => {
  const name = `${tutor.firstName ?? ""} ${tutor.lastName ?? ""}`.trim()
  if (!name) {
    return "E"
  }
  const letters = name
    .split(" ")
    .filter(Boolean)
    .map((word) => word[0]?.toUpperCase())
    .slice(0, 2)
    .join("")
  return letters || "E"
}

const TutorRecommendationList = ({ userId, currentTutorId }: TutorRecommendationListProps) => {
  const [currentPage, setCurrentPage] = useState(1)
  const PAGE_SIZE = 3

  const {
    data: recommendations = [],
    isLoading,
    isError,
    refetch,
  } = useQuery<PersonalizedTutorRecommendation[]>({
    queryKey: ["personalized-tutors", userId],
    queryFn: () => tutorService.getPersonalizedTutors(userId!),
    enabled: Boolean(userId),
    staleTime: 5 * 60 * 1000,
  })

  const filteredRecommendations = useMemo(() => {
    if (!currentTutorId) {
      return recommendations
    }
    return recommendations.filter((item) => item.id !== currentTutorId)
  }, [currentTutorId, recommendations])

  useEffect(() => {
    setCurrentPage(1)
  }, [filteredRecommendations.length])

  const totalPages = Math.max(1, Math.ceil(filteredRecommendations.length / PAGE_SIZE))
  const visibleRecommendations = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE
    return filteredRecommendations.slice(start, start + PAGE_SIZE)
  }, [currentPage, filteredRecommendations])

  const handlePrevPage = () => setCurrentPage((prev) => Math.max(1, prev - 1))
  const handleNextPage = () => setCurrentPage((prev) => Math.min(totalPages, prev + 1))

  if (!userId) {
    return (
      <section className="mt-16 space-y-4 rounded-3xl border border-orange-100 bg-white/90 p-8">
        <div>
          <p className="text-lg font-semibold text-slate-900">Gia sư đề xuất riêng cho bạn</p>
          <p className="text-sm text-slate-500">Đăng nhập để nhận được gợi ý phù hợp nhất từ hệ thống.</p>
        </div>
        <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/80 p-5 text-sm text-slate-600">
          Hãy đăng nhập hoặc tạo tài khoản để chúng tôi có thể xây dựng danh sách gia sư cá nhân hóa.
        </div>
      </section>
    )
  }

  return (
    <section className="mt-16 space-y-6 rounded-3xl border border-orange-100 bg-white/90 p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-lg font-semibold text-slate-900">Gia sư đề xuất riêng cho bạn</p>
          <p className="text-sm text-slate-500">Danh sách được cá nhân hóa dựa trên lịch sử học tập của bạn.</p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-2 border-orange-200 text-orange-600 hover:border-orange-300 hover:bg-orange-50"
          onClick={() => refetch()}
          disabled={isLoading}
        >
          <RefreshCw className={isLoading ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
          Làm mới
        </Button>
      </div>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-orange-100 bg-white/70 p-10 text-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
          <p className="text-sm text-slate-500">Đang tải danh sách gợi ý...</p>
        </div>
      ) : isError ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-6 text-sm text-rose-600">
          <p>Không thể tải danh sách gợi ý lúc này. Vui lòng thử lại sau.</p>
        </div>
      ) : filteredRecommendations.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/80 p-6 text-sm text-slate-600">
          <p>Hiện chưa có gia sư phù hợp để đề xuất. Edufy sẽ cập nhật ngay khi có dữ liệu mới.</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            {visibleRecommendations.map((tutor) => (
              <div
                key={tutor.id}
                className="flex flex-col justify-between rounded-2xl border border-orange-100 bg-white p-5 shadow-[0_18px_38px_-30px_rgba(255,155,0,0.6)]"
              >
                <div className="flex items-start gap-4">
                  <div className="relative h-14 w-14 overflow-hidden rounded-2xl bg-orange-100 text-lg font-semibold text-orange-600">
                    {tutor.avatar ? (
                      <Image
                        src={tutor.avatar}
                        alt={formatTutorName(tutor)}
                        fill
                        sizes="56px"
                        unoptimized
                        className="object-cover"
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center">{getInitials(tutor)}</span>
                    )}
                  </div>
                  <div>
                    <p className="text-base font-semibold text-slate-900">{formatTutorName(tutor)}</p>
                    <p className="text-xs uppercase tracking-[0.2em] text-orange-500">Gia sư đề xuất</p>
                  </div>
                </div>
                <div className="mt-4 space-y-2 text-sm text-slate-600">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-slate-400" />
                    <span>{tutor.address || "Địa chỉ đang cập nhật"}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-slate-400" />
                    <span>{tutor.phoneNumber || "Chưa cập nhật số điện thoại"}</span>
                  </div>
                </div>
                <Button
                  asChild
                  className="mt-5 w-full justify-center gap-2 rounded-2xl bg-primary text-primary-foreground hover:bg-primary/90"
                >
                  <Link href={`/tutor/${tutor.id}`}>
                    <User className="h-4 w-4" />
                    Xem hồ sơ
                  </Link>
                </Button>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-orange-100 bg-white px-4 py-3 text-sm text-slate-600">
            <span>
              Trang <strong className="text-slate-900">{currentPage}</strong> / {totalPages} (tổng{" "}
              {filteredRecommendations.length} gia sư)
            </span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-2 border-orange-200 text-orange-600 hover:border-orange-300 hover:bg-orange-50"
                onClick={handlePrevPage}
                disabled={currentPage === 1}
              >
                <ArrowLeft className="h-4 w-4" />
                Trước
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-2 border-orange-200 text-orange-600 hover:border-orange-300 hover:bg-orange-50"
                onClick={handleNextPage}
                disabled={currentPage >= totalPages}
              >
                Tiếp
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

export default TutorRecommendationList
