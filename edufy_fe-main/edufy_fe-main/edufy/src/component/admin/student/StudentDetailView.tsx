"use client"

import { useState } from "react"
import { Loader2 } from "lucide-react"
import { useRouter } from "next/navigation"

import Badge from "@/src/component/admin/ui/badge/Badge"
import Button from "@/src/component/admin/ui/button/Button"
import StudentStatusDialog from "@/src/component/admin/student/StudentStatusDialog"
import StudentMetricsCards from "@/src/component/admin/student/StudentMetricsCards"
import {
  STUDENT_STATUS_BADGE_COLORS,
  STUDENT_STATUS_LABELS,
  buildStudentDisplayName,
  formatDateTime,
} from "@/src/component/admin/student/student-helpers"
import { useAdminStudentDetail } from "@/src/hook/admin/useStudents"

const buildInitials = (name: string) => {
  const parts = name.split(" ").filter(Boolean)
  if (parts.length === 0) {
    return "ST"
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase()
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

const StudentDetailView = ({ studentId }: { studentId: string }) => {
  const router = useRouter()
  const [showStatusDialog, setShowStatusDialog] = useState(false)
  const { data, isLoading, isError, error, refetch, isFetching } = useAdminStudentDetail(studentId)

  const handleNavigateBack = () => router.push("/admin/students")

  if (isLoading) {
    return (
      <div className="flex h-80 flex-col items-center justify-center gap-3 rounded-3xl border border-slate-100 bg-white shadow-sm">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
        <p className="text-sm text-slate-500">Đang tải thông tin học viên...</p>
      </div>
    )
  }

  if (isError || !data) {
    return (
      <div className="space-y-4 rounded-3xl border border-red-100 bg-red-50/70 p-6 text-center text-red-600">
        <p>{error instanceof Error ? error.message : "Không thể tải dữ liệu học viên."}</p>
        <Button onClick={() => refetch()} className="rounded-2xl bg-primary text-white hover:bg-primary/90">
          Thử lại
        </Button>
      </div>
    )
  }

  const displayName = buildStudentDisplayName(data)
  const initials = buildInitials(displayName)

  return (
    <>
      <div className="space-y-6">
        <div className="rounded-3xl border border-slate-100 bg-white/95 p-6 shadow-sm dark:border-white/10 dark:bg-white/[0.03]">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-1 items-start gap-4">
              <div className="h-20 w-20 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
                {data.avatar ? (
                  <img src={data.avatar} alt={displayName} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-2xl font-semibold text-slate-500">
                    {initials}
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <p className="text-sm text-slate-500">Mã học viên: {data.id}</p>
                <h2 className="text-2xl font-semibold text-slate-900">{displayName}</h2>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="light" color={STUDENT_STATUS_BADGE_COLORS[data.status]}>
                    {STUDENT_STATUS_LABELS[data.status]}
                  </Badge>
                  <Badge variant="light" color={data.verified ? "success" : "warning"}>
                    {data.verified ? "Đã xác minh" : "Chưa xác minh"}
                  </Badge>
                  {data.vip && (
                    <Badge variant="light" color="warning">
                      VIP
                    </Badge>
                  )}
                  {data.highRisk && (
                    <Badge variant="light" color="error">
                      Nguy cơ cao
                    </Badge>
                  )}
                  {data.locked && (
                    <Badge variant="light" color="error">
                      Đã khóa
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
            </div>
          </div>
        </div>

        <StudentMetricsCards metrics={data.metrics} />

        <div className="space-y-5 rounded-3xl border border-slate-100 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-white/[0.03]">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1">
              <h3 className="text-lg font-semibold text-slate-900">Cập nhật hồ sơ</h3>
              <p className="text-sm text-slate-500">Chỉ trạng thái được phép chỉnh sửa, các trường khác ở chế độ đọc.</p>
            </div>
            <Button
              className="rounded-2xl bg-primary text-white hover:bg-primary/90"
              onClick={() => setShowStatusDialog(true)}
            >
              Cập nhật trạng thái
            </Button>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <InfoBlock label="Họ" value={data.lastName ?? "Chưa cập nhật"} />
            <InfoBlock label="Tên" value={data.firstName ?? "Chưa cập nhật"} />
            <InfoBlock label="Mã học viên" value={data.id} />
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <InfoBlock label="Email" value={data.email ?? "Chưa cập nhật"} />
            <InfoBlock label="Số điện thoại" value={data.phone ?? "Chưa cập nhật"} />
            <InfoBlock label="Tên đăng nhập" value={data.username ?? "—"} />
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <InfoBlock label="Ngày sinh" value={formatDateTime(data.dateOfBirth, false) ?? "—"} />
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <p className="text-sm font-medium text-slate-700">Trạng thái xác minh</p>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800">
                <Badge variant="light" color={data.verified ? "success" : "warning"}>
                  {data.verified ? "Đã xác minh" : "Chưa xác minh"}
                </Badge>
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium text-slate-700">Ngày tạo</p>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800">
                <Badge variant="light" color={data.verified ? "success" : "warning"}>
                  {formatDateTime(data.createdDate)}
                </Badge>
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium text-slate-700">Ngày Cập nhật</p>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800">
                <Badge variant="light" color={data.verified ? "success" : "warning"}>
                  {formatDateTime(data.lastModifiedDate)}
                </Badge>
              </div>
            </div>
          </div>
        </div>
      </div>

      <StudentStatusDialog
        studentId={data.id}
        currentStatus={data.status}
        isOpen={showStatusDialog}
        onClose={() => setShowStatusDialog(false)}
      />
    </>
  )
}

export default StudentDetailView

type InfoBlockProps = {
  label: string
  value: string
}

const InfoBlock = ({ label, value }: InfoBlockProps) => (
  <label className="space-y-2">
    <span className="text-sm font-medium text-slate-700">{label}</span>
    <input
      value={value}
      readOnly
      className="w-full cursor-not-allowed rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800"
    />
  </label>
)
