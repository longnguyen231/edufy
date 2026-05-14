"use client"

import Link from "next/link"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { FieldErrors, useForm } from "react-hook-form"
import { ChangeEvent, FormEvent, useCallback, useEffect, useMemo, useState } from "react"
import { z } from "zod"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "sonner"
import { format, parseISO } from "date-fns"
import {
  BarChart3,
  Calendar,
  Camera,
  FileDown,
  Loader2,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Save,
  ShieldCheck,
  Sparkles,
  PencilLine,
} from "lucide-react"

import { Button } from "@/src/component/ui/Button"
import { CardDescription } from "@/src/component/ui/Card"
import { Label } from "@/src/component/ui/Label"
import ChangePasswordSection from "@/src/component/account/ChangePasswordSection"
import { extractServerMessage } from "@/src/util/error"
import tutorService from "@/src/service/tutor"
import type { TutorEngagementStats, TutorProfile, UpdateTutorProfilePayload } from "@/src/type/tutor"
import preferenceService from "@/src/service/preferences"
import type { Preferences } from "@/src/type/student"
import TutorNeedsModal from "@/src/component/tutor/TutorNeedsModal"
import TutorBankAccountCard from "@/src/component/tutor/TutorBankAccountCard"
import { Input } from "@/src/component/ui/Input"
import { TUTOR_AVATAR_QUERY_KEY } from "@/src/constant/queryKeys"
import { useS3Upload } from "@/src/hook/useS3Upload"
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
  if (!value) {
    return "Chưa cập nhật"
  }
  try {
    const parsed = parseISO(value)
    return format(parsed, "dd/MM/yyyy")
  } catch {
    return value
  }
}

const NAME_PATTERN = /^[\p{L}\s'-]+$/u
const AVATAR_URL_PATTERN = /^(https?:\/\/).+\.(jpg|jpeg|png|gif|webp)$/i
const LOCAL_AVATAR_PLACEHOLDER = "__LOCAL_AVATAR_FILE__"
const AVATAR_FILE_PATTERN = /\.(jpg|jpeg|png|gif|webp)$/i
const PHONE_NUMBER_PATTERN = /^(?:\+?84|0)(3|5|7|8|9)\d{8}$/
const buildInitials = (value?: string | null) => {
  if (!value) {
    return "E"
  }
  const chars = value
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part.charAt(0)?.toUpperCase())
    .filter(Boolean)
  return chars.slice(0, 2).join("") || "E"
}

const PROFILE_NARRATIVE_MAX_LENGTH = 2000

const resolveTutorNarrativeField = (value?: string | null) => {
  const trimmed = value?.trim()
  return trimmed && trimmed.length > 0 ? trimmed : "Chưa cập nhật"
}

const normalizeOptionalNarrative = (value?: string | null) => {
  const trimmed = value?.trim() ?? ""
  return trimmed.length > 0 ? trimmed : null
}

const tutorProfileSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập tên")
    .max(50, "Tên tối đa 50 ký tự")
    .regex(NAME_PATTERN, "Tên chỉ chứa chữ cái, khoảng trắng, dấu ' hoặc -."),
  lastName: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập họ")
    .max(50, "Họ tối đa 50 ký tự")
    .regex(NAME_PATTERN, "Họ chỉ chứa chữ cái, khoảng trắng, dấu ' hoặc -."),
  phoneNumber: z
    .string()
    .optional()
    .refine((value) => {
      if (!value) {
        return true
      }
      const trimmed = value.trim()
      if (!trimmed) {
        return true
      }
      return PHONE_NUMBER_PATTERN.test(trimmed)
    }, {
      message: "Số điện thoại không hợp lệ",
    }),
  address: z
    .string()
    .trim()
    .max(255, "Địa chỉ không được dài quá 255 ký tự")
    .optional(),
  description: z
    .string()
    .trim()
    .max(500, "Giới thiệu tối đa 500 ký tự")
    .optional(),
  dateOfBirth: z
    .string()
    .optional()
    .superRefine((value, ctx) => {
      if (!value?.trim()) {
        return
      }
      const normalized = value.includes("T") ? value : `${value}T00:00:00.000Z`
      const parsedDate = new Date(normalized)
      if (Number.isNaN(parsedDate.getTime())) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Ngày sinh không hợp lệ" })
        return
      }
      if (parsedDate.getTime() >= Date.now()) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Ngày sinh phải là một ngày trong quá khứ" })
      }
    }),
  avatar: z
    .string()
    .trim()
    .max(255, "Link ảnh avatar không được dài quá 255 ký tự")
    .optional()
    .refine((value) => !value || value === LOCAL_AVATAR_PLACEHOLDER || AVATAR_URL_PATTERN.test(value), {
      message: "Avatar phải là URL hợp lệ sau khi tải lên.",
    }),
  strength: z
    .string()
    .trim()
    .max(PROFILE_NARRATIVE_MAX_LENGTH, "Điểm mạnh không được dài quá 2000 ký tự")
    .optional(),
  weakness: z
    .string()
    .trim()
    .max(PROFILE_NARRATIVE_MAX_LENGTH, "Điểm yếu không được dài quá 2000 ký tự")
    .optional(),
  experience: z
    .string()
    .trim()
    .max(PROFILE_NARRATIVE_MAX_LENGTH, "Kinh nghiệm không được dài quá 2000 ký tự")
    .optional(),
})

