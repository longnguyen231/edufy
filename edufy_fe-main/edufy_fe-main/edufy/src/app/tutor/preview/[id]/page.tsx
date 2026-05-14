"use client"

import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import { format, parseISO } from "date-fns"
import { Loader2, Mail, MapPin, Phone, Sparkles, Calendar, ArrowLeft, RefreshCw, BarChart3 } from "lucide-react"

import { Button } from "@/src/component/ui/Button"
import { CardDescription } from "@/src/component/ui/Card"
import tutorService from "@/src/service/tutor"
import type { TutorProfile } from "@/src/type/tutor"
import ProfileAvatar from "@/src/component/ProfileAvatar"
import { Input } from "@/src/component/ui/Input"
import { extractTutorIdFromParam } from "@/src/lib/tutor"

const formatFullName = (profile: TutorProfile) => {
  const lastName = profile.lastName?.trim()
  const firstName = profile.firstName?.trim()
  if (lastName || firstName) {
    return [lastName, firstName].filter(Boolean).join(" ")
  }
  return profile.username || "Gia sư Edufy"
}

const formatBirthDate = (value: string | null | undefined) => {
  if (!value) return "Chưa cập nhật"
  try {
    const parsed = parseISO(value)
    return format(parsed, "dd/MM/yyyy")
  } catch {
    return value
  }
}

const resolveTutorNarrativeField = (value?: string | null) => {
  const trimmed = value?.trim()
  return trimmed && trimmed.length > 0 ? trimmed : "Chưa cập nhật"
}

type TutorPreviewPageProps = {
  params: { id: string }
}

