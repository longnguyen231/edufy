import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { z } from "zod"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { format } from "date-fns"
import { parseISO } from "date-fns/parseISO"
import { vi } from "date-fns/locale/vi"
import { toast } from "sonner"
import { Loader2, RefreshCw, Star, Trash2, ShieldCheck } from "lucide-react"

import { DeleteFeedbackDialog } from "@/src/component/feedback/DeleteFeedbackDialog"
import { Button } from "@/src/component/ui/Button"
import { Label } from "@/src/component/ui/Label"
import { useAuth } from "@/src/hook/useAuth"
import useConfirm from "@/src/hook/useConfirm"
import { cn } from "@/src/lib/utils"
import feedbackService, { type TutorFeedbackListResponse } from "@/src/service/feedback"
import type { FeedbackCreatePayload, FeedbackUpdatePayload, TutorFeedback } from "@/src/type/feedback"

const FEEDBACK_RATING_SCALE = [1, 2, 3, 4, 5] as const

const feedbackFormSchema = z.object({
  star: z
    .number({
      required_error: "Vui lòng chọn mức sao.",
      invalid_type_error: "Vui lòng chọn mức sao.",
    })
    .min(1, "Tối thiểu 1 sao.")
    .max(5, "Tối đa 5 sao."),
  content: z
    .string()
    .trim()
    .max(500, "Giới hạn tối đa 500 ký tự."),
})

type FeedbackFormValues = z.infer<typeof feedbackFormSchema>

const formatFeedbackDate = (value: string | null | undefined) => {
  if (!value) return "Vừa cập nhật"
  try {
    const parsed = parseISO(String(value))
    return format(parsed, "dd/MM/yyyy HH:mm", { locale: vi })
  } catch {
    return value
  }
}

type SessionFeedbackSectionProps = {
  tutorId?: string | null
  sessionId?: string | null
}

