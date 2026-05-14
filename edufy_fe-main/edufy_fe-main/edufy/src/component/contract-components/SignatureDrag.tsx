"use client"

import { useCallback, useEffect, useRef, useState, type PointerEvent as PointerEventReact, type SyntheticEvent } from "react"
import ContractPDFPreview, { type TrangThaiTaiHopDong } from "./ContractPDFPreview"

type ToaDo = { x: number; y: number }
type KichThuoc = { width: number; height: number }

type SignatureDragProps = {
  signatureDataUrl: string | null
  pdfUrl: string | null
  trangThaiPdf: TrangThaiTaiHopDong
  thongDiepPdf?: string | null
  onViTriThayDoi?: (toaDo: ToaDo, kichThuocKhung: KichThuoc) => void
  onThuLaiPdf?: () => void
  className?: string
}

export default function SignatureDrag({
  signatureDataUrl,
  pdfUrl,
  trangThaiPdf,
  thongDiepPdf,
  onViTriThayDoi,
  onThuLaiPdf,
  className = ""
}: SignatureDragProps) {
  // 🆕 New logic: gom toàn bộ xử lý kéo-thả chữ ký và cập nhật kích thước khung PDF
  const containerRef = useRef<HTMLDivElement | null>(null)
  const dangKeoRef = useRef(false)
  const buTruKeoRef = useRef<ToaDo>({ x: 0, y: 0 })

  const [viTriChuKy, setViTriChuKy] = useState<ToaDo>({ x: 0, y: 0 })
  const [kichThuocChuKy, setKichThuocChuKy] = useState<KichThuoc>({ width: 0, height: 0 })
  const [kichThuocKhung, setKichThuocKhung] = useState<KichThuoc>({ width: 0, height: 0 })
  const [dangKeo, setDangKeo] = useState(false)

  const capNhatKichThuocKhung = useCallback(() => {
    if (!containerRef.current) {
      return
    }
    const rect = containerRef.current.getBoundingClientRect()
    const kichThuocMoi = { width: rect.width, height: rect.height }
    setKichThuocKhung(kichThuocMoi)
  }, [])

  useEffect(() => {
    if (typeof window === "undefined") {
      return
    }

    capNhatKichThuocKhung()

    if (typeof ResizeObserver !== "undefined" && containerRef.current) {
      const observer = new ResizeObserver(() => capNhatKichThuocKhung())
      observer.observe(containerRef.current)
      return () => observer.disconnect()
    }

    window.addEventListener("resize", capNhatKichThuocKhung)
    return () => window.removeEventListener("resize", capNhatKichThuocKhung)
  }, [capNhatKichThuocKhung])

  useEffect(() => {
    setViTriChuKy((viTriHienTai) => {
      const gioiHanX = Math.max(0, kichThuocKhung.width - kichThuocChuKy.width)
      const gioiHanY = Math.max(0, kichThuocKhung.height - kichThuocChuKy.height)
      const x = Math.min(Math.max(0, viTriHienTai.x), gioiHanX)
      const y = Math.min(Math.max(0, viTriHienTai.y), gioiHanY)
      if (x === viTriHienTai.x && y === viTriHienTai.y) {
        return viTriHienTai
      }
      return { x, y }
    })
  }, [kichThuocChuKy.height, kichThuocChuKy.width, kichThuocKhung.height, kichThuocKhung.width])

  useEffect(() => {
    if (!onViTriThayDoi) {
      return
    }
    onViTriThayDoi(
      { x: Math.round(viTriChuKy.x), y: Math.round(viTriChuKy.y) },
      { width: Math.round(kichThuocKhung.width), height: Math.round(kichThuocKhung.height) }
    )
  }, [onViTriThayDoi, viTriChuKy.x, viTriChuKy.y, kichThuocKhung.width, kichThuocKhung.height])

  useEffect(() => {
    if (!signatureDataUrl) {
      setViTriChuKy({ x: 0, y: 0 })
      setKichThuocChuKy({ width: 0, height: 0 })
    }
  }, [signatureDataUrl])

  const batDauKeoChuKy = (suKien: PointerEventReact<HTMLImageElement>) => {
    if (!containerRef.current) {
      return
    }

    suKien.preventDefault()
    const rect = containerRef.current.getBoundingClientRect()
    const toaDoTrongKhung = {
      x: suKien.clientX - rect.left,
      y: suKien.clientY - rect.top,
    }
    buTruKeoRef.current = {
      x: toaDoTrongKhung.x - viTriChuKy.x,
      y: toaDoTrongKhung.y - viTriChuKy.y,
    }
    dangKeoRef.current = true
    setDangKeo(true)

    try {
      suKien.currentTarget.setPointerCapture(suKien.pointerId)
    } catch {
      // 🆕 New logic: bỏ qua nếu trình duyệt không hỗ trợ Pointer Events nâng cao
    }
  }

  const diChuyenChuKy = (suKien: PointerEventReact<HTMLImageElement>) => {
    if (!dangKeoRef.current || !containerRef.current) {
      return
    }

    suKien.preventDefault()
    const rect = containerRef.current.getBoundingClientRect()
    const toaDoTrongKhung = {
      x: suKien.clientX - rect.left,
      y: suKien.clientY - rect.top,
    }

    const gioiHanX = Math.max(0, rect.width - kichThuocChuKy.width)
    const gioiHanY = Math.max(0, rect.height - kichThuocChuKy.height)

    const xMoi = Math.min(Math.max(0, toaDoTrongKhung.x - buTruKeoRef.current.x), gioiHanX)
    const yMoi = Math.min(Math.max(0, toaDoTrongKhung.y - buTruKeoRef.current.y), gioiHanY)

    setViTriChuKy({ x: xMoi, y: yMoi })
  }

  const ketThucKeoChuKy = (suKien: PointerEventReact<HTMLImageElement>) => {
    if (!dangKeoRef.current) {
      return
    }

    dangKeoRef.current = false
    setDangKeo(false)

    try {
      suKien.currentTarget.releasePointerCapture(suKien.pointerId)
    } catch {
      // 🆕 New logic: bỏ qua nếu trình duyệt không hỗ trợ Pointer Events nâng cao
    }
  }

  const ghiNhanKichThuocChuKy = (suKien: SyntheticEvent<HTMLImageElement>) => {
    const phanTu = suKien.currentTarget
    const width = phanTu.offsetWidth
    const height = phanTu.offsetHeight
    setKichThuocChuKy({ width, height })

    if (!containerRef.current) {
      return
    }

    const rect = containerRef.current.getBoundingClientRect()
    const x = Math.max(0, (rect.width - width) / 2)
    const y = Math.max(0, (rect.height - height) / 2)
    setViTriChuKy({ x, y })
  }

  return (
    <div className={`relative ${className}`.trim()}>
      <ContractPDFPreview
        pdfUrl={pdfUrl}
        trangThai={trangThaiPdf}
        thongDiep={thongDiepPdf}
        hanhDongThuLai={
          onThuLaiPdf ? (
            <button
              type="button"
              onClick={onThuLaiPdf}
              className="rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
            >
              Thử tải lại
            </button>
          ) : null
        }
        khongVien
        className="h-full w-full"
      />

      <div
        ref={containerRef}
        className="absolute inset-0 z-10"
      >
        {!signatureDataUrl && (
          <div className="flex h-full w-full items-center justify-center">
            <p className="rounded-md bg-white/80 px-4 py-2 text-sm text-slate-600">
              Vui lòng lưu chữ ký để bắt đầu kéo thả.
            </p>
          </div>
        )}

        {signatureDataUrl && (
          <img
            src={signatureDataUrl}
            alt="Chữ ký đã lưu"
            onPointerDown={batDauKeoChuKy}
            onPointerMove={diChuyenChuKy}
            onPointerUp={ketThucKeoChuKy}
            onPointerCancel={ketThucKeoChuKy}
            onLoad={ghiNhanKichThuocChuKy}
            className={`absolute h-24 cursor-grab select-none object-contain transition-transform duration-75 ${dangKeo ? "cursor-grabbing scale-[1.02]" : ""}`.trim()}
            style={{ left: `${viTriChuKy.x}px`, top: `${viTriChuKy.y}px` }}
            draggable={false}
          />
        )}
      </div>
    </div>
  )
}
