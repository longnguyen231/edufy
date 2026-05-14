"use client"

import Link from "next/link"
import { useSearchParams, useRouter } from "next/navigation"
import { useMemo } from "react"

export default function ContractErrorPage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const message = useMemo(() => {
    const raw = searchParams.get("message") || ""
    return raw.trim() || "Đã xảy ra lỗi khi xử lý yêu cầu hợp đồng."
  }, [searchParams])

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-16">
        <div className="space-y-3 text-center">
          <h1 className="text-3xl font-semibold text-slate-900">Không thể tiếp tục</h1>
          <p className="text-sm text-slate-600">
            Hệ thống ghi nhận lỗi trong quá trình xử lý hợp đồng. Vui lòng kiểm tra thông báo bên dưới hoặc quay lại trang trước.
          </p>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-5 shadow-sm">
          <p className="text-sm font-semibold text-amber-800">Thông báo</p>
          <p className="mt-2 text-sm text-amber-700">{message}</p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={() => router.back()}
            className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-300 focus:ring-offset-2"
          >
            Quay lại trang trước
          </button>
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-md bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2"
          >
            Về trang chủ
          </Link>
        </div>
      </div>
    </main>
  )
}
