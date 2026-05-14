"use client"

import { useEffect, useState } from "react"
import { X } from "lucide-react"

import Button from "@/src/component/admin/ui/button/Button"
import { STUDENT_STATUS_OPTIONS, STUDENT_STATUS_LABELS } from "./student-helpers"
import type { AdminStudentStatus } from "@/src/type/admin/student"
import { useUpdateStudentStatus } from "@/src/hook/admin/useStudents"

type StudentStatusDialogProps = {
  studentId: string
  isOpen: boolean
  onClose: () => void
  currentStatus: AdminStudentStatus
}

const StudentStatusDialog = ({ studentId, isOpen, onClose, currentStatus }: StudentStatusDialogProps) => {
  const [status, setStatus] = useState<AdminStudentStatus>(currentStatus)
  const updateStudentStatus = useUpdateStudentStatus()

  useEffect(() => {
    if (isOpen) {
      setStatus(currentStatus)
    }
  }, [currentStatus, isOpen])

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    await updateStudentStatus.mutateAsync({
      studentId,
      payload: { status },
    })
    onClose()
  }

  if (!isOpen) {
    return null
  }

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg rounded-3xl border border-white/70 bg-white p-8 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          disabled={updateStudentStatus.isPending}
          className="absolute right-4 top-4 rounded-full p-2 text-slate-500 hover:bg-slate-100"
        >
          <X className="h-5 w-5" />
        </button>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase text-primary">Trạng thái</p>
            <h2 className="text-2xl font-semibold text-slate-900">Cập nhật trạng thái học viên</h2>
            <p className="text-sm text-slate-500">
              Chọn trạng thái để cập nhật quyền truy cập của học viên vào nền tảng.
            </p>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">Trạng thái hiện tại</label>
            <p className="rounded-2xl bg-slate-50 px-4 py-2 text-sm text-slate-600">
              {STUDENT_STATUS_LABELS[currentStatus]}
            </p>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">Trạng thái mới</label>
            <select
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              value={status}
              onChange={(event) => setStatus(event.target.value as AdminStudentStatus)}
              disabled={updateStudentStatus.isPending}
            >
              {STUDENT_STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={updateStudentStatus.isPending}
              className="rounded-2xl px-6"
            >
              Huỷ
            </Button>
            <Button
              type="submit"
              className="rounded-2xl bg-primary px-6 text-white hover:bg-primary/90"
              disabled={updateStudentStatus.isPending}
            >
              {updateStudentStatus.isPending ? "Đang cập nhật..." : "Cập nhật"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default StudentStatusDialog
