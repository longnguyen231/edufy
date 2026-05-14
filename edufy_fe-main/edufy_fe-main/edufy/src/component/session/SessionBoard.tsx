"use client"

import { useMemo, useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  CalendarClock,
  Clock3,
  GraduationCap,
  Loader2,
  RefreshCw,
  Wallet,
} from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/src/component/ui/Button"
import { Card, CardContent } from "@/src/component/ui/Card"
import { SESSION_STATUS_ORDER, getSessionStatusBadgeClass, getSessionStatusLabel } from "@/src/constant/session"
import { cn } from "@/src/lib/utils"
import sessionService from "@/src/service/session"
import type { SessionListResult, SessionStatus } from "@/src/type/session"
import { formatSessionDate, formatSessionHour, formatSessionPrice } from "@/src/util/session"

const DEFAULT_PAGE = 0
const DEFAULT_PAGE_SIZE = 10

type SessionBoardProps = {
  accountId?: string | null
  role: "student" | "tutor"
  title: string
  description: string
  emptyTitle: string
  emptyDescription: string
  allowStatusEdit?: boolean
}

const SessionBoard = ({
  accountId,
  role,
  title,
  description,
  emptyTitle,
  emptyDescription,
  allowStatusEdit = true,
}: SessionBoardProps) => {
  const queryClient = useQueryClient()
  const [optimisticSessionId, setOptimisticSessionId] = useState<string | null>(null)

  const queryKey = useMemo(() => ["sessions", role, accountId, DEFAULT_PAGE, DEFAULT_PAGE_SIZE], [
    accountId,
    role,
  ])

  const {
    data,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useQuery<SessionListResult>({
    queryKey,
    queryFn: () => {
      if (!accountId) {
        throw new Error("Không tìm thấy mã tài khoản.")
      }
      return sessionService.getSessions(role, {
        page: DEFAULT_PAGE,
        size: DEFAULT_PAGE_SIZE,
      })
    },
    enabled: Boolean(accountId),
    staleTime: 60 * 1000,
  })

  const updateStatusMutation = useMutation({
    mutationFn: ({ sessionId, status }: { sessionId: string; status: SessionStatus }) =>
      sessionService.updateSessionStatus(sessionId, status),
    onMutate: async ({ sessionId, status }) => {
      setOptimisticSessionId(sessionId)
      await queryClient.cancelQueries({ queryKey })
      const previous = queryClient.getQueryData<SessionListResult>(queryKey)
      if (previous) {
        queryClient.setQueryData<SessionListResult>(queryKey, {
          ...previous,
          data: previous.data.map((item) =>
            item.id === sessionId
              ? {
                  ...item,
                  status,
                }
              : item,
          ),
        })
      }
      return { previous }
    },
    onSuccess: (updated) => {
      queryClient.setQueryData<SessionListResult>(queryKey, (previous) => {
        if (!previous) {
          return previous
        }
        return {
          ...previous,
          data: previous.data.map((item) => (item.id === updated.id ? updated : item)),
        }
      })
      toast.success("Cập nhật trạng thái thành công", {
        description: "Thông tin buổi học đã được làm mới.",
      })
    },
    onError: (mutationError, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(queryKey, context.previous)
      }
      const message =
        mutationError instanceof Error
          ? mutationError.message
          : "Không thể cập nhật trạng thái buổi học."
      toast.error("Cập nhật thất bại", {
        description: message,
      })
    },
    onSettled: () => {
      setOptimisticSessionId(null)
      void queryClient.invalidateQueries({ queryKey })
    },
  })

  const sessions = data?.data ?? []
  const hasSessions = sessions.length > 0
  const totalSessions = data?.metadata.total ?? 0

  if (!accountId) {
    return (
      <section className="rounded-3xl border border-orange-100 bg-white/80 p-8 shadow-sm">
        <div className="flex flex-col items-center gap-3 text-center text-sm text-slate-600">
          <p>Vui lòng đăng nhập để xem lịch học của bạn.</p>
        </div>
      </section>
    )
  }

  if (isLoading) {
    return (
      <section className="flex min-h-[240px] items-center justify-center rounded-3xl border border-orange-100 bg-white/80 p-8 shadow-sm">
        <div className="flex flex-col items-center gap-4 text-slate-600">
          <Loader2 className="h-8 w-8 animate-spin text-orange-500" />
          <p className="text-sm font-medium">Đang tải buổi học, vui lòng đợi...</p>
        </div>
      </section>
    )
  }

  if (isError) {
    const message = error instanceof Error ? error.message : "Không thể tải danh sách buổi học."
    return (
      <section className="rounded-3xl border border-rose-100 bg-rose-50/60 p-8 text-rose-700">
        <div className="flex flex-col items-center gap-4 text-center">
          <p className="text-sm font-semibold">Đã xảy ra lỗi khi tải lịch học.</p>
          <p className="text-sm">{message}</p>
          <Button
            type="button"
            variant="outline"
            className="border-rose-200 text-rose-600 hover:border-rose-300 hover:bg-rose-100/60"
            onClick={() => refetch()}
          >
            Thử tải lại
          </Button>
        </div>
      </section>
    )
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold text-slate-900">{title}</h2>
          <p className="text-sm text-slate-500">{description}</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-orange-600 shadow-sm">
            {totalSessions} buổi
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            className="gap-2 border-orange-200 text-orange-600 hover:border-orange-300 hover:bg-orange-50"
          >
            <RefreshCw className={cn("h-4 w-4", isFetching && "animate-spin")} />
            Làm mới
          </Button>
        </div>
      </div>

      {hasSessions ? (
        <div className="grid gap-4 md:grid-cols-2">
          {sessions.map((session) => {
            const isUpdating =
              allowStatusEdit && optimisticSessionId === session.id && updateStatusMutation.isPending
            return (
              <Card
                key={session.id}
                className="overflow-hidden border border-orange-100 bg-white/95 shadow-sm transition hover:border-orange-200 hover:shadow-lg"
              >
                <CardContent className="space-y-5 p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-orange-500">{session.subjectName}</p>
                      <h3 className="text-lg font-semibold text-slate-900">{session.name}</h3>
                    </div>
                    <span
                      className={cn(
                        "rounded-full px-3 py-1 text-xs font-semibold",
                        getSessionStatusBadgeClass(session.status),
                      )}
                    >
                      {getSessionStatusLabel(session.status)}
                    </span>
                  </div>

                  <dl className="grid gap-3 text-sm text-slate-600">
                    <div className="flex items-center gap-3 rounded-2xl bg-orange-50/60 p-3">
                      <CalendarClock className="h-5 w-5 text-orange-500" />
                      <div>
                        <dt className="text-xs uppercase tracking-wide text-orange-500">Ngày</dt>
                        <dd className="font-medium text-slate-800">{formatSessionDate(session.date)}</dd>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 rounded-2xl bg-slate-100/80 p-3">
                      <Clock3 className="h-5 w-5 text-slate-600" />
                      <div className="flex items-center gap-2 font-medium text-slate-800">
                        <span>{formatSessionHour(session.startHour)}</span>
                        <span className="text-xs text-slate-400">→</span>
                        <span>{formatSessionHour(session.endHour)}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-inner">
                      <Wallet className="h-5 w-5 text-emerald-500" />
                      <div className="font-semibold text-emerald-600">{formatSessionPrice(session.price)}</div>
                    </div>
                    <div className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-inner">
                      <GraduationCap className="h-5 w-5 text-primary" />
                      <div className="text-sm text-slate-700">Định hướng: {session.subjectName}</div>
                    </div>
                  </dl>

                  <div className="flex flex-col gap-2">
                    <label
                      htmlFor={`session-status-${session.id}`}
                      className="text-xs font-semibold uppercase tracking-wide text-slate-500"
                    >
                      Trạng thái buổi học
                    </label>
                    <div className="relative">
                      <select
                        id={`session-status-${session.id}`}
                        className="w-full rounded-2xl border border-orange-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-200 disabled:cursor-not-allowed disabled:opacity-60"
                        value={session.status ?? ""}
                        onChange={(event) => {
                          if (!allowStatusEdit) {
                            return
                          }
                          const nextStatusValue = event.target.value as SessionStatus | ""
                          if (!nextStatusValue) {
                            return
                          }
                          if (nextStatusValue === "CANCELLED_BY_STUDENT") {
                            return
                          }
                          const nextStatus = nextStatusValue as SessionStatus
                          updateStatusMutation.mutate({ sessionId: session.id, status: nextStatus })
                        }}
                        disabled={
                          !allowStatusEdit ||
                          isUpdating ||
                          session.status === "CANCELLED_BY_STUDENT" ||
                          session.status === "CANCELLED_BY_TUTOR" ||
                          session.status === "COMPLETED" ||
                          session.status === "CANCELLED"
                        }
                      >
                        {session.status == null ? (
                          <option value="" disabled>
                            {getSessionStatusLabel(null)}
                          </option>
                        ) : (
                          <option value="" disabled>
                            Chọn trạng thái
                          </option>
                        )}
                        {SESSION_STATUS_ORDER.map((statusOption) => (
                          <option
                            key={statusOption}
                            value={statusOption}
                            disabled={statusOption === "CANCELLED_BY_STUDENT"}
                          >
                            {getSessionStatusLabel(statusOption)}
                          </option>
                        ))}
                      </select>
                      {isUpdating ? (
                        <Loader2 className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-orange-500" />
                      ) : null}
                    </div>
                    {!allowStatusEdit ? (
                      <p className="text-xs text-slate-400">Chỉ gia sư có thể thay đổi trạng thái buổi học.</p>
                    ) : session.status === "CANCELLED_BY_STUDENT" ? (
                      <p className="text-xs text-rose-500">Học viên đã huỷ buổi học. Đang chờ đội ngũ hỗ trợ xử lý.</p>
                    ) : session.status === "CANCELLED_BY_TUTOR" ? (
                      <p className="text-xs text-slate-500">Bạn đã huỷ buổi học này. Không thể cập nhật thêm.</p>
                    ) : session.status === "COMPLETED" ? (
                      <p className="text-xs text-emerald-600">Buổi học đã hoàn tất. Không cần thay đổi thêm.</p>
                    ) : session.status === "CANCELLED" ? (
                      <p className="text-xs text-slate-400">Buổi học đã bị huỷ và không thể cập nhật thêm.</p>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      ) : (
        <div className="rounded-3xl border border-dashed border-orange-200 bg-orange-50/50 p-10 text-center">
          <h3 className="text-base font-semibold text-slate-800">{emptyTitle}</h3>
          <p className="mt-2 text-sm text-slate-600">{emptyDescription}</p>
        </div>
      )}
    </section>
  )
}

export default SessionBoard
