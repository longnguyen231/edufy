"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { Controller, useForm } from "react-hook-form"
import { type Dayjs } from "dayjs"
import { Loader2, RefreshCcw } from "lucide-react"

import Badge from "@/src/component/admin/ui/badge/Badge"
import Button from "@/src/component/admin/ui/button/Button"
import TutorStatusDialog from "@/src/component/admin/tutor/TutorStatusDialog"
import TutorMetricsCards from "@/src/component/admin/tutor/TutorMetricsCards"
import {
  SUBSCRIPTION_STATUS_LABELS,
  TUTOR_STATUS_BADGE_COLORS,
  TUTOR_STATUS_LABELS,
  buildTutorDisplayName,
  formatCurrency,
  formatDateTime,
} from "@/src/component/admin/tutor/tutor-helpers"
import { useAdminTutorDetail, useUpdateTutorProfile } from "@/src/hook/admin/useTutors"
import BaseDatePicker from "@/src/component/common/BaseDatePicker"
import { fromApiDate } from "@/src/util/date"
import type { AdminTutorDetail } from "@/src/type/admin/tutor"

type TutorProfileFormValues = {
  firstName: string
  lastName: string
  dateOfBirth: Dayjs | null
  gender: string
  phoneNumber: string
  address: string
  description: string
  avatar: string
  cvUrl: string
  verified: string
}

const genderOptions = [
  { value: "", label: "Không xác định" },
  { value: "0", label: "Nam" },
  { value: "1", label: "Nữ" },
  { value: "2", label: "Khác" },
]

const genderLabelMap: Record<string, string> = {
  "0": "Nam",
  "1": "Nữ",
  "2": "Khác",
}

const sanitizeText = (value: string) => {
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : undefined
}