const TutorPreviewPage = ({ params }: TutorPreviewPageProps) => {
  const tutorId = extractTutorIdFromParam(params.id)

  const {
    data: profile,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery<TutorProfile>({
    queryKey: ["tutor-profile-preview", tutorId],
    queryFn: async () => {
      const normalizedId = tutorId?.trim()
      if (!normalizedId) {
        throw new Error("Không tìm thấy mã gia sư.")
      }
      const preview = await tutorService.getTutorProfilePreview(normalizedId)
      if (!preview) {
        throw new Error("Không nhận được dữ liệu hồ sơ xem trước.")
      }
      return preview
    },
    enabled: Boolean(tutorId),
  })

  const renderBody = () => {
    if (isLoading) {
      return (
        <div className="flex items-center gap-3 text-sm text-slate-600">
          <Loader2 className="h-4 w-4 animate-spin text-primary" />
          Đang tải hồ sơ gia sư...
        </div>
      )
    }

    if (isError) {
      return (
        <div className="space-y-3 text-sm text-rose-600">
          <CardDescription className="text-base text-rose-700">
            Không thể tải hồ sơ gia sư. Lỗi: {error instanceof Error ? error.message : "Không xác định"}
          </CardDescription>
          <Button type="button" variant="outline" className="gap-2" onClick={() => refetch()}>
            <ArrowLeft className="h-4 w-4" />
            Thử lại
          </Button>
        </div>
      )
    }

    if (!profile) {
      return <CardDescription className="text-base">Không tìm thấy thông tin gia sư.</CardDescription>
    }

    return (
      <div className="space-y-8">
        <section className="relative overflow-hidden rounded-[32px] border border-white/70 bg-white/95 p-8 shadow-[0_32px_72px_-32px_rgba(15,23,42,0.12)] backdrop-blur">
          <div className="pointer-events-none absolute -left-16 top-10 h-48 w-48 rounded-full bg-white/60 blur-3xl" />
          <div className="pointer-events-none absolute -right-10 bottom-0 h-60 w-60 rounded-full bg-white/70 blur-3xl" />
          <div className="relative z-[1] flex flex-col gap-8 lg:flex-row lg:items-center">
            <div className="flex flex-1 flex-col gap-6 sm:flex-row sm:items-center">
              <ProfileAvatar
                name={formatFullName(profile)}
                src={profile.avatar}
                sizes="112px"
                className="relative h-28 w-28 rounded-full border border-slate-200 bg-white text-3xl font-bold text-primary shadow-[0_10px_25px_-15px_rgba(15,23,42,0.35)]"
                fallbackClassName="text-3xl font-bold text-primary-foreground"
                imageClassName="object-cover"
                priority
              />
              <div className="flex-1 space-y-3">
                <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.35em] text-primary">
                  <Sparkles className="h-3 w-3" />
                  Gia sư Edufy
                </div>
                <div>
                  <h1 className="text-3xl font-black text-slate-900">{formatFullName(profile)}</h1>
                  <p className="mt-2 text-sm text-slate-600">
                    {profile.description || "Đồng hành cùng học viên trên mọi hành trình tri thức."}
                  </p>
                </div>
                <div className="grid gap-4 text-sm text-slate-700">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block text-sm font-semibold text-slate-600">
                      Số điện thoại
                      <Input value={profile.phoneNumber || "Chưa cập nhật"} readOnly className="mt-1 text-slate-900" />
                    </label>
                    <label className="block text-sm font-semibold text-slate-600">
                      Ngày sinh
                      <Input value={formatBirthDate(profile.dateOfBirth)} readOnly className="mt-1 text-slate-900" />
                    </label>
                  </div>
                  <label className="block text-sm font-semibold text-slate-600">
                    Địa chỉ
                    <Input value={profile.address || "Chưa cập nhật"} readOnly className="mt-1 text-slate-900" />
                  </label>
                  <label className="block text-sm font-semibold text-slate-600">
                    Giới thiệu ngắn
                    <textarea
                      value={profile.description || "Đồng hành cùng học viên trên mọi hành trình tri thức."}
                      readOnly
                      rows={3}
                      className="mt-1 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 shadow-inner"
                    />
                  </label>
                </div>
              </div>
            </div>

            <div className="w-full text-sm text-slate-600 lg:max-w-sm">
              <div className="flex items-center gap-3 rounded-2xl border border-white/60 bg-white px-5 py-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.3em] text-primary">Liên hệ nhanh</p>
                  <p className="text-base font-semibold text-slate-900">{profile.username}</p>
                </div>
              </div>
              <div className="mt-4 space-y-4">
                <label className="block text-sm font-semibold text-slate-600">
                  Email
                  <Input value={profile.email || "Chưa cập nhật"} readOnly className="mt-1 text-slate-900" />
                </label>
                <label className="block text-sm font-semibold text-slate-600">
                  Điện thoại
                  <Input value={profile.phoneNumber || "Chưa cập nhật"} readOnly className="mt-1 text-slate-900" />
                </label>
              </div>
            </div>
          </div>
          <div className="mt-8 rounded-[24px] border border-slate-200 bg-transparent p-6">
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-primary/10 p-3 text-primary">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-primary">Điểm nổi bật</p>
                <h3 className="text-lg font-semibold text-slate-900">Thế mạnh & kinh nghiệm của gia sư</h3>
              </div>
            </div>
            <div className="mt-6 space-y-4 text-sm text-slate-600">
              {[
                {
                  key: "strength",
                  title: "Thế mạnh chuyên môn",
                  description: resolveTutorNarrativeField(profile.strength),
                  icon: Sparkles,
                  accent: "bg-orange-50 text-orange-600",
                },
                {
                  key: "weakness",
                  title: "Điểm cần cải thiện",
                  description: resolveTutorNarrativeField(profile.weakness),
                  icon: RefreshCw,
                  accent: "bg-rose-50 text-rose-600",
                },
                {
                  key: "experience",
                  title: "Kinh nghiệm nổi bật",
                  description: resolveTutorNarrativeField(profile.experience),
                  icon: BarChart3,
                  accent: "bg-emerald-50 text-emerald-600",
                },
              ].map((item) => {
                const Icon = item.icon
                return (
                  <div key={item.key} className="flex gap-3 rounded-2xl px-2 py-2">
                    <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${item.accent}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-500">
                        {item.title}
                      </p>
                      <p className="mt-2 text-base font-medium text-slate-900">{item.description}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </section>
      </div>
    )
  }

  return (
    <main className="bg-[#fff7ed] min-h-screen">
      <section className="relative overflow-hidden pb-20 pt-12">
        <div className="absolute inset-0 bg-gradient-to-br from-white via-[#fffbf5] to-[#fdebd3]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(255,176,31,0.18),transparent_60%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_right,rgba(254,215,170,0.25),transparent_65%)]" />
        <div className="relative z-[1]">
          <div className="container mx-auto flex flex-col gap-6 px-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Button
                asChild
                type="button"
                variant="outline"
                className="gap-2 border-primary/40 text-primary hover:bg-primary/10"
              >
                <Link href={`/tutor/${tutorId}`}>
                  <ArrowLeft className="h-4 w-4" />
                  Quay lại trang gia sư
                </Link>
              </Button>
              <p className="text-sm font-medium text-slate-500">
                Hồ sơ xem trước dành cho học viên
              </p>
            </div>
            {renderBody()}
          </div>
        </div>
      </section>
    </main>
  )
}

export default TutorPreviewPage
