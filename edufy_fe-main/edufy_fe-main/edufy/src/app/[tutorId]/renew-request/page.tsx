"use client"

import { useMemo } from "react"


type TrangYeuCauDangKyProps = {
  params: {
    tutorId: string
  }
}

export default function TrangYeuCauDangKyMoi({ params }: TrangYeuCauDangKyProps) {
  const normalizedTutorId = useMemo(() => params.tutorId?.trim() ?? "", [params.tutorId])


  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 via-white to-indigo-50 px-4 py-12">
      <div className="w-full max-w-xl rounded-3xl border border-slate-100 bg-white p-8 shadow-xl">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-500">Subscription</p>
          <h1 className="text-2xl font-bold text-slate-900">Gửi yêu cầu đăng ký mới</h1>
          <p className="text-sm text-slate-600">
            Hệ thống sẽ tự động ghi nhận yêu cầu với mã gia sư{" "}
            <span className="rounded-full bg-indigo-50 px-2 py-1 font-semibold text-indigo-700">
              {normalizedTutorId || "—"}
            </span>
            . Bạn có thể đóng tab sau khi yêu cầu được xử lý.
          </p>
        </div>
      </div>
    </div>
  )
}
