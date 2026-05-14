"use client"

import { useEffect } from "react"
import Link from "next/link"
import { toast } from "sonner"
import { RefreshCw } from "lucide-react"

type AdminErrorProps = {
  error: Error & { digest?: string }
  reset: () => void
}

const resolveErrorMessage = (error: Error | null | undefined) => {
  if (!error) {
    return "Hệ thống vừa gặp sự cố. Vui lòng thử lại sau."
  }
  return error.message?.trim() || "Hệ thống vừa gặp sự cố. Vui lòng thử lại sau."
}

export default function AdminErrorBoundaryPage({ error, reset }: AdminErrorProps) {
  useEffect(() => {
    toast.error("Đã xảy ra lỗi", {
      description: resolveErrorMessage(error),
    })
  }, [error])

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-slate-50 px-6 text-center text-slate-600">
      <div className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-[0.35em] text-primary">Edufy Admin</p>
        <h1 className="text-2xl font-semibold text-slate-900">Có lỗi xảy ra trong quá trình xử lý</h1>
        <p className="text-sm text-slate-500">{resolveErrorMessage(error)}</p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:text-slate-900"
        >
          <RefreshCw className="h-4 w-4" />
          Thử lại thao tác
        </button>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="rounded-2xl bg-primary px-4 py-2 text-sm font-semibold text-white shadow-[0_12px_32px_-18px_rgba(234,88,12,0.5)] transition hover:bg-primary/90"
        >
          Tải lại trang
        </button>
        <Link
          href="/admin"
          className="rounded-2xl border border-transparent px-4 py-2 text-sm font-semibold text-primary transition hover:border-primary/30 hover:bg-primary/10"
        >
          Về trang tổng quan
        </Link>
      </div>
      {error?.digest ? (
        <p className="text-xs text-slate-400">Mã lỗi: {error.digest}</p>
      ) : null}
    </div>
  )
}
