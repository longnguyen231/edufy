"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import contractApi from "@/src/service/tutor-contact-signing/contact"
import type { ContractSigningView } from "@/src/type/contact"

type TrangXemTruocProps = {
  params: {
    contractId: string
  }
}

export default function TrangXemTruocHopDong({ params }: TrangXemTruocProps) {
  const { contractId } = params
  const router = useRouter()
  const searchParams = useSearchParams()
  const email = searchParams.get("email")
  const token = searchParams.get("token")

  const [contractInfo, setContractInfo] = useState<ContractSigningView | null>(null)
  const [isLoadingContract, setIsLoadingContract] = useState(true)
  const [contractError, setContractError] = useState<string | null>(null)
  const [downloadingPdf, setDownloadingPdf] = useState(false)
  const [pdfError, setPdfError] = useState<string | null>(null)
  const contractHtml = useMemo(() => {
    if (!contractInfo?.templateContent) return null
    return { __html: contractInfo.templateContent }
  }, [contractInfo?.templateContent])
  const [dangChuyenDangKy, setDangChuyenDangKy] = useState(false)
  const [loiDangKy, setLoiDangKy] = useState<string | null>(null)

  const taiThongTinHopDong = useCallback(async () => {
    setIsLoadingContract(true)
    setContractError(null)
    try {
      const data = await contractApi.getContractForSigning(contractId, {
        token,
        email,
      })
      setContractInfo(data)
    } catch (loi) {
      const noiDung = loi instanceof Error ? loi.message : "Không thể tải hợp đồng."
      setContractError(noiDung)
    } finally {
      setIsLoadingContract(false)
    }
  }, [contractId, token, email])

  useEffect(() => {
    taiThongTinHopDong()
  }, [taiThongTinHopDong])

  const taiHopDongPdf = useCallback(async () => {
    setDownloadingPdf(true)
    setPdfError(null)
    try {
      const blob = await contractApi.getSignedContract(contractId, {
        token,
        email,
      })
      const objectUrl = URL.createObjectURL(blob)
      if (typeof window !== "undefined") {
        window.open(objectUrl, "_blank", "noopener,noreferrer")
        setTimeout(() => {
          URL.revokeObjectURL(objectUrl)
        }, 30_000)
      } else {
        URL.revokeObjectURL(objectUrl)
      }
    } catch (loi) {
      const noiDung = loi instanceof Error ? loi.message : "Không xác định"
      setPdfError(`Không thể tải file PDF: ${noiDung}`)
    } finally {
      setDownloadingPdf(false)
    }
  }, [contractId, token, email])

  const moDangKyGiaSu = async () => {
    if (dangChuyenDangKy) return
    setDangChuyenDangKy(true)
    setLoiDangKy(null)
    try {
      await contractApi.finalizeContract(contractId, {
        token,
        email,
      })

      // Nếu BE cho phép bỏ qua bước đăng ký, quay về trang thành công/Trang chủ
      if (contractInfo?.skipRegistrationStep) {
        const thamSo = new URLSearchParams()
        if (email) thamSo.set("email", email)
        if (token) thamSo.set("token", token)
        const duongDan = thamSo.toString()
          ? `/success/${contractId}?${thamSo.toString()}`
          : `/success/${contractId}`
        router.push(duongDan)
        return
      }

      const thamSo = new URLSearchParams()
      if (email) {
        thamSo.set("email", email)
      }
      thamSo.set("contractId", contractId)
      if (token) {
        thamSo.set("token", token)
      }
      router.push(`/register/tutor?${thamSo.toString()}`)
    } catch (loi) {
      const noiDung = loi instanceof Error ? loi.message : "Không xác định"
      setLoiDangKy(`Không thể hoàn tất hợp đồng: ${noiDung}`)
    } finally {
      setDangChuyenDangKy(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-10">
        <header className="space-y-2">
          <h1 className="text-3xl font-semibold text-slate-900">Xem trước hợp đồng #{contractId}</h1>
          <p className="text-sm text-slate-600">Kiểm tra kỹ nội dung trước khi xác nhận hoàn tất.</p>
        </header>

        <section className="space-y-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          {isLoadingContract ? (
            <div className="flex h-[480px] items-center justify-center text-sm text-slate-500">
              Đang tải nội dung hợp đồng...
            </div>
          ) : contractError ? (
            <div className="space-y-3 rounded-md border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
              <p>{contractError}</p>
              <button
                type="button"
                onClick={taiThongTinHopDong}
                className="rounded-md border border-rose-300 px-3 py-2 text-sm font-medium text-rose-900 transition hover:bg-rose-100"
              >
                Thử tải lại
              </button>
            </div>
          ) : contractHtml ? (
            <div
              className="max-h-[600px] overflow-auto rounded-lg border border-dashed border-slate-200 bg-white p-4 text-sm leading-relaxed text-slate-800"
              dangerouslySetInnerHTML={contractHtml}
            />
          ) : null}

          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={taiHopDongPdf}
              className="w-full rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-70"
              disabled={downloadingPdf || isLoadingContract}
            >
              {downloadingPdf ? "Đang tải file PDF..." : "Mở bản PDF đã ký"}
            </button>
            <button
              type="button"
              onClick={moDangKyGiaSu}
              className="w-full rounded-md bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-emerald-400"
              disabled={dangChuyenDangKy || isLoadingContract || !!contractError}
            >
              {dangChuyenDangKy ? "Đang hoàn tất..." : "Xác nhận & hoàn tất"}
            </button>
          </div>

          {pdfError && <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-700">{pdfError}</p>}
          {loiDangKy && (
            <p className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{loiDangKy}</p>
          )}
        </section>
      </div>
    </div>
  )
}
