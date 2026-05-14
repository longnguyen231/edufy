"use client"

import { type ChangeEvent, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  Camera,
  Loader2,
  RefreshCw,
  Save,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  UserCircle2,
  PencilLine,
  Phone,
  Mail,
} from "lucide-react"
import { differenceInYears, format, subYears } from "date-fns"
import { toast } from "sonner"
import { z } from "zod"

import Header from "@/src/component/Header"
import Footer from "@/src/component/Footer"
import { Button } from "@/src/component/ui/Button"
import { Input } from "@/src/component/ui/Input"
import { Label } from "@/src/component/ui/Label"
import StudentNeedsModal from "@/src/component/student/StudentNeedsModal"
import StudentBankAccountCard from "@/src/component/student/StudentBankAccountCard"
import ChangePasswordSection from "@/src/component/account/ChangePasswordSection"
import { useAuth } from "@/src/hook/useAuth"
import { useS3Upload } from "@/src/hook/useS3Upload"
import { cn } from "@/src/lib/utils"
import type { Preferences, StudentProfile, UpdateStudentProfilePayload } from "@/src/type/student"
import studentService from "@/src/service/student"
import preferenceService from "@/src/service/preferences"
import { STUDENT_AVATAR_QUERY_KEY } from "@/src/constant/queryKeys"

