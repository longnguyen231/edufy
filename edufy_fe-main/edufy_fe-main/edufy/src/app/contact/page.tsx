"use client"

import { FormEvent, useState } from "react"
import Link from "next/link"
import {
  ArrowRight,
  Clock,
  HeartHandshake,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react"
import { useMutation, useQuery } from "@tanstack/react-query"
import { toast } from "sonner"

import Header from "@/src/component/Header"
import Footer from "@/src/component/Footer"
import { useAuth } from "@/src/hook/useAuth"
import studentService from "@/src/service/student"
import supportService from "@/src/service/support"
import type { StudentProfile } from "@/src/type/student"
import type { SupportRequestPayload } from "@/src/type/support"

const contactChannels = [
  {
    icon: Phone,
    title: "Hotline hỗ trợ",
    description: "Đội ngũ tư vấn viên luôn sẵn sàng 08:00 - 22:00 hằng ngày",
    value: "1900 8666",
    action: "Gọi ngay",
    href: "tel:19008666",
  },
  {
    icon: Mail,
    title: "Email chăm sóc",
    description: "Chúng tôi phản hồi trong vòng 24h cho mọi yêu cầu",
    value: "hello@edufy.vn",
    action: "Gửi email",
    href: "mailto:hello@edufy.vn",
  },
  {
    icon: MapPin,
    title: "Văn phòng Hà Nội",
    description: "Tầng 10, Số 45, Đường Nguyễn Khánh Toàn, Cầu Giấy",
    value: "Xem bản đồ",
    action: "Chỉ đường",
    href: "https://maps.google.com",
  },
]

const aboutHighlights = [
  {
    icon: Users,
    label: "Học viên đang học",
    value: "20.000+",
    caption: "Tin tưởng Edufy mỗi ngày",
  },
  {
    icon: Sparkles,
    label: "Gia sư được chọn",
    value: "1.500+",
    caption: "Kiểm duyệt 3 bước nghiêm ngặt",
  },
  {
    icon: ShieldCheck,
    label: "Tỉ lệ hài lòng",
    value: "97%",
    caption: "Đo lường sau từng buổi học",
  },
]

const values = [
  {
    title: "Sứ mệnh",
    description:
      "Kết nối người học với gia sư phù hợp nhất bằng công nghệ cá nhân hoá lộ trình và hệ thống đánh giá minh bạch.",
  },
  {
    title: "Tầm nhìn",
    description:
      "Trở thành nền tảng gia sư số 1 Việt Nam về trải nghiệm và chất lượng, giúp mọi người chạm tới ước mơ giáo dục.",
  },
  {
    title: "Giá trị cốt lõi",
    description:
      "Chính trực - Tận tâm - Đổi mới. Ba giá trị dẫn đường cho mọi quyết định sản phẩm và dịch vụ của Edufy.",
  },
]

const supportSteps = [
  {
    title: "Tiếp nhận nhu cầu",
    description: "Bạn gửi yêu cầu, đội ngũ Edufy gọi lại trong 15 phút để thấu hiểu vấn đề.",
  },
  {
    title: "Thiết kế giải pháp",
    description: "Chuyên gia học thuật đề xuất gia sư, lộ trình và chi phí minh bạch.",
  },
  {
    title: "Đồng hành & phản hồi",
    description: "Chúng tôi theo sát tiến độ, chủ động nhắc lịch và xử lý phản hồi trong 24h.",
  },
]

type ContactFormValues = {
  fullName: string
  phone: string
  email: string
  message: string
}

type ContactFormErrors = Partial<Record<keyof ContactFormValues, string>>

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const VIETNAM_PHONE_REGEX = /^(0|\+84)(3|5|7|8|9)[0-9]{8}$/

const validateSupportRequest = (payload: SupportRequestPayload): ContactFormErrors => {
  const errors: ContactFormErrors = {}
  if (!payload.fullName) {
    errors.fullName = "Họ và tên không được để trống"
  }
  if (!payload.phone) {
    errors.phone = "Số điện thoại không được để trống"
  } else if (payload.phone.length < 10 || payload.phone.length > 12) {
    errors.phone = "Số điện thoại phải từ 10 đến 12 ký tự"
  } else if (!VIETNAM_PHONE_REGEX.test(payload.phone)) {
    errors.phone = "Số điện thoại không đúng định dạng Việt Nam"
  }
  if (!payload.email) {
    errors.email = "Email không được để trống"
  } else if (!EMAIL_REGEX.test(payload.email)) {
    errors.email = "Email không đúng định dạng"
  }
  if (!payload.message) {
    errors.message = "Nội dung yêu cầu không được để trống"
  }
  return errors
}

const ContactPage = () => {
  const { isAuthenticated, user } = useAuth()
  const accountId = user?.id ?? null
  const profileHref = accountId ? `/profile/${accountId}` : "/profile"

  const [formValues, setFormValues] = useState<ContactFormValues>({
    fullName: "",
    phone: "",
    email: "",
    message: "",
  })
  const [formErrors, setFormErrors] = useState<ContactFormErrors>({})
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false)
  const hasValidationErrors = Object.keys(formErrors).length > 0
  const shouldShowFieldErrors = hasAttemptedSubmit && hasValidationErrors

  const clearFieldError = (field: keyof ContactFormValues) => {
    setFormErrors((previous) => {
      if (!previous[field]) {
        return previous
      }
      const next = { ...previous }
      delete next[field]
      return next
    })
  }

  const updateFormField = (field: keyof ContactFormValues, value: string) => {
    setFormValues((previous) => ({
      ...previous,
      [field]: value,
    }))
    clearFieldError(field)
  }

  const {
    data: profile,
    isLoading: isProfileLoading,
  } = useQuery<StudentProfile>({
    queryKey: ["contact", "student-profile", accountId],
    queryFn: () => studentService.getStudentProfile(accountId!),
    enabled: Boolean(accountId),
    staleTime: 5 * 60 * 1000,
  })

  const emailFromAccount = profile?.email ?? user?.email ?? ""
  const phoneFromAccount = profile?.phone ?? ""
  const shouldLockEmail = Boolean(isAuthenticated && emailFromAccount)
  const shouldLockPhone = Boolean(isAuthenticated && phoneFromAccount)
  const resolvedEmail = shouldLockEmail ? emailFromAccount : formValues.email
  const resolvedPhone = shouldLockPhone ? phoneFromAccount : formValues.phone
  const trimmedFullName = formValues.fullName.trim()
  const trimmedMessage = formValues.message.trim()
  const trimmedPhone = resolvedPhone.trim()
  const trimmedEmail = resolvedEmail.trim()
  const isFormComplete = Boolean(trimmedFullName && trimmedPhone && trimmedEmail && trimmedMessage)
  const isContactInfoLoading = Boolean(isAuthenticated && accountId && isProfileLoading)

  const supportMutation = useMutation({
    mutationFn: (payload: SupportRequestPayload) =>
      supportService.submitSupportRequest(payload, {
        authenticated: Boolean(isAuthenticated),
      }),
    onSuccess: () => {
      toast.success("Gửi yêu cầu thành công", {
        description: "Edufy sẽ liên hệ bạn trong thời gian sớm nhất.",
      })
      setFormValues((previous) => ({
        fullName: "",
        phone: shouldLockPhone ? previous.phone : "",
        email: shouldLockEmail ? previous.email : "",
        message: "",
      }))
      setFormErrors({})
      setHasAttemptedSubmit(false)
    },
    onError: (error) => {
      const message =
        error instanceof Error ? error.message : "Không thể gửi yêu cầu hỗ trợ. Vui lòng thử lại."
      toast.error("Gửi yêu cầu thất bại", { description: message })
    },
  })

  const handleSubmitSupport = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setHasAttemptedSubmit(true)
    const payload: SupportRequestPayload = {
      fullName: formValues.fullName.trim(),
      phone: (shouldLockPhone ? phoneFromAccount : formValues.phone).trim(),
      email: (shouldLockEmail ? emailFromAccount : formValues.email).trim(),
      message: formValues.message.trim(),
    }

    const errors = validateSupportRequest(payload)
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors)
      const firstErrorMessage = Object.values(errors)[0]
      if (firstErrorMessage) {
        toast.error("Thông tin chưa hợp lệ", { description: firstErrorMessage })
      }
      return
    }

    setFormErrors({})
    supportMutation.mutate(payload)
  }

  const isSubmittingSupport = supportMutation.isPending

  return (
    <>
      <Header />
      <main className="bg-[#fff7ed] text-slate-900">
      <section className="relative overflow-hidden bg-gradient-to-br from-white via-[#fff9f3] to-[#ffe6cc]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(255,180,71,0.15),transparent_55%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom,_rgba(255,122,122,0.18),transparent_60%)]" />
        <div className="relative z-[1] container mx-auto flex flex-col gap-8 px-4 py-20 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-6 text-left lg:max-w-2xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/60 bg-white/70 px-4 py-1 text-xs font-semibold uppercase tracking-[0.3em] text-primary shadow-sm">
              <Sparkles className="h-4 w-4" />
              Đồng hành cùng phụ huynh & học viên
            </p>
            <h1 className="text-3xl font-bold leading-tight text-slate-900 sm:text-4xl lg:text-5xl">
              Liên hệ Edufy & tìm hiểu câu chuyện của chúng tôi
            </h1>
            <p className="text-base text-slate-600 sm:text-lg">
              Đội ngũ Edufy luôn sẵn sàng lắng nghe, tư vấn và đồng hành trên mọi hành trình học tập. Hãy kết nối ngay để nhận hỗ trợ tốt nhất.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="#contact-form"
                className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/30 transition hover:bg-primary/90"
              >
                Gửi yêu cầu tư vấn
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="#about-us"
                className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white px-6 py-3 text-sm font-semibold text-orange-600 transition hover:bg-orange-50"
              >
                Khám phá về Edufy
              </Link>
            </div>
          </div>
          <div className="grid w-full gap-4 rounded-3xl border border-white/40 bg-white/80 p-6 shadow-[0_32px_72px_-32px_rgba(255,255,255,0.9)] backdrop-blur-xl sm:grid-cols-2 lg:max-w-lg">
            {aboutHighlights.map((item) => (
              <div
                key={item.label}
                className="flex flex-col gap-2 rounded-2xl border border-dashed border-orange-200/80 bg-white/90 p-4 text-left"
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-orange-500">
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </div>
                <p className="text-3xl font-bold text-slate-900">{item.value}</p>
                <p className="text-xs text-slate-500">{item.caption}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="about-us" className="container mx-auto grid gap-10 px-4 py-16 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-6 rounded-3xl border border-white/60 bg-white p-8 shadow-[0_32px_72px_-32px_rgba(255,255,255,0.85)]">
          <p className="text-xs font-semibold uppercase tracking-[0.35em] text-primary">Về chúng tôi</p>
          <h2 className="text-3xl font-semibold text-slate-900">Edufy – nền tảng gia sư trưởng thành từ niềm tin phụ huynh</h2>
          <p className="text-base text-slate-600">
            Hơn 7 năm xây dựng và phát triển, chúng tôi kết nối hàng chục nghìn học viên với các gia sư giàu kinh nghiệm, mang đến lộ trình cá nhân hoá nhờ dữ liệu học tập và đội ngũ cố vấn học thuật.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            {values.map((value) => (
              <div key={value.title} className="rounded-2xl border border-orange-100 bg-orange-50/60 p-5">
                <p className="text-sm font-semibold uppercase tracking-wide text-orange-500">{value.title}</p>
                <p className="mt-2 text-sm text-slate-600">{value.description}</p>
              </div>
            ))}
          </div>
          <div className="rounded-2xl border border-primary/30 bg-primary/5 p-5 text-sm text-primary">
            <p>
              "Edufy tin rằng mỗi học viên đều xứng đáng với một người thầy phù hợp và một lộ trình học được may đo riêng biệt. Chúng tôi làm việc mỗi ngày để biến điều đó thành hiện thực." – Đội ngũ sáng lập Edufy
            </p>
          </div>
        </div>
        <div className="space-y-6 rounded-3xl border border-white/50 bg-white p-8 shadow-[0_32px_72px_-32px_rgba(255,255,255,0.85)]">
          <div className="flex items-center gap-3 text-primary">
            <HeartHandshake className="h-5 w-5" />
            <span className="text-sm font-semibold uppercase tracking-[0.3em]">Quy trình hỗ trợ</span>
          </div>
          <div className="space-y-4">
            {supportSteps.map((step, index) => (
              <div
                key={step.title}
                className="flex gap-4 rounded-2xl border border-dashed border-slate-100/80 bg-slate-50/70 p-5"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                  0{index + 1}
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-slate-900">{step.title}</p>
                  <p className="text-sm text-slate-600">{step.description}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white/90 p-5 text-sm text-slate-600">
            <p>
              Mọi luồng hỗ trợ đều được ghi nhận trong hệ thống CRM và đánh giá định kỳ để đảm bảo trải nghiệm đồng nhất như nhau giữa online và offline.
            </p>
          </div>
        </div>
      </section>

      <section className="container mx-auto grid gap-8 px-4 pb-6">
        <h2 className="text-2xl font-semibold text-slate-900">Kênh liên hệ nhanh</h2>
        <div className="grid gap-6 md:grid-cols-3">
          {contactChannels.map((channel) => (
            <div key={channel.title} className="flex h-full flex-col gap-4 rounded-3xl border border-white/70 bg-white p-6 shadow-[0_24px_54px_-24px_rgba(255,255,255,0.8)]">
              <div className="flex items-center gap-3 text-primary">
                <channel.icon className="h-5 w-5" />
                <p className="text-sm font-semibold uppercase tracking-wide">{channel.title}</p>
              </div>
              <p className="text-base font-semibold text-slate-900">{channel.value}</p>
              <p className="flex-1 text-sm text-slate-600">{channel.description}</p>
              <Link
                href={channel.href}
                className="inline-flex items-center gap-2 text-sm font-semibold text-primary transition hover:text-primary/80"
              >
                {channel.action}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ))}
        </div>
      </section>

      <section id="contact-form" className="container mx-auto grid gap-8 px-4 pb-20 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-3xl border border-primary/20 bg-white p-8 shadow-[0_32px_72px_-32px_rgba(255,255,255,0.85)]">
          <div className="mb-6 space-y-2">
            <p className="inline-flex items-center gap-2 rounded-full bg-primary/5 px-3 py-1 text-xs font-semibold uppercase tracking-[0.35em] text-primary">
              <MessageCircle className="h-4 w-4" />
              Gửi thông tin cho Edufy
            </p>
            <h3 className="text-2xl font-semibold text-slate-900">Chúng tôi sẽ liên hệ lại trong 15 phút</h3>
            <p className="text-sm text-slate-600">Điền biểu mẫu dưới đây, tư vấn viên Edufy sẽ gọi điện xác nhận lịch hẹn.</p>
          </div>
          <form className="grid gap-4" onSubmit={handleSubmitSupport}>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-semibold text-slate-700">
                Họ và tên
                <input
                  type="text"
                  name="fullName"
                  value={formValues.fullName}
                  onChange={(event) => updateFormField("fullName", event.target.value)}
                  aria-invalid={shouldShowFieldErrors && Boolean(formErrors.fullName)}
                  className="mt-2 w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
                  placeholder="Nguyễn Minh An"
                />
                {shouldShowFieldErrors && formErrors.fullName ? (
                  <p className="mt-1 text-xs font-medium text-red-500">{formErrors.fullName}</p>
                ) : null}
              </label>
              <label className="text-sm font-semibold text-slate-700">
                Số điện thoại
                {isContactInfoLoading && (
                  <span className="ml-2 text-xs font-normal text-slate-500">Đang đồng bộ...</span>
                )}
                <input
                  type="tel"
                  name="phone"
                  value={resolvedPhone}
                  onChange={
                    shouldLockPhone ? undefined : (event) => updateFormField("phone", event.target.value)
                  }
                  readOnly={shouldLockPhone}
                  aria-invalid={shouldShowFieldErrors && Boolean(formErrors.phone)}
                  className={`mt-2 w-full rounded-2xl border border-slate-200 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 ${shouldLockPhone ? "cursor-not-allowed bg-slate-100/80 text-slate-500" : "bg-slate-50 text-slate-800"}`}
                  placeholder="09xx xxx xxx"
                />
                {shouldShowFieldErrors && formErrors.phone ? (
                  <p className="mt-1 text-xs font-medium text-red-500">{formErrors.phone}</p>
                ) : null}
              </label>
            </div>
            <label className="text-sm font-semibold text-slate-700">
              Email
              {isContactInfoLoading && (
                <span className="ml-2 text-xs font-normal text-slate-500">Đang đồng bộ...</span>
              )}
              <input
                type="email"
                name="email"
                value={resolvedEmail}
                onChange={
                  shouldLockEmail ? undefined : (event) => updateFormField("email", event.target.value)
                }
                readOnly={shouldLockEmail}
                aria-invalid={shouldShowFieldErrors && Boolean(formErrors.email)}
                className={`mt-2 w-full rounded-2xl border border-slate-200 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 ${shouldLockEmail ? "cursor-not-allowed bg-slate-100/80 text-slate-500" : "bg-slate-50 text-slate-800"}`}
                placeholder="ban@edufy.vn"
              />
              {shouldShowFieldErrors && formErrors.email ? (
                <p className="mt-1 text-xs font-medium text-red-500">{formErrors.email}</p>
              ) : null}
              {(shouldLockEmail || shouldLockPhone) && (
                <p className="mt-2 text-xs font-semibold text-slate-500">
                  Thông tin liên hệ được đồng bộ từ {" "}
                  <Link href={profileHref} className="text-primary underline-offset-2 hover:underline">
                    trang hồ sơ của bạn
                  </Link>
                  . Muốn chỉnh sửa? Hãy cập nhật tại đó.
                </p>
              )}
            </label>
            <label className="text-sm font-semibold text-slate-700">
              Nhu cầu hỗ trợ
              <textarea
                name="message"
                rows={5}
                value={formValues.message}
                onChange={(event) => updateFormField("message", event.target.value)}
                aria-invalid={shouldShowFieldErrors && Boolean(formErrors.message)}
                className="mt-2 w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
                placeholder="Ví dụ: cần tìm gia sư Toán lớp 9 tại Hà Nội..."
              />
              {shouldShowFieldErrors && formErrors.message ? (
                <p className="mt-1 text-xs font-medium text-red-500">{formErrors.message}</p>
              ) : null}
            </label>
            <button
              type="submit"
              disabled={
                !isFormComplete ||
                isSubmittingSupport ||
                isContactInfoLoading ||
                hasValidationErrors
              }
              className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/30 transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:bg-primary/60"
            >
              {isSubmittingSupport ? "Đang gửi..." : "Gửi yêu cầu"}
              <ArrowRight className="h-4 w-4" />
            </button>
            <p className="text-xs text-slate-500">
              Khi bấm gửi, bạn đồng ý với <Link href="/terms" className="font-semibold text-primary">chính sách bảo mật dữ liệu</Link> của Edufy.
            </p>
          </form>
        </div>
        <div className="space-y-6 rounded-3xl border border-white/70 bg-white p-8 shadow-[0_32px_72px_-32px_rgba(255,255,255,0.85)]">
          <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/80 p-6 text-sm text-slate-600">
            <p>
              "Edufy chú trọng phản hồi đa kênh: hotline, email, chat trực tuyến và mạng xã hội. Mỗi phản ánh đều được gán mã SLA để theo dõi tiến độ xử lý cho đến khi bạn hài lòng." – Bộ phận CSKH Edufy
            </p>
          </div>
          <div className="space-y-4">
            <div className="flex items-center gap-3 text-primary">
              <Clock className="h-5 w-5" />
              <p className="text-sm font-semibold uppercase tracking-[0.3em]">Khung giờ làm việc</p>
            </div>
            <div className="rounded-2xl border border-orange-100 bg-orange-50/70 p-5">
              <p className="text-sm font-semibold text-slate-900">Thứ 2 - Thứ 6</p>
              <p className="text-sm text-slate-600">08:00 - 22:00</p>
            </div>
            <div className="rounded-2xl border border-orange-100 bg-orange-50/70 p-5">
              <p className="text-sm font-semibold text-slate-900">Thứ 7 - Chủ nhật</p>
              <p className="text-sm text-slate-600">09:00 - 21:00</p>
            </div>
          </div>
          <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-5 text-sm text-slate-600">
            <p>
              Ngoài giờ hành chính, bạn có thể gửi tin nhắn qua chat nổi ở góc màn hình. Bot thông minh sẽ ghi nhận yêu cầu và ưu tiên chuyển đến tư vấn viên phù hợp nhất vào ca trực sớm nhất.
            </p>
          </div>
        </div>
      </section>
      </main>
      <Footer />
    </>
  )
}

export default ContactPage