const SessionFeedbackSection = ({ tutorId, sessionId }: SessionFeedbackSectionProps) => {
  const normalizedTutorId = tutorId?.trim() || ""
  const normalizedSessionId = sessionId?.trim() || ""
  const queryClient = useQueryClient()
  const { user, isAuthenticated } = useAuth()
  const confirm = useConfirm()
  const studentAccountId = (user as { id?: string } | null)?.id ?? null
  const normalizedStudentAccountId = studentAccountId ? String(studentAccountId) : null
  const normalizedStudentUsername =
    typeof user?.username === "string" && user.username.trim() ? user.username.trim().toLowerCase() : null
  const isStudent = useMemo(() => {
    if (!user) return false
    const normalizedRole = typeof user.role === "string" ? user.role.toLowerCase() : ""
    if (normalizedRole === "student") return true
    if (Array.isArray(user.roles)) {
      return user.roles.some((role) => typeof role === "string" && role.toLowerCase().includes("student"))
    }
    return false
  }, [user])
  const canModify = Boolean(isAuthenticated && isStudent && studentAccountId)

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FeedbackFormValues>({
    resolver: zodResolver(feedbackFormSchema),
    defaultValues: { star: 0, content: "" },
    mode: "onChange",
  })
  const selectedStar = watch("star") ?? 0
  const [pendingDeleteFeedback, setPendingDeleteFeedback] = useState<TutorFeedback | null>(null)

  const { data, isLoading, isError, error, refetch } = useQuery<TutorFeedbackListResponse>({
    queryKey: ["session-feedbacks", normalizedSessionId],
    queryFn: () =>
      feedbackService.getSessionFeedbacks({
        sessionId: normalizedSessionId,
        page: 0,
        size: 50,
      }),
    enabled: Boolean(normalizedSessionId),
  })

  const feedbacks = data?.items ?? []
  const ownFeedback = useMemo(() => {
    return (
      feedbacks.find((item) => {
        const feedbackStudentId = item.studentAccId ? String(item.studentAccId) : null
        const feedbackStudentUsername =
          typeof item.studentUsername === "string" && item.studentUsername.trim()
            ? item.studentUsername.trim().toLowerCase()
            : null
        return (
          canModify &&
          ((feedbackStudentId && normalizedStudentAccountId && feedbackStudentId === normalizedStudentAccountId) ||
            (feedbackStudentUsername && normalizedStudentUsername && feedbackStudentUsername === normalizedStudentUsername))
        )
      }) ?? null
    )
  }, [feedbacks, canModify, normalizedStudentAccountId, normalizedStudentUsername])

  useEffect(() => {
    if (ownFeedback) {
      setValue("star", ownFeedback.star ?? 0, { shouldValidate: false })
      setValue("content", ownFeedback.content ?? "", { shouldValidate: false })
    } else {
      reset({ star: 0, content: "" })
    }
  }, [ownFeedback, reset, setValue])

  const createFeedbackMutation = useMutation<TutorFeedback, unknown, FeedbackCreatePayload>({
    mutationFn: (payload) => feedbackService.createTutorFeedback(payload),
    onSuccess: () => {
      toast.success("Cảm ơn bạn đã gửi feedback.")
      queryClient.invalidateQueries({ queryKey: ["session-feedbacks", normalizedSessionId] })
      queryClient.invalidateQueries({ queryKey: ["tutor-feedback-average", normalizedTutorId] })
    },
    onError: (mutationError) => {
      const description =
        mutationError instanceof Error ? mutationError.message : "Không thể gửi feedback lúc này. Vui lòng thử lại."
      toast.error("Gửi feedback thất bại", { description })
    },
  })

  const updateFeedbackMutation = useMutation<TutorFeedback, unknown, FeedbackUpdatePayload>({
    mutationFn: (payload) => feedbackService.updateTutorFeedback(payload),
    onSuccess: () => {
      toast.success("Đã cập nhật feedback.")
      queryClient.invalidateQueries({ queryKey: ["session-feedbacks", normalizedSessionId] })
      queryClient.invalidateQueries({ queryKey: ["tutor-feedback-average", normalizedTutorId] })
    },
    onError: (mutationError) => {
      const description =
        mutationError instanceof Error ? mutationError.message : "Không thể cập nhật feedback lúc này. Vui lòng thử lại."
      toast.error("Cập nhật feedback thất bại", { description })
    },
  })

  const deleteFeedbackMutation = useMutation<void, unknown, { feedbackId: string }>({
    mutationFn: ({ feedbackId }) => feedbackService.deleteTutorFeedback(feedbackId),
    onSuccess: () => {
      toast.success("Đã xóa feedback.")
      reset({ star: 0, content: "" })
      setPendingDeleteFeedback(null)
      queryClient.invalidateQueries({ queryKey: ["session-feedbacks", normalizedSessionId] })
      queryClient.invalidateQueries({ queryKey: ["tutor-feedback-average", normalizedTutorId] })
    },
    onError: (mutationError) => {
      const description =
        mutationError instanceof Error ? mutationError.message : "Không thể xóa feedback lúc này. Vui lòng thử lại."
      toast.error("Xóa feedback thất bại", { description })
    },
  })

  const isSubmitting = createFeedbackMutation.isPending || updateFeedbackMutation.isPending
  const isDeleting = deleteFeedbackMutation.isPending
  const deletingId = deleteFeedbackMutation.variables?.feedbackId ?? null

  const onSubmit = (values: FeedbackFormValues) => {
    if (!canModify || !studentAccountId) {
      toast.error("Bạn cần đăng nhập bằng tài khoản học viên để gửi hoặc chỉnh sửa feedback.")
      return
    }
    if (ownFeedback) {
      updateFeedbackMutation.mutate({
        id: String(ownFeedback.id),
        studentAccId: studentAccountId,
        star: values.star,
        content: values.content,
      })
      return
    }
    if (!normalizedSessionId) {
      toast.error("Không xác định được buổi học để gửi feedback.")
      return
    }
    createFeedbackMutation.mutate({
      sessionId: normalizedSessionId,
      studentAccId: studentAccountId,
      star: values.star,
      content: values.content,
    })
  }

  const handleDelete = (feedback: TutorFeedback) => {
    const feedbackStudentId = feedback.studentAccId ? String(feedback.studentAccId) : null
    const feedbackStudentUsername =
      typeof feedback.studentUsername === "string" && feedback.studentUsername.trim()
        ? feedback.studentUsername.trim().toLowerCase()
        : null
    const isOwner =
      canModify &&
      ((feedbackStudentId && normalizedStudentAccountId && feedbackStudentId === normalizedStudentAccountId) ||
        (feedbackStudentUsername && normalizedStudentUsername && feedbackStudentUsername === normalizedStudentUsername))
    if (!isOwner || !feedback?.id) return
    void confirm({
      type: "delete",
      title: "Xóa phản hồi",
      message: "Bạn có chắc chắn muốn xóa phản hồi này?",
      confirmText: "Xóa",
      cancelText: "Hủy",
      onConfirm: async () => {
        await deleteFeedbackMutation.mutateAsync({ feedbackId: String(feedback.id) })
      },
    })
  }

  const handleCloseDeleteDialog = () => {
    setPendingDeleteFeedback(null)
  }

  const handleConfirmDeleteFeedback = async () => {
    if (pendingDeleteFeedback?.id) {
      await deleteFeedbackMutation.mutateAsync({ feedbackId: String(pendingDeleteFeedback.id) })
    }
  }

  return (
    <section className="grid gap-8 rounded-[32px] border border-white/70 bg-white p-8 shadow-[0_26px_60px_-26px_rgba(255,255,255,0.85)] xl:grid-cols-[1.15fr_0.85fr]">
      <div className="space-y-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.35em] text-primary">Đánh giá buổi học</p>
          <h2 className="text-xl font-semibold text-slate-900">Cảm nhận từ học viên</h2>
          <p className="text-sm text-slate-500">Mỗi học viên chỉ gửi một feedback cho buổi học này.</p>
        </div>

        {isLoading && feedbacks.length === 0 ? (
          <div className="flex min-h-[180px] items-center justify-center rounded-3xl border border-slate-100 bg-slate-50/80">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : isError ? (
          <div className="space-y-3 rounded-3xl border border-rose-100 bg-rose-50/90 p-6 text-sm text-rose-600">
            <p className="font-semibold text-rose-700">Không thể tải feedback</p>
            <p>{error instanceof Error ? error.message : "Vui lòng thử lại sau ít phút."}</p>
            <Button
              type="button"
              variant="outline"
              className="gap-2 border-rose-200 text-rose-600 hover:border-rose-300 hover:bg-rose-50"
              onClick={() => refetch()}
            >
              <RefreshCw className="h-4 w-4" />
              Thử tải lại
            </Button>
          </div>
        ) : feedbacks.length === 0 ? (
          <div className="space-y-2 rounded-3xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center text-slate-600">
            <p className="text-base font-semibold text-slate-800">Chưa có phản hồi nào</p>
            <p className="text-sm">Hãy là người đầu tiên chia sẻ trải nghiệm của bạn.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {feedbacks.map((feedback, index) => {
              const studentLabel =
                feedback.studentUsername ? feedback.studentUsername.trim() : "Học viên ẩn danh"
              const feedbackStudentId = feedback.studentAccId ? String(feedback.studentAccId) : null
              const feedbackStudentUsername =
                typeof feedback.studentUsername === "string" && feedback.studentUsername.trim()
                  ? feedback.studentUsername.trim().toLowerCase()
                  : null
              const isOwn =
                canModify &&
                ((feedbackStudentId && normalizedStudentAccountId && feedbackStudentId === normalizedStudentAccountId) ||
                  (feedbackStudentUsername && normalizedStudentUsername && feedbackStudentUsername === normalizedStudentUsername))
              return (
                <div
                  key={`${feedback.id ?? "anonymous"}-${feedback.createdDate ?? index}`}
                  className={cn(
                    "space-y-3 rounded-3xl border p-5 shadow-[0_20px_50px_-40px_rgba(15,23,42,0.6)]",
                    isOwn ? "border-primary/40 bg-primary/5 ring-1 ring-primary/20" : "border-slate-100 bg-white",
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-700">
                        {studentLabel.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{studentLabel}</p>
                        <p className="text-xs text-slate-500">{formatFeedbackDate(feedback.createdDate)}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {isOwn ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.25em] text-primary">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Của bạn
                        </span>
                      ) : null}
                      <div className="flex items-center gap-1 text-amber-500">
                        {FEEDBACK_RATING_SCALE.map((value) => (
                          <Star
                            key={`${feedback.id ?? "anon"}-${value}`}
                            className={`h-4 w-4 ${value <= (feedback.star ?? 0) ? "fill-current" : "text-slate-300"}`}
                          />
                        ))}
                      </div>
                      {isOwn ? (
                        <Button
                          type="button"
                          variant="ghost"
                          className="gap-2 text-sm text-rose-600 hover:text-rose-700"
                          onClick={() => handleDelete(feedback)}
                          disabled={isSubmitting || (isDeleting && deletingId === String(feedback.id))}
                        >
                          {isDeleting && deletingId === String(feedback.id) ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                          Xóa
                        </Button>
                      ) : null}
                    </div>
                  </div>
                  <p className="text-sm text-slate-700 whitespace-pre-wrap break-words break-all">
                    {feedback.content}
                  </p>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <div className="space-y-4 rounded-3xl border border-white/60 bg-white/95 p-6 shadow-inner">
        <div className="flex items-center gap-2">
          <Star className="h-5 w-5 text-amber-500" />
          <div>
            <p className="text-xs uppercase tracking-[0.35em] text-amber-500">Gửi / chỉnh sửa feedback</p>
            <p className="text-base font-semibold text-slate-900">Chia sẻ trải nghiệm buổi học</p>
          </div>
        </div>
        {canModify ? (
          <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
            <div className="rounded-2xl border border-amber-100 bg-amber-50/70 px-4 py-3 text-sm text-amber-700">
              {ownFeedback ? (
                <p>Bạn đã gửi feedback cho buổi học này. Bạn có thể chỉnh sửa hoặc xóa phản hồi.</p>
              ) : (
                <p>Mỗi học viên chỉ gửi một feedback cho buổi học.</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>Mức hài lòng</Label>
              <div className="flex gap-2">
                {FEEDBACK_RATING_SCALE.map((value) => {
                  const isActive = value <= selectedStar
                  return (
                    <button
                      key={value}
                      type="button"
                      className={cn(
                        "flex flex-1 items-center justify-center gap-1 rounded-2xl px-3 py-2 text-sm font-semibold transition",
                        isActive
                          ? "bg-amber-100 text-amber-600 shadow-[0_4px_16px_-10px_rgba(251,191,36,0.9)]"
                          : "bg-white text-slate-500 hover:bg-slate-50",
                      )}
                      onClick={() => setValue("star", value, { shouldValidate: true })}
                      disabled={isSubmitting}
                    >
                      <Star className={cn("h-4 w-4", isActive ? "text-amber-500 fill-current" : "text-slate-400")} />
                      {value}
                    </button>
                  )
                })}
              </div>
              {errors.star ? <p className="text-xs text-rose-500">{errors.star.message}</p> : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="session-feedback-content">Nội dung phản hồi</Label>
              <textarea
                id="session-feedback-content"
                rows={4}
                placeholder={ownFeedback ? "Chỉnh sửa nội dung feedback của bạn..." : "Gửi cảm nhận về buổi học..."}
                className="w-full rounded-2xl border border-slate-200 bg-white/85 px-4 py-3 text-sm text-slate-700 shadow-inner transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:bg-slate-100"
                {...register("content")}
                aria-invalid={errors.content ? "true" : "false"}
                disabled={isSubmitting}
              />
              {errors.content ? (
                <p className="text-xs text-rose-500">{errors.content.message}</p>
              ) : (
                <p className="text-xs text-slate-500">
                  Bạn có thể để trống nội dung, chỉ cần chọn ít nhất 1 sao. Feedback của bạn sẽ hiển thị sau khi được
                  duyệt.
                </p>
              )}
            </div>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full gap-2 rounded-2xl bg-primary py-3 text-base font-semibold text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-80"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {ownFeedback ? "Đang lưu thay đổi…" : "Đang gửi feedback…"}
                </>
              ) : (
                <>{ownFeedback ? "Lưu chỉnh sửa" : "Gửi feedback"}</>
              )}
            </Button>
            {ownFeedback ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => handleDelete(ownFeedback)}
                disabled={isSubmitting || (isDeleting && deletingId === String(ownFeedback.id))}
                className="w-full rounded-2xl border-rose-200 text-rose-600 hover:border-rose-300 hover:bg-rose-50"
              >
                {isDeleting && deletingId === String(ownFeedback.id) ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
                Xóa feedback của tôi
              </Button>
            ) : null}
          </form>
        ) : (
          <div className="space-y-4 text-sm text-slate-600">
            <p>Bạn cần đăng nhập bằng tài khoản học viên để gửi hoặc chỉnh sửa feedback cho buổi học này.</p>
            <div className="flex flex-wrap gap-3">
              <Button asChild className="flex-1 rounded-2xl bg-primary text-primary-foreground hover:bg-primary/90">
                <Link href="/register">Đăng ký học viên</Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="flex-1 rounded-2xl border-orange-200 text-orange-600 hover:border-orange-300 hover:bg-orange-50"
              >
                <Link href="/">Đăng nhập</Link>
              </Button>
            </div>
          </div>
        )}
      </div>

      <DeleteFeedbackDialog
        isOpen={Boolean(pendingDeleteFeedback)}
        onClose={handleCloseDeleteDialog}
        onConfirm={handleConfirmDeleteFeedback}
        feedbackPreview={pendingDeleteFeedback?.content ?? ""}
        isLoading={isDeleting}
      />
    </section>
  )
}

export default SessionFeedbackSection
