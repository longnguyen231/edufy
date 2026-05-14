"use client"

import { useEffect, useMemo, useState } from "react"
import { X } from "lucide-react"

import Button from "@/src/component/admin/ui/button/Button"
import { TUTOR_STATUS_LABELS, TUTOR_STATUS_OPTIONS } from "./tutor-helpers"
import { useUpdateTutorStatus } from "@/src/hook/admin/useTutors"
import type { AdminTutorStatus } from "@/src/type/admin/tutor"

type TutorStatusDialogProps = {
  tutorId: string
  isOpen: boolean
  onClose: () => void
  currentStatus: AdminTutorStatus
  currentBannedUntil: string | null
}

const toLocalInputValue = (value?: string | null) => {
  if (!value) {
    return ""
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return ""
  }
  const pad = (num: number) => String(num).padStart(2, "0")
  return [
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
    "T",
    `${pad(date.getHours())}:${pad(date.getMinutes())}`,
  ].join("")
}

const toIsoString = (value: string) => {
  if (!value) {
    return null
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return null
  }
  return date.toISOString()
}

const TutorStatusDialog = ({ tutorId, isOpen, onClose, currentStatus, currentBannedUntil }: TutorStatusDialogProps) => {
  const [status, setStatus] = useState<AdminTutorStatus>(currentStatus)
  const [bannedUntil, setBannedUntil] = useState<string>(toLocalInputValue(currentBannedUntil))
  const [showValidationError, setShowValidationError] = useState(false)
  const updateStatusMutation = useUpdateTutorStatus()

  useEffect(() => {
    if (isOpen) {
      setStatus(currentStatus)
      setBannedUntil(toLocalInputValue(currentBannedUntil))
      setShowValidationError(false)
    }
  }, [currentStatus, currentBannedUntil, isOpen])

  const bannedUntilError = useMemo(() => {
    if (status !== "BANNED") {
      return null
    }
    if (!bannedUntil) {
      return "Vui lòng chọn thời điểm kết thúc cấm."
    }
    const date = new Date(bannedUntil)
    if (Number.isNaN(date.getTime())) {
      return "Thời điểm cấm không hợp lệ."
    }
    if (date.getTime() <= Date.now()) {
      return "Thời điểm cấm phải ở tương lai."
    }
    return null
  }, [bannedUntil, status])

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (status === "BANNED" && bannedUntilError) {
      setShowValidationError(true)
      return
    }
    const payload = {
      status,
      bannedUntil: status === "BANNED" ? toIsoString(bannedUntil) : null,
    }
    await updateStatusMutation.mutateAsync({ tutorId, payload })
    onClose()
  }

  if (!isOpen) {
    return null
  }

  return (
    <div className="fixed inset-0 z-[12000] flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg rounded-3xl border border-white/60 bg-white p-8 shadow-2xl">
        <button
          type="button"
          className="absolute right-4 top-4 rounded-full p-2 text-slate-500 hover:bg-slate-100"
          onClick={onClose}
          disabled={updateStatusMutation.isPending}
        >
          <X className="h-5 w-5" />
        </button>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase text-primary">Trạng thái</p>
            <h2 className="text-2xl font-semibold text-slate-900">Cập nhật trạng thái gia sư</h2>
            <p className="text-sm text-slate-500">
              Thay đổi trạng thái hoạt động của gia sư để kiểm soát quyền truy cập hệ thống.
            </p>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">Trạng thái mới</label>
            <select
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              value={status}
              onChange={(event) => setStatus(event.target.value as AdminTutorStatus)}
              disabled={updateStatusMutation.isPending}
            >
              {TUTOR_STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {status === "BANNED" && (
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Thời điểm gỡ cấm</label>
              <input
                type="datetime-local"
                className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                value={bannedUntil}
                onChange={(event) => setBannedUntil(event.target.value)}
                min={toLocalInputValue(new Date(Date.now() + 60_000).toISOString())}
                disabled={updateStatusMutation.isPending}
              />
              {(showValidationError || updateStatusMutation.isError) && bannedUntilError && (
                <p className="text-sm text-red-500">{bannedUntilError}</p>
              )}
            </div>
          )}

          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={updateStatusMutation.isPending}
              className="rounded-2xl px-6"
            >
              Huỷ
            </Button>
            <Button
              type="submit"
              className="rounded-2xl bg-primary px-6 text-white hover:bg-primary/90"
              disabled={updateStatusMutation.isPending}
            >
              {updateStatusMutation.isPending ? "Đang cập nhật..." : "Cập nhật trạng thái"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default TutorStatusDialog