const buildInitials = (name: string) => {
  const parts = name.split(" ").filter(Boolean)
  if (parts.length === 0) {
    return "GU"
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase()
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

const TutorDetailView = ({ tutorId }: { tutorId: string }) => {
  const router = useRouter()
  const [isStatusDialogOpen, setStatusDialogOpen] = useState(false)
  const { data, isLoading, isError, error, refetch, isFetching } = useAdminTutorDetail(tutorId)
  const updateProfileMutation = useUpdateTutorProfile()
  const profileForm = useForm<TutorProfileFormValues>({
    defaultValues: {
      firstName: "",
      lastName: "",
      dateOfBirth: null,
      gender: "",
      phoneNumber: "",
      address: "",
      description: "",
      avatar: "",
      cvUrl: "",
      verified: "",
    },
  })

  useEffect(() => {
    if (data) {
      profileForm.reset({
        firstName: data.firstName ?? "",
        lastName: data.lastName ?? "",
        dateOfBirth: fromApiDate(data.dateOfBirth),
        gender: data.gender != null ? String(data.gender) : "",
        phoneNumber: data.phoneNumber ?? "",
        address: data.address ?? "",
        description: data.description ?? "",
        avatar: data.avatar ?? "",
        cvUrl: data.cvUrl ?? "",
        verified: data.verified ? "true" : "false",
      })
    }
  }, [data, profileForm])

  const handleSubmit = profileForm.handleSubmit(async (values) => {
    const payload = {
      firstName: sanitizeText(values.firstName),
      lastName: sanitizeText(values.lastName),
      dateOfBirth: values.dateOfBirth ? values.dateOfBirth.toISOString() : undefined,
      gender: values.gender ? Number(values.gender) : undefined,
      phoneNumber: sanitizeText(values.phoneNumber),
      address: sanitizeText(values.address),
      description: sanitizeText(values.description),
      avatar: sanitizeText(values.avatar),
      cvUrl: sanitizeText(values.cvUrl),
      verified: values.verified === "" ? undefined : values.verified === "true",
    }

    await updateProfileMutation.mutateAsync({ tutorId, payload })
  })

  const handleNavigateBack = () => router.push("/admin/tutors")
  const handleNavigateSessions = () => router.push(`/admin/tutors/${tutorId}/completed-sessions`)

  const renderHeader = (tutor: AdminTutorDetail) => {
    const displayName = buildTutorDisplayName(tutor)
    const initials = buildInitials(displayName)
    return (
      <div className="rounded-3xl border border-slate-100 bg-white/95 p-6 shadow-sm dark:border-white/10 dark:bg-white/[0.03]">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 items-start gap-4">
            <div className="h-20 w-20 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
              {tutor.avatar ? (
                <img src={tutor.avatar} alt={displayName} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-2xl font-semibold text-slate-500">
                  {initials}
                </div>
              )}
            </div>
            <div className="space-y-2">
              <p className="text-sm text-slate-500">Mã gia sư: {tutor.id}</p>
              <h2 className="text-2xl font-semibold text-slate-900">{displayName}</h2>
              <div className="flex flex-wrap gap-2">
                <Badge variant="light" color={TUTOR_STATUS_BADGE_COLORS[tutor.status]}>
                  {TUTOR_STATUS_LABELS[tutor.status]}
                </Badge>
                <Badge variant="light" color={tutor.verified ? "success" : "warning"}>
                  {tutor.verified ? "Đã xác minh" : "Chưa xác minh"}
                </Badge>
                {tutor.bannedUntil && (
                  <Badge variant="light" color="error">
                    Bị cấm đến {formatDateTime(tutor.bannedUntil)}
                  </Badge>
                )}
                {isFetching && (
                  <Badge variant="light" color="info">
                    <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" />
                    Đang đồng bộ
                  </Badge>
                )}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" className="rounded-2xl" onClick={handleNavigateBack}>
              Quay lại danh sách
            </Button>
            <Button variant="outline" className="rounded-2xl" onClick={handleNavigateSessions}>
              Đối soát buổi học
            </Button>
            {/* <Button className="rounded-2xl bg-primary text-white hover:bg-primary/90" onClick={() => setStatusDialogOpen(true)}>
              Thay đổi trạng thái
            </Button> */}
          </div>
        </div>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="flex h-80 flex-col items-center justify-center gap-3 rounded-3xl border border-slate-100 bg-white shadow-sm">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
        <p className="text-sm text-slate-500">Đang tải thông tin gia sư...</p>
      </div>
    )
  }

  if (isError || !data) {
    return (
      <div className="space-y-4 rounded-3xl border border-red-100 bg-red-50/70 p-6 text-center text-red-600">
        <p>{error instanceof Error ? error.message : "Không thể tải dữ liệu gia sư."}</p>
        <Button onClick={() => refetch()} className="rounded-2xl bg-primary text-white hover:bg-primary/90">
          Thử lại
        </Button>
      </div>
    )
  }

  const subscription = data.currentSubscription
  const currentPlan = data.currentPlan

  return (
    <>
      <div className="space-y-6">
        {renderHeader(data)}
        <TutorMetricsCards metrics={data.metrics} />

        <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
          <form
            onSubmit={handleSubmit}
            className="space-y-5 rounded-3xl border border-slate-100 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-white/[0.03]"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">Cập nhật hồ sơ</h3>
                <p className="text-sm text-slate-500">Điều chỉnh thông tin cơ bản của gia sư.</p>
              </div>
              <Button
                type="button"
                variant="outline"
                className="rounded-2xl"
                onClick={() => profileForm.reset()}
                disabled={updateProfileMutation.isPending}
              >
                <RefreshCcw className="mr-2 h-4 w-4" />
                Hoàn tác
              </Button>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Họ</label>
                <input
                  {...profileForm.register("lastName")}
                  className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Tên</label>
                <input
                  {...profileForm.register("firstName")}
                  className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Ngày sinh</label>
                <Controller
                  control={profileForm.control}
                  name="dateOfBirth"
                  render={({ field }) => (
                    <BaseDatePicker
                      value={field.value}
                      onChange={field.onChange}
                      allowClear
                      className="w-full"
                    />
                  )}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Giới tính</label>
                <select
                  {...profileForm.register("gender")}
                  className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  {genderOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Số điện thoại</label>
                <input
                  {...profileForm.register("phoneNumber")}
                  className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Địa chỉ</label>
                <input
                  {...profileForm.register("address")}
                  className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Avatar URL</label>
                <input
                  {...profileForm.register("avatar")}
                  className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  placeholder="https://..."
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">CV URL</label>
                <input
                  {...profileForm.register("cvUrl")}
                  className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  placeholder="https://..."
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Mô tả</label>
              <textarea
                {...profileForm.register("description")}
                rows={4}
                className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                placeholder="Thêm mô tả nổi bật..."
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Trạng thái xác minh</label>
              <select
                {...profileForm.register("verified")}
                className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="">Giữ nguyên</option>
                <option value="true">Đã xác minh</option>
                <option value="false">Chưa xác minh</option>
              </select>
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                className="rounded-2xl bg-primary px-6 text-white hover:bg-primary/90"
                disabled={updateProfileMutation.isPending}
              >
                {updateProfileMutation.isPending ? "Đang lưu..." : "Lưu thay đổi"}
              </Button>
            </div>
          </form>

            <div className="space-y-6">
            <div className="space-y-3 rounded-3xl border border-slate-100 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-white/[0.03]">
              <h3 className="text-lg font-semibold text-slate-900">Gói đăng ký</h3>
              <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
                <div className="space-y-3 rounded-2xl border border-slate-100 bg-white/70 p-4 text-sm shadow-sm">
                  {subscription ? (
                    <>
                      <div className="flex flex-wrap gap-2">
                        <Badge variant="light" color="info">
                          {SUBSCRIPTION_STATUS_LABELS[subscription.status]}
                        </Badge>
                        {subscription.planId && (
                          <Badge variant="light" color="light">
                            Plan ID: {subscription.planId}
                          </Badge>
                        )}
                      </div>
                      <p>Bắt đầu: {formatDateTime(subscription.startAt)}</p>
                      <p>Kết thúc: {formatDateTime(subscription.endAt)}</p>
                      {subscription.refundDeadlineAt && <p>Hạn hoàn tiền: {formatDateTime(subscription.refundDeadlineAt)}</p>}
                      {subscription.priceSnapshot && <p>Giá: {formatCurrency(subscription.priceSnapshot)}</p>}
                      {subscription.weeklySessionCapSnapshot && <p>Giới hạn buổi/tuần: {subscription.weeklySessionCapSnapshot}</p>}
                      {subscription.boostWeightSnapshot && <p>Boost: {subscription.boostWeightSnapshot}</p>}
                      {subscription.durationMonthsSnapshot && <p>Thời hạn snapshot: {subscription.durationMonthsSnapshot} tháng</p>}
                    </>
                  ) : (
                    <p className="text-sm text-slate-500">Gia sư chưa có gói đăng ký nào.</p>
                  )}
                </div>

                <div className="space-y-2 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 text-sm">
                  <p className="text-sm font-semibold text-slate-900">Thông tin gói</p>
                  {currentPlan ? (
                    <>
                      <p className="text-slate-500">Mã gói: {currentPlan.code}</p>
                      <p className="font-medium text-slate-900">{currentPlan.name}</p>
                      {currentPlan.description && <p className="text-slate-600">{currentPlan.description}</p>}
                      {typeof currentPlan.durationMonths === "number" && <p>Thời hạn: {currentPlan.durationMonths} tháng</p>}
                      {typeof currentPlan.weeklyMaxSessions === "number" && <p>Buổi tối đa/tuần: {currentPlan.weeklyMaxSessions}</p>}
                      {typeof currentPlan.depositAmount === "number" && <p>Đặt cọc: {formatCurrency(currentPlan.depositAmount)}</p>}
                      {typeof currentPlan.searchBoostWeight === "number" && <p>Boost tìm kiếm: x{currentPlan.searchBoostWeight}</p>}
                      {typeof currentPlan.refundEligibilityDays === "number" && <p>Cho phép hoàn tiền trong {currentPlan.refundEligibilityDays} ngày</p>}
                      {currentPlan.refundAmountType ? (
                        <p>
                          Hoàn tiền: {currentPlan.refundAmountType === "PERCENT" ? "Tỷ lệ %" : "Cố định"} - {currentPlan.refundAmountValue}
                        </p>
                      ) : (
                        <p>Hoàn tiền: Không áp dụng</p>
                      )}
                    </>
                  ) : (
                    <p className="text-slate-500">Chưa có thông tin gói áp dụng.</p>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-3 rounded-3xl border border-slate-100 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-white/[0.03]">
              <h3 className="text-lg font-semibold text-slate-900">Thông tin bổ sung</h3>
              <div className="space-y-2 text-sm text-slate-600">
                <p>Email: {data.email ?? "Chưa cập nhật"}</p>
                <p>Tên đăng nhập: {data.username ?? "—"}</p>
                <p>Ngày sinh: {formatDateTime(data.dateOfBirth, false)}</p>
                <p>Giới tính: {genderLabelMap[String(data.gender ?? "")] ?? "—"}</p>
                <p>
                  CV:{" "}
                  {data.cvUrl ? (
                    <a href={data.cvUrl} target="_blank" rel="noreferrer" className="text-primary underline">
                      Xem CV
                    </a>
                  ) : (
                    "Chưa cập nhật"
                  )}
                </p>
                <p>Tạo lúc: {formatDateTime(data.createdDate)}</p>
                <p>Cập nhật: {formatDateTime(data.lastModifiedDate)}</p>
              </div>
              <div className="space-y-2">
                <p className="text-sm font-medium text-slate-700">Môn giảng dạy</p>
                <div className="flex flex-wrap gap-2">
                  {data.subjects.length > 0 ? (
                    data.subjects.map((subject) => (
                      <Badge key={subject.id} variant="light" color="light" size="sm">
                        {subject.title ?? subject.name}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-sm text-slate-500">Chưa phân môn</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <TutorStatusDialog
        tutorId={data.id}
        currentStatus={data.status}
        currentBannedUntil={data.bannedUntil}
        isOpen={isStatusDialogOpen}
        onClose={() => setStatusDialogOpen(false)}
      />
    </>
  )
}

export default TutorDetailView
