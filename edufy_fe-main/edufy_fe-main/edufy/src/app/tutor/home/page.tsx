"use client"

import Link from "next/link"
import { useMemo } from "react"

import { Button } from "@/src/component/ui/Button"
import { useAuth } from "@/src/hook/useAuth"
import TutorSubscriptionView from "@/src/component/tutor/TutorSubscriptionView"

const TutorHomePage = () => {
  const { user } = useAuth()

  const tutorId = useMemo(() => {
    const id = (user as { id?: string } | null)?.id
    if (id && id.trim().length > 0) {
      return id.trim()
    }

    return null
  }, [user])

  return (
    <main className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-orange-100">
      <section className="container mx-auto flex flex-col items-center justify-center px-6 py-16 text-center lg:py-20">
        <div className="max-w-2xl space-y-6 rounded-3xl border border-orange-100 bg-white/90 p-10 shadow-2xl shadow-orange-100/50 backdrop-blur">
          <div className="space-y-3">
            <p className="text-sm uppercase tracking-[0.3em] text-orange-500">Gia sư Edufy</p>
            <h1 className="text-4xl font-black text-slate-900 sm:text-5xl">Chào mừng bạn trở lại</h1>
            <p className="text-base text-slate-600">
              Quản lý hồ sơ, đăng ký gói hoạt động và sẵn sàng nhận lớp mới trên cùng một không gian.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Link
              href="/tutor/apply"
              className="group flex flex-col rounded-2xl border border-orange-100 bg-orange-50/60 p-6 text-left shadow-sm transition hover:border-orange-200 hover:bg-orange-50"
            >
              <span className="text-sm font-semibold text-orange-600">Hồ sơ gia sư</span>
              <span className="mt-2 text-sm text-slate-600">
                Nộp hoặc cập nhật CV, chứng chỉ và kiểm tra thông tin trích xuất từ hồ sơ của bạn.
              </span>
              <span className="mt-4 text-sm font-medium text-orange-500 group-hover:underline">Đi tới khu vực nộp CV →</span>
            </Link>

            <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 text-left shadow-sm">
              <div className="space-y-2">
                <span className="text-sm font-semibold text-slate-900">Quản lý lớp học</span>
                <p className="text-sm text-slate-600">
                  Chúng tôi đang hoàn thiện trang quản lý lịch dạy và nhắc việc thông minh dành riêng cho gia sư.
                </p>
              </div>
              <p className="mt-4 text-sm text-slate-500">
                Tính năng trò chuyện sẽ sớm được mở lại ngay trong khu vực quản trị.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap justify-center gap-4">
            <Button asChild className="bg-orange-500 text-white hover:bg-orange-600">
              <Link href="/tutor/payroll/request">Làm đơn nhận lương</Link>
            </Button>
          </div>
        </div>
      </section>

    </main>
  )
}

export default TutorHomePage
