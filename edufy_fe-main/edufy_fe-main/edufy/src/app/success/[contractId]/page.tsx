"use client"

import { useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import contractApi from "@/src/service/tutor-contact-signing/contact"

type TrangThanhCongProps = {
  params: {
    contractId: string
  }
}

type TrangThai = "dang-gui" | "hoan-tat" | "loi"

export default function TrangThanhCongHopDong({ params }: TrangThanhCongProps) {
  const { contractId } = params
  const router = useRouter()
  const searchParams = useSearchParams()
  const email = searchParams.get("email")
  const token = searchParams.get("token")

  const [trangThai, setTrangThai] = useState<TrangThai>("dang-gui")
  const [thongBaoLoi, setThongBaoLoi] = useState<string | null>(null)

  useEffect(() => {
    const guiXacNhan = async () => {
      try {
        await contractApi.finalizeContract(contractId, {
          token,
          email,
        })
        setTrangThai("hoan-tat")
      } catch (loi) {
        const noiDung = loi instanceof Error ? loi.message : "Không xác định"
        setThongBaoLoi(`Không thể xác nhận hoàn tất: ${noiDung}`)
        setTrangThai("loi")
      }
    }

    guiXacNhan()
  }, [contractId, email, token])

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-6 px-4 py-20 text-center">
        <h1 className="text-3xl font-semibold text-slate-900">Hoàn tất ký hợp đồng #{contractId}</h1>

        {trangThai === "dang-gui" && (
          <p className="text-sm text-slate-600">Đang xác nhận trạng thái hợp đồng...</p>
        )}

        {trangThai === "hoan-tat" && (
          <div className="space-y-4">
            <p className="text-lg text-emerald-700">Chúc mừng! Hợp đồng đã được ký và lưu thành công.</p>
            <p className="text-sm text-slate-600">
              Một bản sao đã được gửi tới {email || "hộp thư của bạn"}. Bạn có thể đóng trang này hoặc quay lại trang chủ.
            </p>
            <button
              type="button"
              onClick={() => router.push("/")}
              className="rounded-md bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2"
            >
              Quay về trang chủ
            </button>
          </div>
        )}

        {trangThai === "loi" && thongBaoLoi && (
          <div className="space-y-4 text-sm text-rose-800">
            <p>{thongBaoLoi}</p>
            <button
              type="button"
              onClick={() => router.refresh()}
              className="rounded-md border border-rose-300 px-3 py-2 font-medium text-rose-900 transition hover:bg-rose-50"
            >
              Thử lại xác nhận
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
