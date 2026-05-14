import { useEffect, useMemo, useState } from "react"
import { useMutation, useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query"
import { z } from "zod"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { format, parseISO } from "date-fns"
import { vi } from "date-fns/locale"
import { toast } from "sonner"
import { ArrowRight, Loader2, RefreshCw, Star, Pencil, Trash2, ShieldCheck } from "lucide-react"

import { Button } from "@/src/component/ui/Button"
import { DeleteFeedbackDialog } from "@/src/component/feedback/DeleteFeedbackDialog"
import { Label } from "@/src/component/ui/Label"
import { useAuth } from "@/src/hook/useAuth"
import { cn } from "@/src/lib/utils"
import feedbackService, { type TutorFeedbackListResponse } from "@/src/service/feedback"
import type { FeedbackAverageResponse, FeedbackUpdatePayload, TutorFeedback } from "@/src/type/feedback"

const FEEDBACK_PAGE_SIZE = 5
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
  if (!value) {
    return "Vừa cập nhật"
  }
  try {
    const parsed = parseISO(String(value))
    return format(parsed, "dd/MM/yyyy HH:mm", { locale: vi })
  } catch {
    return value
  }
}

type TutorFeedbackSectionProps = {
  tutorId: string
}

const TutorFeedbackSection = ({ tutorId }: TutorFeedbackSectionProps) => {
  const normalizedTutorId = tutorId.trim()
  const queryClient = useQueryClient()
  const { user, isAuthenticated } = useAuth()
  const studentAccountId = (user as { id?: string } | null)?.id ?? null
  const normalizedStudentAccountId = studentAccountId ? String(studentAccountId) : null
  const normalizedStudentUsername =
    typeof user?.username === "string" && user.username.trim() ? user.username.trim().toLowerCase() : null
  const isStudent = useMemo(() => {
    if (!user) {
      return false
    }
    const normalizedRole = typeof user.role === "string" ? user.role.toLowerCase() : ""
    if (normalizedRole === "student") {
      return true
    }
    if (Array.isArray(user.roles)) {
      return user.roles.some((role) => typeof role === "string" && role.toLowerCase().includes("student"))
    }
    return false
  }, [user])
  const canModifyFeedback = Boolean(isAuthenticated && isStudent && studentAccountId)

  const {
    register: registerFeedback,
    handleSubmit: handleSubmitFeedbackForm,
    reset: resetFeedbackForm,
    setValue: setFeedbackValue,
    watch: watchFeedbackValues,
    formState: { errors: feedbackErrors },
  } = useForm<FeedbackFormValues>({
    resolver: zodResolver(feedbackFormSchema),
    defaultValues: {
      star: 0,
      content: "",
    },
    mode: "onChange",
  })
  const selectedFeedbackStar = watchFeedbackValues("star") ?? 0

  const [feedbackPage, setFeedbackPage] = useState(1)
  const [editingFeedbackId, setEditingFeedbackId] = useState<string | null>(null)
  const [pendingDeleteFeedback, setPendingDeleteFeedback] = useState<TutorFeedback | null>(null)

  const {
    data: feedbackResponse,
    isLoading: isLoadingFeedbacks,
    isFetching: isFetchingFeedbacks,
    isError: isFeedbackError,
    error: feedbackError,
    refetch: refetchFeedbacks,
  } = useQuery<TutorFeedbackListResponse>({
    queryKey: ["tutor-feedbacks", normalizedTutorId, feedbackPage],
    queryFn: () =>
      feedbackService.getTutorFeedbacks({
        tutorId: normalizedTutorId,
        page: feedbackPage - 1,
        size: FEEDBACK_PAGE_SIZE,
      }),
    enabled: Boolean(normalizedTutorId),
    placeholderData: keepPreviousData,
  })

  const { data: feedbackAverage } = useQuery<FeedbackAverageResponse>({
    queryKey: ["tutor-feedback-average", normalizedTutorId],
    queryFn: () => feedbackService.getTutorAverageRating(normalizedTutorId),
    enabled: Boolean(normalizedTutorId),
  })

  const feedbackItems = feedbackResponse?.items
  const tutorFeedbacks = useMemo(() => feedbackItems ?? [], [feedbackItems])
  const feedbackMetadata = feedbackResponse?.metadata
  const feedbackTotal = feedbackMetadata?.total ?? tutorFeedbacks.length
  const feedbackTotalPages = Math.max(1, Math.ceil(Math.max(0, feedbackTotal) / FEEDBACK_PAGE_SIZE))
  const canGoNextFeedbackPage = feedbackPage < feedbackTotalPages
  const hasOwnFeedbackInList = useMemo(() => {
    if (!normalizedStudentAccountId && !normalizedStudentUsername) {
      return false
    }
    return tutorFeedbacks.some((feedback) => {
      const feedbackStudentId = feedback.studentAccId ? String(feedback.studentAccId) : null
      const feedbackStudentUsername =
        typeof feedback.studentUsername === "string" && feedback.studentUsername.trim()
          ? feedback.studentUsername.trim().toLowerCase()
          : null
      return (
        (feedbackStudentId && normalizedStudentAccountId && feedbackStudentId === normalizedStudentAccountId) ||
        (feedbackStudentUsername && normalizedStudentUsername && feedbackStudentUsername === normalizedStudentUsername)
      )
    })
  }, [normalizedStudentAccountId, normalizedStudentUsername, tutorFeedbacks])
  const shouldShowEditFeedbackSection = canModifyFeedback && hasOwnFeedbackInList

  const editingFeedback = useMemo(
    () => tutorFeedbacks.find((item) => String(item.id) === editingFeedbackId) ?? null,
    [editingFeedbackId, tutorFeedbacks],
  )

  useEffect(() => {
    if (feedbackPage > feedbackTotalPages) {
      setFeedbackPage(feedbackTotalPages)
    }
  }, [feedbackPage, feedbackTotalPages])

  useEffect(() => {
    if (!editingFeedback) {
      return
    }
    setFeedbackValue("star", editingFeedback.star ?? 0, { shouldValidate: true })
    setFeedbackValue("content", editingFeedback.content ?? "", { shouldValidate: true })
  }, [editingFeedback, setFeedbackValue])

  const handleStartEditingFeedback = (feedback: TutorFeedback) => {
    const feedbackStudentId = feedback.studentAccId ? String(feedback.studentAccId) : null
    const feedbackStudentUsername =
      typeof feedback.studentUsername === "string" && feedback.studentUsername.trim()
        ? feedback.studentUsername.trim().toLowerCase()
        : null
    const isOwner =
      canModifyFeedback &&
      ((feedbackStudentId && normalizedStudentAccountId && feedbackStudentId === normalizedStudentAccountId) ||
        (feedbackStudentUsername && normalizedStudentUsername && feedbackStudentUsername === normalizedStudentUsername))
    if (!isOwner || !feedback?.id) {
      return
    }
    setEditingFeedbackId(String(feedback.id))
  }

  const handleCancelEditingFeedback = () => {
    resetFeedbackForm({
      star: 0,
      content: "",
    })
    setEditingFeedbackId(null)
  }

  const updateFeedbackMutation = useMutation<TutorFeedback, unknown, FeedbackUpdatePayload>({
    mutationFn: (payload) => feedbackService.updateTutorFeedback(payload),
    onSuccess: () => {
      toast.success("Đã cập nhật feedback.")
      resetFeedbackForm({
        star: 0,
        content: "",
      })
      setEditingFeedbackId(null)
      setFeedbackPage(1)
      queryClient.invalidateQueries({ queryKey: ["tutor-feedbacks", normalizedTutorId] })
      queryClient.invalidateQueries({ queryKey: ["tutor-feedback-average", normalizedTutorId] })
    },
    onError: (mutationError) => {
      const description =
        mutationError instanceof Error
          ? mutationError.message
          : "Không thể cập nhật feedback lúc này. Vui lòng thử lại."
      toast.error("Cập nhật feedback thất bại", {
        description,
      })
    },
  })

  const deleteFeedbackMutation = useMutation<void, unknown, { feedbackId: string }>({
    mutationFn: ({ feedbackId }) => feedbackService.deleteTutorFeedback(feedbackId),
    onSuccess: (_, variables) => {
      toast.success("Đã xóa feedback.")
      if (editingFeedbackId === variables.feedbackId) {
        handleCancelEditingFeedback()
      }
      setPendingDeleteFeedback(null)
      queryClient.invalidateQueries({ queryKey: ["tutor-feedbacks", normalizedTutorId] })
      queryClient.invalidateQueries({ queryKey: ["tutor-feedback-average", normalizedTutorId] })
    },
    onError: (mutationError) => {
      const description =
        mutationError instanceof Error ? mutationError.message : "Không thể xóa feedback lúc này. Vui lòng thử lại."
      toast.error("Xóa feedback thất bại", {
        description,
      })
    },
  })

  const isSubmittingFeedback = updateFeedbackMutation.isPending
  const isDeletingFeedback = deleteFeedbackMutation.isPending
  const deletingFeedbackId = deleteFeedbackMutation.variables?.feedbackId ?? null

  const handlePrevFeedbackPage = () => {
    setFeedbackPage((prev) => Math.max(1, prev - 1))
  }
  const handleNextFeedbackPage = () => {
    if (canGoNextFeedbackPage) {
      setFeedbackPage((prev) => prev + 1)
    }
  }

  const handleDeleteFeedback = (feedback: TutorFeedback) => {
    const feedbackStudentId = feedback.studentAccId ? String(feedback.studentAccId) : null
    const feedbackStudentUsername =
      typeof feedback.studentUsername === "string" && feedback.studentUsername.trim()
        ? feedback.studentUsername.trim().toLowerCase()
        : null
    const isOwner =
      canModifyFeedback &&
      ((feedbackStudentId && normalizedStudentAccountId && feedbackStudentId === normalizedStudentAccountId) ||
        (feedbackStudentUsername && normalizedStudentUsername && feedbackStudentUsername === normalizedStudentUsername))
    if (!isOwner || !feedback?.id) {
      return
    }
    setPendingDeleteFeedback(feedback)
  }

  const onSubmitFeedback = (values: FeedbackFormValues) => {
    if (!canModifyFeedback || !studentAccountId) {
      toast.error("Bạn cần đăng nhập bằng tài khoản học viên để chỉnh sửa feedback.")
      return
    }
    if (!editingFeedback) {
      toast.warning("Vui lòng chọn feedback của bạn trước khi chỉnh sửa.")
      return
    }
    updateFeedbackMutation.mutate({
      id: String(editingFeedback.id),
      studentAccId: studentAccountId,
      star: values.star,
      content: values.content,
    })
  }

  const handleCloseDeleteDialog = () => {
    setPendingDeleteFeedback(null)
  }

  const handleConfirmDeleteFeedback = () => {
    if (!pendingDeleteFeedback?.id || isDeletingFeedback) {
      return
    }
    void deleteFeedbackMutation.mutateAsync({ feedbackId: String(pendingDeleteFeedback.id) })
  }

  return (
    <section className="space-y-6 rounded-[32px] border border-white/70 bg-white p-10 shadow-[0_26px_60px_-26px_rgba(255,255,255,0.85)]">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.35em] text-primary">Feedback từ học viên</p>
          <h2 className="text-xl font-semibold text-slate-900">Cảm nhận sau buổi học</h2>
          <p className="text-sm text-slate-500">
            Lắng nghe phản hồi thực tế để chắc chắn đây là gia sư phù hợp với mục tiêu của bạn.
          </p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2 text-amber-700">
            <div className="flex items-center gap-2 text-base font-semibold">
              <Star className="h-5 w-5 fill-current" />
              <span>{feedbackAverage?.average ? feedbackAverage.average.toFixed(1) : "—"} / 5.0</span>
            </div>
            <p className="text-xs text-amber-600">{`${feedbackAverage?.total ?? 0} phản hồi`}</p>
          </div>
          <span className="text-xs text-slate-500">
            Trang {feedbackPage}/{feedbackTotalPages}
            {isFetchingFeedbacks ? " · Đang tải…" : ""}
          </span>
        </div>
      </div>

      <div className="space-y-4">
        {isLoadingFeedbacks && tutorFeedbacks.length === 0 ? (
          <div className="grid gap-4 md:grid-cols-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={`feedback-skeleton-${index}`}
                className="rounded-3xl border border-slate-100 bg-slate-50/70 p-5"
              >
                <div className="h-4 w-1/3 rounded-full bg-slate-200" />
                <div className="mt-2 h-3 w-1/4 rounded-full bg-slate-200" />
                <div className="mt-4 space-y-2">
                  <div className="h-3 w-full rounded-full bg-slate-200" />
                  <div className="h-3 w-5/6 rounded-full bg-slate-200" />
                </div>
              </div>
            ))}
          </div>
        ) : isFeedbackError ? (
          <div className="rounded-3xl border border-rose-200 bg-rose-50/80 p-6 text-rose-600">
            <p className="font-semibold">Không thể tải feedback.</p>
            <p className="text-sm">
              {feedbackError instanceof Error ? feedbackError.message : "Vui lòng thử tải lại sau ít phút."}
            </p>
            <Button
              type="button"
              variant="outline"
              className="mt-3 gap-2 border-rose-200 text-rose-600 hover:border-rose-300 hover:bg-rose-50"
              onClick={() => refetchFeedbacks()}
            >
              <RefreshCw className="h-4 w-4" />
              Thử tải lại
            </Button>
          </div>
        ) : tutorFeedbacks.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50/70 p-8 text-slate-600">
            <p className="font-semibold text-slate-800">Chưa có feedback cho gia sư này.</p>
            <p className="text-sm">Hãy là người đầu tiên chia sẻ cảm nhận sau khi hoàn thành buổi học.</p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {tutorFeedbacks.map((feedback, index) => {
              const studentLabel =
                feedback.studentUsername ? feedback.studentUsername.trim() : "Học viên ẩn danh"
              const feedbackStudentId = feedback.studentAccId ? String(feedback.studentAccId) : null
              const feedbackStudentUsername =
                typeof feedback.studentUsername === "string" && feedback.studentUsername.trim()
                  ? feedback.studentUsername.trim().toLowerCase()
                  : null
              const isOwnFeedback =
                canModifyFeedback &&
                ((feedbackStudentId && normalizedStudentAccountId && feedbackStudentId === normalizedStudentAccountId) ||
                  (feedbackStudentUsername && normalizedStudentUsername && feedbackStudentUsername === normalizedStudentUsername))
              const isEditingThisFeedback = editingFeedbackId === String(feedback.id)
              return (
                <article
                  key={`${feedback.id ?? "anonymous"}-${feedback.createdDate ?? index}`}
                  className={cn(
                    "flex flex-col justify-between rounded-3xl border p-5 shadow-[0_24px_60px_-44px_rgba(15,23,42,0.45)]",
                    isOwnFeedback
                      ? "border-primary/40 bg-primary/5 ring-1 ring-primary/20"
                      : "border-slate-100 bg-white",
                  )}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {studentLabel}
                      </p>
                      <p className="text-xs text-slate-500">{formatFeedbackDate(feedback.createdDate)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {isOwnFeedback ? (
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
                    </div>
                  </div>
                  <p className="mt-3 text-sm text-slate-700 whitespace-pre-wrap break-words break-all">
                    {feedback.content}
                  </p>
                  {isOwnFeedback ? (
                    <div className="mt-4 flex items-center gap-2">
                      <Button
                        type="button"
                        variant="ghost"
                        className={cn(
                          "gap-2 text-sm",
                          isEditingThisFeedback ? "text-primary" : "text-slate-600 hover:text-primary",
                        )}
                        onClick={() => handleStartEditingFeedback(feedback)}
                        disabled={isSubmittingFeedback || isEditingThisFeedback || isDeletingFeedback}
                      >
                        <Pencil className="h-4 w-4" />
                        {isEditingThisFeedback ? "Đang chỉnh sửa" : "Chỉnh sửa"}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        className="gap-2 text-sm text-rose-600 hover:text-rose-700"
                        onClick={() => handleDeleteFeedback(feedback)}
                        disabled={isSubmittingFeedback || (isDeletingFeedback && deletingFeedbackId === String(feedback.id))}
                      >
                        {isDeletingFeedback && deletingFeedbackId === String(feedback.id) ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                        Xóa
                      </Button>
                    </div>
                  ) : null}
                </article>
              )
            })}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-orange-200 bg-orange-50/70 px-5 py-3 text-sm text-slate-600">
          <p>Hiển thị tối đa {FEEDBACK_PAGE_SIZE} phản hồi mỗi trang.</p>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              className="border-orange-200 text-orange-600 hover:border-orange-300 hover:bg-orange-50"
              onClick={handlePrevFeedbackPage}
              disabled={feedbackPage === 1 || isLoadingFeedbacks || isFetchingFeedbacks}
            >
              Trang trước
            </Button>
            <Button
              type="button"
              variant="outline"
              className="border-orange-200 text-orange-600 hover:border-orange-300 hover:bg-orange-50"
              onClick={handleNextFeedbackPage}
              disabled={!canGoNextFeedbackPage || isLoadingFeedbacks || isFetchingFeedbacks}
            >
              {isFetchingFeedbacks ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Đang tải
                </>
              ) : (
                <>
                  Trang sau
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {shouldShowEditFeedbackSection || !canModifyFeedback ? (
        <div className="space-y-4 rounded-3xl border border-white/60 bg-white/95 p-6 shadow-inner">
          <div className="flex items-center gap-2">
            <Star className="h-5 w-5 text-amber-500" />
            <div>
              <p className="text-xs uppercase tracking-[0.35em] text-amber-500">Chỉnh sửa feedback</p>
              <p className="text-base font-semibold text-slate-900">Cập nhật phản hồi đã gửi</p>
            </div>
          </div>
          {shouldShowEditFeedbackSection ? (
            <form className="space-y-4" onSubmit={handleSubmitFeedbackForm(onSubmitFeedback)}>
              <div className="rounded-2xl border border-amber-100 bg-amber-50/70 px-4 py-3 text-sm text-amber-700">
                {editingFeedback ? (
                  <p className="font-medium text-amber-800">Bạn đang chỉnh sửa phản hồi của mình.</p>
                ) : (
                  <p>Chọn phản hồi của bạn trong danh sách để bắt đầu chỉnh sửa.</p>
                )}
              </div>
              <div className="space-y-2">
                <Label>Mức hài lòng</Label>
                <div className="flex gap-2">
                  {FEEDBACK_RATING_SCALE.map((value) => {
                    const isActive = value <= selectedFeedbackStar
                    return (
                      <button
                        key={value}
                        type="button"
                        className={cn(
                          "flex min-w-[58px] flex-1 items-center justify-center gap-1 rounded-2xl px-3 py-2 text-sm font-semibold transition",
                          isActive
                            ? "bg-amber-100 text-amber-600 shadow-[0_4px_16px_-10px_rgba(251,191,36,0.9)]"
                            : "bg-white text-slate-500 hover:bg-slate-50",
                        )}
                        onClick={() => setFeedbackValue("star", value, { shouldValidate: true })}
                        disabled={isSubmittingFeedback || !editingFeedback}
                      >
                        <Star className={cn("h-4 w-4", isActive ? "text-amber-500 fill-current" : "text-slate-400")} />
                        {value}
                      </button>
                    )
                  })}
                </div>
                {feedbackErrors.star ? <p className="text-xs text-rose-500">{feedbackErrors.star.message}</p> : null}
              </div>
              <div className="space-y-2">
                <Label htmlFor="tutor-feedback-content">Nội dung phản hồi</Label>
                <textarea
                  id="tutor-feedback-content"
                  rows={4}
                  placeholder="Chọn feedback của bạn để chỉnh sửa nội dung..."
                  className="w-full rounded-2xl border border-slate-200 bg-white/85 px-4 py-3 text-sm text-slate-700 shadow-inner transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:bg-slate-100"
                  {...registerFeedback("content")}
                  aria-invalid={feedbackErrors.content ? "true" : "false"}
                  disabled={isSubmittingFeedback || !editingFeedback}
                />
                {feedbackErrors.content ? (
                  <p className="text-xs text-rose-500">{feedbackErrors.content.message}</p>
                ) : (
                  <p className="text-xs text-slate-500">Bạn chỉ có thể chỉnh sửa feedback đã gửi.</p>
                )}
              </div>
              <Button
                type="submit"
                disabled={isSubmittingFeedback || !editingFeedback}
                className="w-full gap-2 rounded-2xl bg-primary py-3 text-base font-semibold text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-80"
              >
                {isSubmittingFeedback ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Đang lưu thay đổi…
                  </>
                ) : (
                  <>Lưu chỉnh sửa</>
                )}
              </Button>
              {editingFeedback ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCancelEditingFeedback}
                  disabled={isSubmittingFeedback}
                  className="w-full rounded-2xl border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                >
                  Hủy chỉnh sửa
                </Button>
              ) : null}
            </form>
          ) : (
            <div className="space-y-4 text-sm text-slate-600">
              <p>
                Bạn cần đăng nhập bằng tài khoản học viên để chỉnh sửa hoặc xóa feedback của mình.
              </p>
              <div className="flex flex-wrap gap-3">
                <Button asChild className="flex-1 rounded-2xl bg-primary text-primary-foreground hover:bg-primary/90">
                  <a href="/register">Đăng ký học viên</a>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="flex-1 rounded-2xl border-orange-200 text-orange-600 hover:border-orange-300 hover:bg-orange-50"
                >
                  <a href="/">Đăng nhập</a>
                </Button>
              </div>
            </div>
          )}
        </div>
      ) : null}

      <DeleteFeedbackDialog
        isOpen={Boolean(pendingDeleteFeedback)}
        onClose={handleCloseDeleteDialog}
        onConfirm={handleConfirmDeleteFeedback}
        feedbackPreview={pendingDeleteFeedback?.content ?? ""}
        isLoading={isDeletingFeedback}
      />
    </section>
  )
}

export default TutorFeedbackSection