type TutorProfileFormValues = z.infer<typeof tutorProfileSchema>

const mapProfileToFormValues = (profile: TutorProfile | null): TutorProfileFormValues => ({
  firstName: profile?.firstName ?? "",
  lastName: profile?.lastName ?? "",
  phoneNumber: profile?.phoneNumber ?? "",
  address: profile?.address ?? "",
  description: profile?.description ?? "",
  strength: profile?.strength ?? "",
  weakness: profile?.weakness ?? "",
  experience: profile?.experience ?? "",
  dateOfBirth:
    profile?.dateOfBirth && !Number.isNaN(Date.parse(profile.dateOfBirth))
      ? format(parseISO(profile.dateOfBirth), "yyyy-MM-dd")
      : "",
  avatar: profile?.avatar ?? "",
})

const isSupportedAvatarFile = (file: File | null) => {
  if (!file) {
    return false
  }
  const fileName = file.name?.toLowerCase() ?? ""
  if (!AVATAR_FILE_PATTERN.test(fileName)) {
    return false
  }
  if (file.type && !file.type.startsWith("image/")) {
    return false
  }
  return true
}

type TutorProfilePageProps = {
  params: {
    id: string
  }
}

const AVATAR_UPLOAD_TIMEOUT_MS = 45_000

const TutorProfilePage = ({ params }: TutorProfilePageProps) => {
  const routeTutorId = extractTutorIdFromParam(params.id)
  const queryAccountId = routeTutorId
  const queryClient = useQueryClient()
  const [isNeedsModalOpen, setIsNeedsModalOpen] = useState(false)
  const {
    register: registerProfile,
    handleSubmit: handleSubmitProfile,
    reset: resetProfileForm,
    setValue,
    watch: watchProfile,
    clearErrors,
    formState: { errors: profileErrors, isDirty: isProfileDirty, isSubmitting: isProfileSubmitting },
  } = useForm<TutorProfileFormValues>({
    resolver: zodResolver(tutorProfileSchema),
    defaultValues: mapProfileToFormValues(null),
    mode: "onChange",
  })
  const {
    file: avatarFile,
    progress: avatarUploadProgress,
    handleChange: handleAvatarChange,
    handleUpload: uploadAvatarFile,
    resetUpload: resetAvatarUpload,
  } = useS3Upload()
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false)
  const {
    data: profile,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery<TutorProfile>({
    queryKey: ["tutor-profile", queryAccountId],
    queryFn: () => tutorService.getTutorProfile(queryAccountId),
    enabled: Boolean(queryAccountId),
  })
  const profileRecordId = profile?.id?.trim() || null
  const canMutateProfile = Boolean(profileRecordId)
  const {
    data: preferences,
    isLoading: isLoadingPreferences,
    isError: isPreferencesError,
    refetch: refetchPreferences,
  } = useQuery<Preferences>({
    queryKey: ["tutor-preferences", queryAccountId],
    queryFn: () => preferenceService.getTutorPreferences(queryAccountId),
    enabled: Boolean(queryAccountId),
    staleTime: 3 * 60 * 1000,
  })
  const {
    data: engagementStats,
    isLoading: statsLoading,
    isError: statsError,
    error: statsErrorDetail,
    refetch: refetchStats,
  } = useQuery<TutorEngagementStats>({
    queryKey: ["tutor-engagement-stats", queryAccountId],
    queryFn: () => tutorService.getTutorEngagementStats(queryAccountId),
    enabled: Boolean(queryAccountId),
    staleTime: 5 * 60 * 1000,
  })

  useEffect(() => {
    if (profile) {
      resetProfileForm(mapProfileToFormValues(profile))
      setAvatarPreview((previous) => {
        if (previous) {
          URL.revokeObjectURL(previous)
        }
        return null
      })
      resetAvatarUpload()
      setIsUploadingAvatar(false)
    }
  }, [profile, resetProfileForm, resetAvatarUpload])

  useEffect(() => {
    return () => {
      if (avatarPreview) {
        URL.revokeObjectURL(avatarPreview)
      }
    }
  }, [avatarPreview])

  const handleAvatarFileInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0] ?? null
    if (selectedFile && !isSupportedAvatarFile(selectedFile)) {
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
    handleAvatarChange(event)
    if (selectedFile) {
      setValue("avatar", LOCAL_AVATAR_PLACEHOLDER, { shouldDirty: true, shouldValidate: false })
      clearErrors("avatar")
    }
  }

  const watchedAvatar = watchProfile("avatar")
  const normalizedWatchedAvatar = watchedAvatar?.trim() ?? ""
  const currentAvatarPreview = avatarPreview || normalizedWatchedAvatar || profile?.avatar || null
  const heroInitials = useMemo(() => buildInitials(profile ? formatFullName(profile) : null), [profile])
  const heroAvatarClasses = useMemo(() => {
    const base = "flex h-36 w-36 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-white text-4xl font-semibold text-primary shadow-sm"
    return base
  }, [])
  const hasAvatarPendingChange = Boolean(avatarFile || avatarPreview)
  const hasPendingProfileChanges = isProfileDirty || hasAvatarPendingChange

  const handleFormSubmitCapture = useCallback((event: FormEvent<HTMLFormElement>) => {
    console.log("[TutorProfile] onSubmitCapture", {
      defaultPrevented: event.defaultPrevented,
      hasProfileId: Boolean(profileRecordId),
    })
  }, [profileRecordId])

  const handleInvalidProfileForm = useCallback((errors: FieldErrors<TutorProfileFormValues>) => {
    console.warn("[TutorProfile] Form validation failed", errors)
    const firstError = Object.values(errors)[0]
    const description = typeof firstError?.message === "string" ? firstError.message : "Vui lòng kiểm tra lại thông tin."
    toast.error("Biểu mẫu chưa hợp lệ", { description })
  }, [])

  const uploadAvatarWithTimeout = useCallback(async () => {
    if (!avatarFile) {
      return null
    }
    let timeoutId: ReturnType<typeof setTimeout> | null = null
    const timeoutPromise = new Promise<string>((_, reject) => {
      timeoutId = setTimeout(() => {
        reject(new Error(`Tải ảnh vượt quá ${AVATAR_UPLOAD_TIMEOUT_MS / 1000}s.`))
      }, AVATAR_UPLOAD_TIMEOUT_MS)
    })
    try {
      return await Promise.race([uploadAvatarFile("tutor-avatars"), timeoutPromise])
    } finally {
      if (timeoutId) {
        clearTimeout(timeoutId)
      }
    }
  }, [avatarFile, uploadAvatarFile])

  const updateProfileMutation = useMutation<TutorProfile, unknown, UpdateTutorProfilePayload>({
    mutationFn: (payload) => {
      if (!profileRecordId) {
        throw new Error("Không tìm thấy mã hồ sơ gia sư để cập nhật.")
      }
      console.log("[TutorProfile] Gửi yêu cầu cập nhật hồ sơ", {
        tutorId: profileRecordId,
        viewId: queryAccountId,
        payload,
      })
      return tutorService.updateTutorProfile(profileRecordId, payload)
    },
    onSuccess: async (updatedProfile) => {
      queryClient.setQueryData(["tutor-profile", queryAccountId], updatedProfile)
      resetProfileForm(mapProfileToFormValues(updatedProfile))
      setAvatarPreview((previous) => {
        if (previous) {
          URL.revokeObjectURL(previous)
        }
        return null
      })
      resetAvatarUpload()
      setIsUploadingAvatar(false)
      if (queryAccountId) {
        await queryClient.invalidateQueries({ queryKey: ["tutor-profile", queryAccountId] })
      }
      await queryClient.invalidateQueries({ queryKey: TUTOR_AVATAR_QUERY_KEY })
      toast.success("Đã cập nhật hồ sơ gia sư.", {
        description: "Thông tin mới đã được lưu.",
      })
    },
    onError: (mutationError: unknown) => {
      const message =
        extractServerMessage(mutationError) || "Không thể cập nhật hồ sơ gia sư lúc này."
      toast.error("Cập nhật thất bại", {
        description: message,
      })
    },
  })

  const handleSubmitProfileForm = async (values: TutorProfileFormValues) => {
    if (!profileRecordId) {
      toast.error("Không thể cập nhật hồ sơ.", {
        description: "Không tìm thấy mã hồ sơ gia sư. Vui lòng tải lại trang và thử lại.",
      })
      return
    }
    console.log("[TutorProfile] Submit handler started", values)
    let dateOfBirth: string | null = null
    if (values.dateOfBirth?.trim()) {
      const candidate = new Date(`${values.dateOfBirth.trim()}T00:00:00.000Z`)
      if (!Number.isNaN(candidate.getTime())) {
        dateOfBirth = candidate.toISOString()
      }
    }

    let avatarUrl = values.avatar?.trim() ?? ""
    const isLocalAvatar = avatarUrl === LOCAL_AVATAR_PLACEHOLDER
    const genderValue = typeof profile?.gender === "number" ? profile.gender : null

    try {
      if (avatarFile) {
        setIsUploadingAvatar(true)
        const uploadedUrl = await uploadAvatarWithTimeout()
        if (uploadedUrl) {
          avatarUrl = uploadedUrl
          setValue("avatar", uploadedUrl, { shouldDirty: true })
        }
      } else if (isLocalAvatar) {
        avatarUrl = ""
      }

      const payload: UpdateTutorProfilePayload = {
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        phoneNumber: values.phoneNumber?.trim() || null,
        address: values.address?.trim() || null,
        description: values.description?.trim() || null,
        strength: normalizeOptionalNarrative(values.strength),
        weakness: normalizeOptionalNarrative(values.weakness),
        experience: normalizeOptionalNarrative(values.experience),
        dateOfBirth,
        avatar: avatarUrl || null,
        gender: genderValue,
      }

      await updateProfileMutation.mutateAsync(payload)
    } catch (error) {
      if (avatarFile) {
        const message = error instanceof Error ? error.message : "Vui lòng thử lại sau."
        toast.error("Không thể tải ảnh đại diện", { description: message })
      }
      throw error
    } finally {
      setIsUploadingAvatar(false)
    }
  }

  const isProfileSaving = updateProfileMutation.isPending || isProfileSubmitting



  const subjectPreferences = preferences?.subjects ?? []

  const handleOpenNeedsModal = () => {
    setIsNeedsModalOpen(true)
  }

  const handleCloseNeedsModal = () => {
    setIsNeedsModalOpen(false)
  }

  const handlePreferencesSaved = () => {
    setIsNeedsModalOpen(false)
    toast.success("Đã lưu môn dạy mong muốn", {
      description: "Danh sách môn dạy của bạn đã được cập nhật.",
    })
    void refetchPreferences()
  }

  const handleResetProfileForm = () => {
    if (!profile) {
      return
    }
    resetProfileForm(mapProfileToFormValues(profile))
    setAvatarPreview((previous) => {
      if (previous) {
        URL.revokeObjectURL(previous)
      }
      return null
    })
    resetAvatarUpload()
    setIsUploadingAvatar(false)
    toast.info("Đã hoàn tác thay đổi hồ sơ.")
  }

  const renderContent = () => {
    if (isLoading) {
      return (
        <CardDescription className="text-base">
          Đang tải hồ sơ gia sư...
        </CardDescription>
      )
    }

    if (isError) {
      return (
        <div className="flex flex-col gap-4">
          <CardDescription className="text-base text-red-600">
            Không thể tải hồ sơ gia sư. Lỗi: {error?.message ?? "Không xác định"}
          </CardDescription>
          <Button onClick={() => refetch()}>Thử tải lại</Button>
        </div>
      )
    }

    if (!profile) {
      return (
        <CardDescription className="text-base">
          Không tìm thấy thông tin gia sư.
        </CardDescription>
      )
    }

    return (
      <div className="space-y-8">
        <section className="rounded-[32px] border border-white/70 bg-white/95 p-8 shadow-[0_32px_72px_-32px_rgba(15,23,42,0.12)] backdrop-blur">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-center">
            <div className="flex flex-1 flex-col gap-6 sm:flex-row sm:items-center">
              <div className="flex flex-col items-center gap-6">
                <div className="relative">
                  <div className={heroAvatarClasses}>
                    {currentAvatarPreview ? (
                      <img
                        src={currentAvatarPreview}
                        alt="Ảnh đại diện gia sư"
                        className="h-full w-full object-cover"
                      />
                    ) : profile?.avatar ? (
                      <img
                        src={profile.avatar}
                        alt="Ảnh đại diện gia sư"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      heroInitials
                    )}
                  </div>
                  <label
                    htmlFor="tutor-avatar-file"
                    className="absolute -bottom-3 right-0 inline-flex cursor-pointer items-center gap-2 rounded-full border border-primary/20 bg-white px-3 py-1 text-xs font-semibold text-primary shadow-[0_16px_32px_-20px_rgba(249,115,22,0.4)] transition hover:bg-primary/5"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    Đổi ảnh
                  </label>
                </div>


                <input
                  id="tutor-avatar-file"
                  type="file"
                  accept=".jpg,.jpeg,.png,.gif,.webp"
                  className="hidden"
                  onChange={handleAvatarFileInputChange}
                />

                <div className="space-y-1 text-center text-xs text-slate-600">
                  {avatarPreview ? (
                    <p className="font-semibold text-primary/80">Đang chờ lưu ảnh mới.</p>
                  ) : avatarFile && !isUploadingAvatar ? (
                    <p className="font-semibold text-primary/80">Đang chờ lưu: {avatarFile.name}</p>
                  ) : null}
                  {isUploadingAvatar ? (
                    <div className="space-y-2">
                      <div className="flex items-center justify-center gap-2 font-semibold text-primary">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        {avatarUploadProgress >= 100
                          ? "Đang hoàn tất lưu hồ sơ..."
                          : `Đang tải ảnh (${avatarUploadProgress}%)`}
                      </div>
                      <div className="h-2 w-40 overflow-hidden rounded-full bg-white/70">
                        <div
                          className="h-full rounded-full bg-primary transition-all"
                          style={{ width: `${Math.min(avatarUploadProgress, 100)}%` }}
                        />
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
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
                <div className="flex flex-wrap gap-3 text-sm text-slate-600">
                  <div className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1 shadow-sm">
                    <Calendar className="h-4 w-4 text-primary" />
                    {formatBirthDate(profile.dateOfBirth)}
                  </div>
                  <div className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1 shadow-sm">
                    <MapPin className="h-4 w-4 text-primary" />
                    {profile.address || "Đang cập nhật"}
                  </div>
                </div>
              </div>
            </div>

            <div className="w-full text-sm text-slate-600 lg:max-w-sm">
              <div className="flex items-center gap-3 rounded-2xl border border-white/60 bg-white/80 px-5 py-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <ShieldCheck className="h-5 w-5" />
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
                {profile.cvUrl ? (
                  <Link
                    href={profile.cvUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-white/70 bg-white px-4 py-3 text-sm font-semibold text-primary shadow-[0_10px_24px_-22px_rgba(15,23,42,0.55)] transition hover:bg-primary/5"
                  >
                    <FileDown className="h-4 w-4" />
                    Tải CV của gia sư
                  </Link>
                ) : null}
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
                <h3 className="text-lg font-semibold text-slate-900">Thế mạnh & kinh nghiệm của bạn</h3>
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

        <section className="rounded-[28px] border border-white/70 bg-white p-6 shadow-[0_26px_60px_-40px_rgba(15,23,42,0.15)]">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <PencilLine className="h-5 w-5 text-primary" />
              <div>
                <p className="text-xs uppercase tracking-[0.35em] text-primary">Chỉnh sửa hồ sơ</p>
                <h3 className="text-lg font-semibold text-slate-900">Thông tin cá nhân</h3>
              </div>
            </div>
            <div className="text-sm text-slate-500">
              Các thay đổi sẽ được lưu và áp dụng cho hồ sơ gia sư.
            </div>
          </div>

          <form
            onSubmitCapture={handleFormSubmitCapture}
            onSubmit={handleSubmitProfile(handleSubmitProfileForm, handleInvalidProfileForm)}
            className="space-y-5"
          >
            <input type="hidden" {...registerProfile("avatar")} />
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="tutor-last-name">Họ</Label>
                <Input
                  id="tutor-last-name"
                  placeholder="Nhập họ"
                  {...registerProfile("lastName")}
                  aria-invalid={Boolean(profileErrors.lastName)}
                />
                {profileErrors.lastName ? (
                  <p className="text-xs text-destructive">{profileErrors.lastName.message}</p>
                ) : null}
              </div>
              <div className="space-y-2">
                <Label htmlFor="tutor-first-name">Tên</Label>
                <Input
                  id="tutor-first-name"
                  placeholder="Nhập tên"
                  {...registerProfile("firstName")}
                  aria-invalid={Boolean(profileErrors.firstName)}
                />
                {profileErrors.firstName ? (
                  <p className="text-xs text-destructive">{profileErrors.firstName.message}</p>
                ) : null}
              </div>
              <div className="space-y-2">
                <Label htmlFor="tutor-phone">Số điện thoại</Label>
                <Input
                  id="tutor-phone"
                  type="tel"
                  inputMode="tel"
                  placeholder="0901234567"
                  {...registerProfile("phoneNumber")}
                  aria-invalid={Boolean(profileErrors.phoneNumber)}
                />
                {profileErrors.phoneNumber ? (
                  <p className="text-xs text-destructive">{profileErrors.phoneNumber.message}</p>
                ) : null}
              </div>
              <div className="space-y-2">
                <Label htmlFor="tutor-dob">Ngày sinh</Label>
                <Input
                  id="tutor-dob"
                  type="date"
                  {...registerProfile("dateOfBirth")}
                  aria-invalid={Boolean(profileErrors.dateOfBirth)}
                />
                {profileErrors.dateOfBirth ? (
                  <p className="text-xs text-destructive">{profileErrors.dateOfBirth.message}</p>
                ) : null}
              </div>
              <div className="space-y-2">
                <Label htmlFor="tutor-address">Địa chỉ</Label>
                <Input
                  id="tutor-address"
                  placeholder="Nhập địa chỉ hiện tại"
                  {...registerProfile("address")}
                  aria-invalid={Boolean(profileErrors.address)}
                />
                {profileErrors.address ? (
                  <p className="text-xs text-destructive">{profileErrors.address.message}</p>
                ) : null}
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="tutor-description">Giới thiệu ngắn</Label>
                <textarea
                  id="tutor-description"
                  rows={3}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-inner transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  placeholder="Tóm tắt kinh nghiệm, phong cách dạy học..."
                  {...registerProfile("description")}
                  aria-invalid={Boolean(profileErrors.description)}
                />
                {profileErrors.description ? (
                  <p className="text-xs text-destructive">{profileErrors.description.message}</p>
                ) : (
                  <p className="text-xs text-slate-500">Thông tin này giúp học viên hiểu hơn về bạn.</p>
                )}
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="tutor-strength">Điểm mạnh</Label>
                <textarea
                  id="tutor-strength"
                  rows={3}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-inner transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  placeholder="Ví dụ: chuyên môn môn Toán, kỹ năng truyền đạt dễ hiểu..."
                  {...registerProfile("strength")}
                  aria-invalid={Boolean(profileErrors.strength)}
                />
                {profileErrors.strength ? (
                  <p className="text-xs text-destructive">{profileErrors.strength.message}</p>
                ) : null}
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="tutor-weakness">Điểm yếu</Label>
                <textarea
                  id="tutor-weakness"
                  rows={3}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-inner transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  placeholder="Bạn đang cải thiện điều gì để dạy tốt hơn?"
                  {...registerProfile("weakness")}
                  aria-invalid={Boolean(profileErrors.weakness)}
                />
                {profileErrors.weakness ? (
                  <p className="text-xs text-destructive">{profileErrors.weakness.message}</p>
                ) : null}
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="tutor-experience">Kinh nghiệm</Label>
                <textarea
                  id="tutor-experience"
                  rows={3}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-inner transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  placeholder="Số năm giảng dạy, thành tích nổi bật, chứng chỉ..."
                  {...registerProfile("experience")}
                  aria-invalid={Boolean(profileErrors.experience)}
                />
                {profileErrors.experience ? (
                  <p className="text-xs text-destructive">{profileErrors.experience.message}</p>
                ) : null}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/80 px-4 py-3 text-sm text-slate-600">
              <span>
                {hasPendingProfileChanges ? "Bạn đang có thay đổi chưa lưu." : "Bạn có thể bấm Lưu bất cứ lúc nào."}
              </span>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleResetProfileForm}
                  disabled={!profile || isProfileSaving || !hasPendingProfileChanges}
                  className="gap-2 border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50 cursor-pointer"
                >
                  <RefreshCw className="h-4 w-4" />
                  Hoàn tác
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isProfileSaving || !canMutateProfile || !hasPendingProfileChanges}
                  className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-70 cursor-pointer"
                >
                  {isProfileSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  {isProfileSaving ? "Đang lưu..." : "Lưu thay đổi"}
                </Button>
              </div>
            </div>
          </form>
        </section>

        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <ChangePasswordSection
            role="tutor"
            description="Duy trì mật khẩu mạnh để bảo vệ phiên dạy và thông tin học viên."
            badgeText="Mã hóa chuẩn Edufy"
            variant="inline"
            className="bg-white"
          />

          <div className="space-y-6">
            <section className="rounded-[28px] border border-slate-100 bg-white p-6 shadow-[0_26px_60px_-36px_rgba(15,23,42,0.25)]">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <BarChart3 className="h-5 w-5 text-primary" />
                  <div>
                    <p className="text-xs uppercase tracking-[0.35em] text-primary">Hiệu suất hôm nay</p>
                    <h3 className="text-lg font-semibold text-slate-900">Đề xuất & Boost</h3>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="gap-2 text-slate-500 hover:text-slate-800"
                  onClick={() => refetchStats()}
                  disabled={statsLoading}
                >
                  <RefreshCw className={statsLoading ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
                  Làm mới
                </Button>
              </div>
              {statsLoading ? (
                <div className="flex items-center gap-2 rounded-2xl border border-slate-100 bg-slate-50/80 px-4 py-3 text-sm text-slate-600">
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  Đang tải thống kê...
                </div>
              ) : statsError ? (
                <div className="space-y-2 rounded-2xl border border-rose-100 bg-rose-50/80 px-4 py-3 text-sm text-rose-600">
                  <p className="font-semibold text-rose-700">Không thể tải thống kê.</p>
                  <p>{statsErrorDetail instanceof Error ? statsErrorDetail.message : "Vui lòng thử lại."}</p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="gap-2 border-rose-200 text-rose-600 hover:border-rose-300 hover:bg-rose-50"
                    onClick={() => refetchStats()}
                  >
                    <RefreshCw className="h-4 w-4" />
                    Thử lại
                  </Button>
                </div>
              ) : engagementStats ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-slate-100 bg-white px-4 py-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-orange-600">Được đề xuất</p>
                    <p className="mt-2 text-3xl font-bold text-orange-700">{engagementStats.recommendedCount ?? 0}</p>
                    <p className="text-xs text-orange-600/80">Số lần được recommend hôm nay</p>
                  </div>
                  <div className="rounded-2xl border border-slate-100 bg-white px-4 py-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-emerald-600">Được boost</p>
                    <p className="mt-2 text-3xl font-bold text-emerald-700">{engagementStats.boostedCount ?? 0}</p>
                    <p className="text-xs text-emerald-600/80">Số lần boost hôm nay</p>
                  </div>
                  <div className="sm:col-span-2 rounded-2xl border border-slate-100 bg-slate-50/80 px-4 py-3 text-xs text-slate-600">
                    Cập nhật lúc:{" "}
                    <span className="font-semibold text-slate-800">
                      {engagementStats.date ? formatBirthDate(engagementStats.date) : "Chưa có dữ liệu"}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-slate-100 bg-slate-50/80 px-4 py-3 text-sm text-slate-600">
                  Chưa có dữ liệu thống kê hôm nay.
                </div>
              )}
            </section>
            <section className="rounded-[28px] border border-white/70 bg-white p-6 shadow-[0_30px_60px_-55px_rgba(15,23,42,0.12)]">
              <div className="flex items-center gap-3">
                <div className="rounded-2xl bg-white/80 p-3 text-primary shadow-inner">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.4em] text-primary">Thông tin nhanh</p>
                  <h3 className="text-xl font-semibold text-slate-900">Tổng quan hồ sơ</h3>
                </div>
              </div>
              <div className="mt-5 grid gap-4 text-sm text-slate-600">
                <div className="flex items-center justify-between rounded-2xl border border-white/60 bg-white/70 px-4 py-3">
                  <span className="font-medium text-slate-500">Tên đăng nhập</span>
                  <span className="font-semibold text-slate-900">{profile.username}</span>
                </div>
                <div className="flex items-center justify-between rounded-2xl border border-white/60 bg-white/70 px-4 py-3">
                  <span className="font-medium text-slate-500">Email</span>
                  <span className="font-semibold text-slate-900">{profile.email}</span>
                </div>
                <div className="flex items-center justify-between rounded-2xl border border-white/60 bg-white/70 px-4 py-3">
                  <span className="font-medium text-slate-500">Số điện thoại</span>
                  <span className="font-semibold text-slate-900">
                    {profile.phoneNumber || "Chưa cập nhật"}
                  </span>
                </div>
              </div>
            </section>

            <TutorBankAccountCard />

            <section className="rounded-[28px] border border-white/70 bg-white p-6 shadow-[0_26px_60px_-36px_rgba(15,23,42,0.12)]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <h3 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
                    <PencilLine className="h-5 w-5 text-orange-500" />
                    Môn dạy đã chọn
                  </h3>
                  <p className="text-sm text-slate-600">Các môn bạn muốn dạy để Edufy đề xuất lớp phù hợp.</p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleOpenNeedsModal}
                  disabled={isLoadingPreferences}
                  className="gap-2 border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <PencilLine className="h-4 w-4" />
                  Chỉnh sửa
                </Button>
              </div>

              <div className="mt-5 space-y-3 text-sm text-slate-700">
                {isLoadingPreferences ? (
                  <div className="space-y-2">
                    <div className="h-3 w-1/2 animate-pulse rounded-full bg-slate-200" />
                    <div className="h-9 w-full animate-pulse rounded-2xl bg-slate-100" />
                    <div className="h-9 w-2/3 animate-pulse rounded-2xl bg-slate-100" />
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
                  <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-4 py-4 text-slate-700">
                    <p className="font-semibold">Bạn chưa chọn môn dạy nào.</p>
                    <p className="text-sm">Nhấn "Chỉnh sửa" để thêm những môn bạn muốn dạy.</p>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {subjectPreferences.map((subject) => (
                      <span
                        key={subject.id}
                        className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-sm font-semibold text-slate-700 shadow-[0_10px_25px_-25px_rgba(15,23,42,0.2)]"
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-slate-400" aria-hidden="true" />
                        {subject.name}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>
      </div>
    )
  }

  return (
    <>
      <main className="bg-[#fff7ed]">
        <section className="relative overflow-hidden pb-20 pt-12">
          <div className="absolute inset-0 bg-gradient-to-br from-white via-[#fffbf5] to-[#fdebd3]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(255,176,31,0.18),transparent_60%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_right,rgba(254,215,170,0.25),transparent_65%)]" />
          <div className="relative z-[1]">
            <div className="container mx-auto flex flex-col gap-6 px-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Link
                  href="/tutor/home"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-primary transition hover:text-primary/80"
                >
                  ← Quay lại trung tâm gia sư
                </Link>
              </div>
              {renderContent()}
            </div>
          </div>
        </section>
      </main>
      <TutorNeedsModal
        isOpen={isNeedsModalOpen}
        onSkip={handleCloseNeedsModal}
        onSave={handlePreferencesSaved}
        accountId={queryAccountId}
      />
    </>
  )
}

export default TutorProfilePage
