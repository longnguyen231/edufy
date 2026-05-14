"use client"

import { useEffect, useRef, useState } from "react"

type TermsModalProps = {
  noiDung: string
  onTrangThaiDongYThayDoi: (daDongY: boolean) => void
}

export default function TermsModal({ noiDung, onTrangThaiDongYThayDoi }: TermsModalProps) {
  // 🆕 New logic: quản lý popup điều khoản và kiểm soát trạng thái đồng ý
  const [dangMo, setDangMo] = useState(false)
  const [daCuonHet, setDaCuonHet] = useState(false)
  const [daDongY, setDaDongY] = useState(false)
  const noiDungRef = useRef<HTMLDivElement | null>(null)

  const moModal = () => {
    setDangMo(true)
    setDaCuonHet(false)
    setDaDongY(false)
    onTrangThaiDongYThayDoi(false)
  }

  const dongModal = () => {
    setDangMo(false)
  }

  useEffect(() => {
    if (!dangMo) {
      document.body.style.removeProperty("overflow")
      return
    }
    const overflowCu = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = overflowCu
    }
  }, [dangMo])

  useEffect(() => {
    if (!dangMo) {
      return
    }

    const xuLyPhimTat = (suKien: KeyboardEvent) => {
      if (suKien.key === "Escape") {
        dongModal()
      }
    }

    window.addEventListener("keydown", xuLyPhimTat)
    return () => window.removeEventListener("keydown", xuLyPhimTat)
  }, [dangMo])

  const kiemTraDaCuonHet = () => {
    const phanTu = noiDungRef.current
    if (!phanTu) {
      return
    }
    const daChamDay = Math.ceil(phanTu.scrollTop + phanTu.clientHeight) >= phanTu.scrollHeight
    if (daChamDay) {
      setDaCuonHet(true)
    }
  }

  useEffect(() => {
    if (!dangMo) {
      return
    }

    const phanTu = noiDungRef.current
    if (!phanTu) {
      return
    }

    kiemTraDaCuonHet()
    phanTu.addEventListener("scroll", kiemTraDaCuonHet)
    return () => phanTu.removeEventListener("scroll", kiemTraDaCuonHet)
  }, [dangMo])

  const thayDoiDongY = (checked: boolean) => {
    setDaDongY(checked)
    onTrangThaiDongYThayDoi(checked)
  }

  return (
    <div>
      <button
        type="button"
        onClick={moModal}
        className="rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
      >
        Xem điều khoản
      </button>

      {dangMo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 px-4">
          <div className="relative w-full max-w-2xl rounded-lg bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 className="text-lg font-semibold text-slate-900">Điều khoản ký kết</h2>
              <button
                type="button"
                onClick={dongModal}
                className="rounded-md p-1 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
                aria-label="Đóng"
              >
                ×
              </button>
            </div>

            <div ref={noiDungRef} className="max-h-[60vh] overflow-y-auto px-6 py-4 text-sm text-slate-700">
              <p className="whitespace-pre-line leading-relaxed">{noiDung}</p>
            </div>

            <div className="space-y-3 border-t border-slate-200 px-6 py-4">
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={daDongY}
                  onChange={(suKien) => thayDoiDongY(suKien.target.checked)}
                  disabled={!daCuonHet}
                  className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                <span>Tôi đồng ý với toàn bộ điều khoản.</span>
              </label>
              {!daCuonHet && (
                <p className="text-xs text-slate-500">
                  Vui lòng cuộn hết nội dung để kích hoạt checkbox đồng ý.
                </p>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={dongModal}
                  className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  onClick={() => dangMo && daDongY && dongModal()}
                  disabled={!daDongY}
                  className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-emerald-300"
                >
                  Xác nhận
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