const NAME_PATTERN = /^(?!.* {2,})[\p{L}][\p{L}\s'.-]*$/u

const MIN_STUDENT_AGE = 6
const MAX_STUDENT_AGE = 18

const parseBirthDateValue = (value?: string | null): Date | null => {
  if (!value) {
    return null
  }
  const trimmedValue = value.trim()
  if (!trimmedValue) {
    return null
  }
  const normalizedValue = trimmedValue.includes("T")
    ? trimmedValue
    : `${trimmedValue}T00:00:00.000Z`
  const parsedDate = new Date(normalizedValue)
  return Number.isNaN(parsedDate.getTime()) ? null : parsedDate
}

const isBirthDateWithinAllowedAge = (date: Date) => {
  const today = new Date()
  const age = differenceInYears(today, date)
  return age >= MIN_STUDENT_AGE && age <= MAX_STUDENT_AGE
}

const normalizeBirthDateValue = (value?: string | null): Date | null => {
  const parsedDate = parseBirthDateValue(value)
  if (!parsedDate) {
    return null
  }
  return isBirthDateWithinAllowedAge(parsedDate) ? parsedDate : null
}

const formatBirthDateValue = (value?: string | null, pattern = "yyyy-MM-dd") => {
  const normalizedDate = normalizeBirthDateValue(value)
  return normalizedDate ? format(normalizedDate, pattern) : ""
}

type ProfilePageProps = {
  params: {
    id: string
  }
}

const profileSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập tên")
    .max(50, "Tên tối đa 50 ký tự")
    .regex(NAME_PATTERN, "Tên chỉ chứa chữ cái, khoảng trắng và ký tự '.-"),
  lastName: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập họ")
    .max(50, "Họ tối đa 50 ký tự")
    .regex(NAME_PATTERN, "Họ chỉ chứa chữ cái, khoảng trắng và ký tự '.-"),
  phone: z
    .string()
    .max(20, "Số điện thoại tối đa 20 ký tự")
    .optional()
    .refine((value) => !value || /^[\d+()\s-]{6,20}$/.test(value), {
      message: "Số điện thoại không hợp lệ",
    }),
  avatar: z.string().optional(),
  dateOfBirth: z
    .string()
    .optional()
    .superRefine((value, ctx) => {
      if (!value?.trim()) {
        return
      }
      const parsedDate = parseBirthDateValue(value)
      if (!parsedDate) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Ngày sinh không hợp lệ",
        })
        return
      }
      if (!isBirthDateWithinAllowedAge(parsedDate)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Edufy chỉ hỗ trợ học viên từ ${MIN_STUDENT_AGE} đến ${MAX_STUDENT_AGE} tuổi`,
        })
      }
    }),
})

type ProfileFormValues = z.infer<typeof profileSchema>

const mapProfileToFormValues = (profile?: StudentProfile | null): ProfileFormValues => ({
  firstName: profile?.firstName ?? "",
  lastName: profile?.lastName ?? "",
  phone: profile?.phone ?? "",
  avatar: profile?.avatar ?? "",
  dateOfBirth: formatBirthDateValue(profile?.dateOfBirth ?? null),
})

const ALLOWED_AVATAR_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
])
const ALLOWED_AVATAR_EXTENSIONS = [".jpg", ".jpeg", ".png", ".gif", ".webp"]
const isValidAvatarFile = (file: File) => {
  if (ALLOWED_AVATAR_MIME_TYPES.has(file.type)) {
    return true
  }
  const lowerName = file.name.toLowerCase()
  return ALLOWED_AVATAR_EXTENSIONS.some((extension) => lowerName.endsWith(extension))
}

const ProfilePage = ({ params }: ProfilePageProps) => {
  const accountId = params.id
  const { accessToken, isAuthenticated, user } = useAuth()

  const queryClient = useQueryClient()
  const [isNeedsModalOpen, setIsNeedsModalOpen] = useState(false)

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery<StudentProfile>({
    queryKey: ["student-profile", accountId],
    queryFn: () => studentService.getStudentProfile(accountId),
    enabled: Boolean(accountId && accessToken),
    staleTime: 5 * 60 * 1000,
  })

  const {
    data: preferences,
    isLoading: isLoadingPreferences,
    isError: isPreferencesError,
    refetch: refetchPreferences,
  } = useQuery<Preferences>({
    queryKey: ["student-preferences", accountId],
    queryFn: () => preferenceService.getStudentPreferences(accountId),
    enabled: Boolean(accountId && accessToken),
    staleTime: 3 * 60 * 1000,
  })

  const profileRecordId = data?.id ?? null

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: mapProfileToFormValues(null),
    mode: "onChange",
  })

  const { register, handleSubmit, reset, watch, setValue, formState } = form
  const { errors, isDirty, isSubmitting } = formState

  const { file, progress, handleChange, handleUpload, resetUpload } = useS3Upload()
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false)

  useEffect(() => {
    if (data) {
      reset(mapProfileToFormValues(data))
    }
  }, [data, reset])

  useEffect(() => {
    return () => {
      if (avatarPreview) {
        URL.revokeObjectURL(avatarPreview)
      }
    }
  }, [avatarPreview])

  const updateProfileMutation = useMutation<StudentProfile, unknown, UpdateStudentProfilePayload>({
    mutationFn: (payload) => {
      if (!profileRecordId) {
        throw new Error("Không tìm thấy mã hồ sơ để cập nhật.")
      }
      return studentService.updateStudentProfile(profileRecordId, payload)
    },
    onSuccess: async (profile) => {
      queryClient.setQueryData<StudentProfile>(["student-profile", accountId], profile)
      reset(mapProfileToFormValues(profile))
      setAvatarPreview((previous) => {
        if (previous) {
          URL.revokeObjectURL(previous)
        }
        return null
      })
      await queryClient.invalidateQueries({ queryKey: ["student-profile", accountId] })
      await queryClient.invalidateQueries({ queryKey: STUDENT_AVATAR_QUERY_KEY })
      toast.success("Cập nhật hồ sơ thành công", {
        description: "Thông tin mới của bạn đã được lưu lại.",
      })
    },
    onError: (mutationError) => {
      const message =
        mutationError instanceof Error ? mutationError.message : "Không thể cập nhật hồ sơ."
      toast.error("Cập nhật thất bại", { description: message })
    },
  })

  const watchAvatar = watch("avatar")

  const dateOfBirthLimits = useMemo(() => {
    const currentDate = new Date()
    const minDate = subYears(currentDate, MAX_STUDENT_AGE)
    const maxDate = subYears(currentDate, MIN_STUDENT_AGE)
    return {
      min: format(minDate, "yyyy-MM-dd"),
      max: format(maxDate, "yyyy-MM-dd"),
    }
  }, [])

  const displayName = useMemo(() => {
    if (data) {
      const backup = [data.lastName, data.firstName].filter(Boolean)
      if (backup.length > 0) {
        return backup.join(" ")
      }
      return data.username || data.email || "Học viên Edufy"
    }
    if (user) {
      return user.name || user.username || user.email || "Học viên Edufy"
    }
    return "Học viên Edufy"
  }, [data, user])

  const initials = useMemo(() => {
    return (
      displayName
        .split(/\s+/)
        .filter(Boolean)
        .map((part: string) => part[0]?.toUpperCase())
        .filter(Boolean)
        .slice(0, 2)
        .join("") || "E"
    )
  }, [displayName])

  const emailValue = data?.email || user?.email || "Chưa cập nhật"
  const usernameValue = data?.username || user?.username || "Chưa cập nhật"
  const avatarValue = watchAvatar && watchAvatar.trim().length > 0 ? watchAvatar : null
  const phoneValue = data?.phone || "Chưa cập nhật"
  const dateOfBirthValue =
    formatBirthDateValue(data?.dateOfBirth ?? null, "dd/MM/yyyy") || "Chưa cập nhật"
  const subjectPreferences = preferences?.subjects ?? []

  const showAccessWarning = !isAuthenticated
  const isSaving = updateProfileMutation.isPending || isSubmitting || isUploadingAvatar
  const hasPendingAvatarChange = Boolean(file || avatarPreview)
  const isFormModified = isDirty || hasPendingAvatarChange

  const handleOpenNeedsModal = () => {
    setIsNeedsModalOpen(true)
  }

  const handleCloseNeedsModal = () => {
    setIsNeedsModalOpen(false)
  }

  const handlePreferencesSaved = () => {
    setIsNeedsModalOpen(false)
    toast.success("Đã lưu môn học quan tâm", {
      description: "Danh sách môn học của bạn đã được cập nhật.",
    })
    void refetchPreferences()
  }

  const onSubmit = async (values: ProfileFormValues) => {
    if (!profileRecordId) {
      toast.error("Không thể cập nhật", {
        description: "Hệ thống chưa xác định được hồ sơ của bạn. Vui lòng tải lại trang.",
      })
      return
    }
    let avatarUrl = values.avatar?.trim() ?? ""

    if (file) {
      setIsUploadingAvatar(true)
      try {
        avatarUrl = await handleUpload()
        setValue("avatar", avatarUrl, { shouldDirty: true })
        setAvatarPreview((previous) => {
          if (previous) {
            URL.revokeObjectURL(previous)
          }
          return null
        })
      } catch (uploadError) {
        const message =
          uploadError instanceof Error ? uploadError.message : "Không thể tải ảnh lên."
        toast.error("Tải ảnh thất bại", { description: message })
        setIsUploadingAvatar(false)
        throw uploadError
      }
    }

    let dateOfBirthIso: string | null = null
    if (values.dateOfBirth && values.dateOfBirth.trim()) {
      const parsedBirthDate = parseBirthDateValue(values.dateOfBirth)
      if (parsedBirthDate) {
        dateOfBirthIso = parsedBirthDate.toISOString()
      }
    }

    const payload: UpdateStudentProfilePayload = {
      firstName: values.firstName.trim(),
      lastName: values.lastName.trim(),
      phone: values.phone && values.phone.trim() ? values.phone.trim() : null,
      avatar: avatarUrl && avatarUrl.trim() ? avatarUrl.trim() : null,
      dateOfBirth: dateOfBirthIso,
    }
    try {
      await updateProfileMutation.mutateAsync(payload)
    } finally {
      setIsUploadingAvatar(false)
    }
  }

  const handleAvatarInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0] ?? null
    if (selectedFile && !isValidAvatarFile(selectedFile)) {
      toast.error("Định dạng ảnh không được hỗ trợ", {
        description: "Vui lòng chọn ảnh JPG, JPEG, PNG, GIF hoặc WEBP.",
      })
      event.target.value = ""
      return
    }

    setAvatarPreview((previous) => {
      if (previous) {
        URL.revokeObjectURL(previous)
      }
      return selectedFile ? URL.createObjectURL(selectedFile) : null
    })
    handleChange(event)
  }

  const handleResetForm = () => {
    if (!data) {
      return
    }
    reset(mapProfileToFormValues(data))
    resetUpload()
    setAvatarPreview((previous) => {
      if (previous) {
        URL.revokeObjectURL(previous)
      }
      return null
    })
    setIsUploadingAvatar(false)
    toast.info("Đã hoàn tác thay đổi", {
      description: "Hồ sơ đã trở về trạng thái đã lưu.",
    })
  }

  const renderSkeleton = () => (
    <div className="space-y-8">
      <div className="flex flex-col gap-6 lg:flex-row">
        <div className="flex flex-col items-center gap-4 rounded-3xl bg-white p-6">
          <div className="h-32 w-32 animate-pulse rounded-full bg-white" />
          <div className="h-3 w-24 animate-pulse rounded-full bg-slate-200/70" />
          <div className="h-3 w-32 animate-pulse rounded-full bg-slate-200/60" />
        </div>
        <div className="flex-1 space-y-5">
          <div className="h-8 w-2/3 animate-pulse rounded-full bg-slate-200/80" />
          <div className="h-4 w-full animate-pulse rounded-xl bg-slate-200/60" />
          <div className="grid gap-4 md:grid-cols-2">
            <div className="h-12 animate-pulse rounded-xl bg-slate-200/60" />
            <div className="h-12 animate-pulse rounded-xl bg-slate-200/60" />
            <div className="h-12 animate-pulse rounded-xl bg-slate-200/60" />
            <div className="h-12 animate-pulse rounded-xl bg-slate-200/60" />
            <div className="h-12 animate-pulse rounded-xl bg-slate-200/60" />
            <div className="h-12 animate-pulse rounded-xl bg-slate-200/60" />
          </div>
        </div>
      </div>
      <div className="h-14 w-full animate-pulse rounded-3xl bg-slate-200/60" />
    </div>
  )

  const renderError = () => (
    <div className="flex flex-col items-center gap-6 text-center text-slate-700">
      <div className="flex h-20 w-20 items-center justify-center rounded-full bg-destructive/10">
        <AlertCircle className="h-10 w-10 text-destructive" />
      </div>
      <div className="space-y-3">
        <h2 className="text-xl font-semibold text-slate-900">Không thể tải hồ sơ</h2>
        <p className="text-sm text-slate-600">
          {error instanceof Error ? error.message : "Đã xảy ra lỗi không xác định. Vui lòng thử lại."}
        </p>
      </div>
      <Button
        onClick={() => refetch()}
        className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
      >
        <RefreshCw className="h-4 w-4" />
        Thử tải lại
      </Button>
    </div>
  )

  const renderWarning = () => (
    <div className="flex flex-col items-center gap-6 text-center text-slate-700">
      <UserCircle2 className="h-12 w-12 text-primary" />
      <div className="space-y-2">
        <h2 className="text-xl font-semibold text-slate-900">Bạn cần đăng nhập để xem hồ sơ</h2>
        <p className="text-sm text-slate-600">Vui lòng quay lại trang chủ và đăng nhập để tiếp tục.</p>
      </div>
    </div>
  )

  const renderEditor = () => (
    <div className="space-y-10">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-10">
      <div className="flex flex-col gap-8 xl:flex-row">
        <div className="flex flex-col items-center gap-6 rounded-3xl border border-white/60 bg-white p-8 shadow-[0_32px_72px_-32px_rgba(255,255,255,0.88)] xl:max-w-xs">
          <div className="relative">
            <div
              className={cn(
                "flex h-40 w-40 items-center justify-center overflow-hidden rounded-full border-4 border-white text-4xl font-semibold shadow-[0_24px_54px_-24px_rgba(255,255,255,0.85)]",
                avatarPreview || avatarValue ? "bg-white text-primary" : "bg-orange-500 text-white",
              )}
            >
              {avatarPreview || avatarValue ? (
                <img
                  src={avatarPreview ?? (avatarValue as string)}
                  alt="Ảnh đại diện hiện tại"
                  className="h-full w-full object-cover"
                />
              ) : (
                initials
              )}
            </div>
            <label
              htmlFor="avatar-input"
              className="absolute -bottom-3 right-0 flex cursor-pointer items-center gap-2 rounded-full border border-primary/20 bg-white px-3 py-1 text-xs font-semibold text-primary shadow-[0_16px_32px_-20px_rgba(255,255,255,0.8)] transition hover:bg-primary/5"
            >
              <Camera className="h-3.5 w-3.5" />
              Đổi ảnh
            </label>
            <input
              id="avatar-input"
              type="file"
              accept=".jpg,.jpeg,.png,.gif,.webp"
              className="hidden"
              onChange={handleAvatarInputChange}
            />
          </div>
          <div className="flex w-full flex-col gap-3">
            {file && !isUploadingAvatar && (
              <p className="truncate text-center text-xs font-medium text-primary/80">
                Đang chờ lưu: {file.name}
              </p>
            )}
            {isUploadingAvatar && (
              <div className="space-y-2">
                <div className="flex items-center justify-center gap-2 text-xs font-semibold text-primary">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  {progress >= 100
                    ? "Đang hoàn tất lưu hồ sơ..."
                    : `Đang tải ảnh (${progress}%)`}
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/70">
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${Math.min(progress, 100)}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
        <div className="flex-1 space-y-6">
          <div className="space-y-3">
            <p className="inline-flex items-center gap-2 rounded-full bg-primary/5 px-3 py-1 text-xs font-medium uppercase tracking-[0.35em] text-primary">
              <ShieldCheck className="h-3.5 w-3.5" />
              Tài khoản đã xác thực
            </p>
            <h2 className="text-3xl font-semibold text-slate-900">{displayName}</h2>
            <p className="text-sm text-slate-600">
              Cập nhật thông tin cá nhân để Edufy đề xuất lộ trình học chuẩn xác hơn cho bạn.
            </p>
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <Label
                htmlFor="username"
                className="text-xs font-semibold text-slate-500"
              >
                Tên đăng nhập
              </Label>
              <Input
                id="username"
                value={usernameValue !== "Chưa cập nhật" ? usernameValue : ""}
                placeholder="Chưa cập nhật"
                readOnly
                aria-readonly="true"
                className="bg-white text-slate-900"
              />
              <p className="mt-1 text-xs text-slate-400">Liên hệ CSKH nếu bạn cần đổi tên đăng nhập.</p>
            </div>
            <div>
              <Label
                htmlFor="email"
                className="text-xs font-semibold text-slate-500"
              >
                Email
              </Label>
              <Input
                id="email"
                type="email"
                value={emailValue !== "Chưa cập nhật" ? emailValue : ""}
                placeholder="Chưa cập nhật"
                readOnly
                aria-readonly="true"
                className="bg-white text-slate-900"
              />
              <p className="mt-1 text-xs text-slate-400">Email được dùng để nhận thông báo từ Edufy.</p>
            </div>
            <div>
              <Label
                htmlFor="lastName"
                className="text-xs font-semibold text-slate-500"
              >
                Họ
              </Label>
              <Input
                id="lastName"
                {...register("lastName")}
                placeholder="Nhập họ của bạn"
                aria-invalid={Boolean(errors.lastName)}
              />
              {errors.lastName && (
                <p className="mt-1 text-xs text-destructive">{errors.lastName.message}</p>
              )}
            </div>
            <div>
              <Label
                htmlFor="firstName"
                className="text-xs font-semibold text-slate-500"
              >
                Tên
              </Label>
              <Input
                id="firstName"
                {...register("firstName")}
                placeholder="Nhập tên của bạn"
                aria-invalid={Boolean(errors.firstName)}
              />
              {errors.firstName && (
                <p className="mt-1 text-xs text-destructive">{errors.firstName.message}</p>
              )}
            </div>
            <div>
              <Label
                htmlFor="phone"
                className="text-xs font-semibold text-slate-500"
              >
                Số điện thoại
              </Label>
              <Input
                id="phone"
                type="tel"
                inputMode="tel"
                {...register("phone")}
                placeholder="0901234567"
                aria-invalid={Boolean(errors.phone)}
              />
              {errors.phone && (
                <p className="mt-1 text-xs text-destructive">{errors.phone.message}</p>
              )}
            </div>
            <div>
              <Label
                htmlFor="dateOfBirth"
                className="text-xs font-semibold text-slate-500"
              >
                Ngày sinh
              </Label>
              <Input
                id="dateOfBirth"
                type="date"
                min={dateOfBirthLimits.min}
                max={dateOfBirthLimits.max}
                {...register("dateOfBirth")}
                aria-invalid={Boolean(errors.dateOfBirth)}
              />
              {errors.dateOfBirth && (
                <p className="mt-1 text-xs text-destructive">{errors.dateOfBirth.message}</p>
              )}
            </div>
          </div>
        </div>
      </div>
      <div className="rounded-3xl border border-primary/10 bg-white px-6 py-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.6)]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-slate-600">
            {isFormModified
              ? "Bạn đang có thay đổi chưa lưu."
              : "Thông tin hiện tại đã trùng khớp với hồ sơ đã lưu."}
          </p>
          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={handleResetForm}
              disabled={!data || !isFormModified || isSaving}
              className="gap-2 border-primary/40 text-primary hover:bg-primary/10 disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" />
              Hoàn tác
            </Button>
            <Button
              type="submit"
              disabled={isSaving || !isFormModified}
              className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-60 cursor-pointer"
            >
              {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {isSaving ? "Đang lưu..." : "Lưu thay đổi"}
            </Button>
          </div>
        </div>
      </div>
      </form>
      <ChangePasswordSection
        title="Đổi mật khẩu"
        description="Thay mật khẩu định kỳ để bảo vệ tài khoản Edufy của bạn khỏi truy cập trái phép."
        badgeText="An toàn Edufy"
        variant="inline"
        className="mt-8 border-white/50 bg-white/95 shadow-none"
      />
    </div>
  )

  const renderMainPanel = () => {
    if (showAccessWarning) {
      return renderWarning()
    }
    if (isLoading) {
      return renderSkeleton()
    }
    if (isError) {
      return renderError()
    }
    return renderEditor()
  }

  return (
    <>
      <Header />
      <main className="bg-[#fff7ed]">
        <section className="relative overflow-hidden pb-24">
          <div className="absolute inset-0 bg-gradient-to-br from-white via-[#fffbf5] to-[#fdebd3]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(255,176,31,0.2),transparent_60%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_right,rgba(254,215,170,0.28),transparent_65%)]" />
          <div className="relative z-[1] pt-24">
            <section className="container mx-auto px-4">
            <div className="mb-10 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-2">
                <p className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-primary shadow-sm">
                  <Sparkles className="h-3.5 w-3.5" />
                  Hồ sơ học viên
                </p>
                <h1 className="text-3xl font-bold text-slate-900 sm:text-4xl">Xin chào, {displayName}</h1>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Button variant="ghost" className="gap-2 text-primary hover:bg-primary/10" asChild>
                  <Link href="/home">
                    <ArrowLeft className="h-4 w-4" />
                    Quay về trang chủ
                  </Link>
                </Button>
              </div>
            </div>
            <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
              <div className="relative overflow-hidden rounded-3xl border border-white/50 bg-white p-10 shadow-[0_32px_72px_-32px_rgba(255,255,255,0.85)] backdrop-blur-xl">
                <div
                  className="absolute inset-x-16 -top-24 h-48 rounded-full bg-white/70 blur-3xl"
                  aria-hidden="true"
                />
                <div
                  className="absolute -left-20 top-1/3 h-40 w-40 rounded-full bg-white/60 blur-3xl"
                  aria-hidden="true"
                />
                <div className="relative z-[1]">{renderMainPanel()}</div>
              </div>
              <div className="space-y-6">
                <div className="rounded-3xl border border-white/40 bg-white p-8 shadow-[0_32px_72px_-32px_rgba(255,255,255,0.85)] backdrop-blur">
                  <h3 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
                    <Mail className="h-5 w-5 text-primary" />
                    Thông tin liên hệ
                  </h3>
                  <div className="mt-6 space-y-4 text-sm text-slate-600">
                    <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-4 py-3">
                      <span className="flex items-center gap-3 font-medium text-slate-600">
                        <UserCircle2 className="h-4 w-4" />
                        Tên đăng nhập
                      </span>
                      <span
                        className="max-w-[55%] truncate font-semibold text-slate-800"
                        title={usernameValue}
                      >
                        {usernameValue}
                      </span>
                    </div>
                    <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3">
                      <span className="flex items-center gap-3 font-medium text-primary">
                        <Mail className="h-4 w-4" />
                        Email
                      </span>
                      <span
                        className="max-w-[55%] truncate font-semibold text-primary/80"
                        title={emailValue}
                      >
                        {emailValue}
                      </span>
                    </div>
                    <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3">
                      <span className="flex items-center gap-3 font-medium text-orange-500">
                        <Phone className="h-4 w-4" />
                        Số điện thoại
                      </span>
                      <span
                        className="max-w-[55%] truncate font-semibold text-orange-500/80"
                        title={phoneValue}
                      >
                        {phoneValue}
                      </span>
                    </div>
                    <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-4 py-3">
                      <span className="flex items-center gap-3 font-medium text-slate-700">
                        <Calendar className="h-4 w-4" />
                        Ngày sinh
                      </span>
                      <span className="font-semibold text-slate-600">{dateOfBirthValue}</span>
                    </div>
                  </div>
                </div>
                <StudentBankAccountCard disabled={showAccessWarning} />
                <div className="rounded-3xl border border-orange-100 bg-white p-8 shadow-[0_24px_54px_-24px_rgba(255,255,255,0.8)]">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1">
                      <h3 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
                        <PencilLine className="h-5 w-5 text-orange-500" />
                        Môn học đã chọn
                      </h3>
                      <p className="text-sm text-slate-600">
                        Các môn bạn đang muốn cải thiện trên Edufy.
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleOpenNeedsModal}
                      disabled={showAccessWarning || isLoadingPreferences}
                      className="gap-2 border-orange-200 text-orange-600 hover:border-orange-300 hover:bg-orange-50 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <PencilLine className="h-4 w-4" />
                      Chỉnh sửa
                    </Button>
                  </div>

                  <div className="mt-5 space-y-3 text-sm text-slate-700">
                    {showAccessWarning ? (
                      <p>Bạn cần đăng nhập để xem và cập nhật danh sách môn học.</p>
                    ) : isLoadingPreferences ? (
                      <div className="space-y-2">
                        <div className="h-3 w-1/2 animate-pulse rounded-full bg-orange-100" />
                        <div className="h-9 w-full animate-pulse rounded-2xl bg-orange-50" />
                        <div className="h-9 w-2/3 animate-pulse rounded-2xl bg-orange-50" />
                      </div>
                    ) : isPreferencesError ? (
                      <div className="flex items-center justify-between gap-3 rounded-2xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-destructive">
                        <span>Không thể tải danh sách môn học. Vui lòng thử lại.</span>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive underline-offset-4 hover:bg-destructive/10"
                          onClick={() => void refetchPreferences()}
                        >
                          Thử lại
                        </Button>
                      </div>
                    ) : subjectPreferences.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-orange-200 bg-orange-50 px-4 py-4 text-orange-700">
                        <p className="font-semibold">Bạn chưa chọn môn học nào.</p>
                        <p className="text-sm">Nhấn "Chỉnh sửa" để thêm những môn bạn muốn cải thiện.</p>
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {subjectPreferences.map((subject) => (
                          <span
                            key={subject.id}
                            className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-sm font-semibold text-orange-700 shadow-[0_10px_25px_-20px_rgba(255,165,0,0.6)]"
                          >
                            <span className="h-1.5 w-1.5 rounded-full bg-orange-400" aria-hidden="true" />
                            {subject.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                <div className="rounded-3xl border border-primary/20 bg-white p-8 shadow-[0_24px_54px_-24px_rgba(255,255,255,0.8)]">
                  <div className="space-y-5">
                    <div className="flex items-center gap-3 text-primary">
                      <Sparkles className="h-5 w-5" />
                      <span className="text-sm font-semibold uppercase tracking-[0.3em]">
                        Bí kíp hồ sơ
                      </span>
                    </div>
                    <h4 className="text-xl font-semibold text-slate-900">
                      Hồ sơ đầy đủ giúp bạn kết nối với gia sư nhanh hơn
                    </h4>
                    <ul className="space-y-3 text-sm text-slate-600">
                      <li className="flex items-start gap-3">
                        <ShieldCheck className="mt-0.5 h-4 w-4 text-primary" />
                        <span>Giữ email và số điện thoại chính xác để nhận thông báo tức thì.</span>
                      </li>
                      <li className="flex items-start gap-3">
                        <Calendar className="mt-0.5 h-4 w-4 text-orange-500" />
                        <span>Cập nhật ngày sinh để hệ thống gợi ý lộ trình học phù hợp độ tuổi.</span>
                      </li>
                      <li className="flex items-start gap-3">
                        <UploadCloud className="mt-0.5 h-4 w-4 text-slate-600" />
                        <span>Ảnh đại diện thân thiện giúp gia sư ghi nhớ và hỗ trợ bạn tốt hơn.</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
        </section>
      </main>
      <StudentNeedsModal
        isOpen={isNeedsModalOpen}
        onSkip={handleCloseNeedsModal}
        onSave={handlePreferencesSaved}
        accountId={accountId}
      />
      <Footer />
    </>
  )
}

export default ProfilePage
