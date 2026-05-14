"use client"

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import SignatureCanvas from "react-signature-canvas"
import TermsModal from "@/src/component/contract-components/TermsModal"
import contractApi from "@/src/service/tutor-contact-signing/contact"
import TutorSubscriptionView from "@/src/component/tutor/TutorSubscriptionView"
import { Button } from "@/src/component/ui/Button"
import type { ContractSigningView } from "@/src/type/contact"
import { toast } from "sonner"


type TrangKyProps = {
  params: {
    contractId: string
  }
}

type ThongBao = {
  loai: "error" | "info"
  noiDung: string
}

const NOI_DUNG_DIEU_KHOAN = `1. Phạm vi áp dụng: Hợp đồng này điều chỉnh việc hợp tác giữa Edufy (Bên A) và Gia sư (Bên B) trong hoạt động cung cấp dịch vụ trên nền tảng Edufy.
2. Tính chính xác thông tin: Bên B cung cấp thông tin cá nhân, trình độ và giấy tờ chuyên môn trung thực; mọi cập nhật phải phản hồi trong vòng 02 ngày làm việc khi Edufy yêu cầu.
3. Bảo mật tài khoản và chữ ký: Bên B tự bảo quản tài khoản, không chia sẻ cho bên thứ ba; mọi thao tác ký từ tài khoản được xem là do Bên B thực hiện.
4. Quy trình ký và hiệu lực: Chữ ký điện tử sẽ được chèn vào vị trí đại diện Bên B. Hợp đồng có hiệu lực khi hai bên ký đủ và kích hoạt trên hệ thống Edufy.
5. Nghĩa vụ cung cấp dịch vụ: Bên B thực hiện giờ dạy/đơn hàng đúng cam kết, tuân thủ quy định chất lượng dịch vụ và Quy tắc ứng xử của Edufy.
6. Thù lao và thanh toán: Mức thù lao/đơn giá theo hợp đồng hoặc phụ lục kèm theo. Edufy đối soát và chi trả qua tài khoản thanh toán Bên B đã đăng ký theo kỳ đã thông báo.
7. Bảo vệ dữ liệu: Edufy lưu trữ hợp đồng và dữ liệu liên quan để phục vụ quản trị, đối soát và tuân thủ pháp luật; việc xử lý dữ liệu tuân theo Chính sách quyền riêng tư của Edufy.
8. Hỗ trợ và phối hợp: Bên B phối hợp cung cấp thông tin, chứng từ khi phát sinh kiểm tra, khiếu nại hoặc yêu cầu từ cơ quan quản lý.
9. Vi phạm và chấm dứt: Mỗi bên có quyền tạm ngưng hoặc chấm dứt hợp đồng nếu bên kia vi phạm nghĩa vụ và không khắc phục trong thời hạn hợp lý; quyền lợi đã phát sinh được xử lý theo thỏa thuận.
10. Giải quyết tranh chấp: Tranh chấp được ưu tiên giải quyết bằng thương lượng; nếu không thành, các bên có thể yêu cầu cơ quan có thẩm quyền giải quyết theo pháp luật Việt Nam.
11. Bảo mật thông tin học viên: Bên B giữ bí mật dữ liệu học viên, không thu thập hay sử dụng cho mục đích ngoài phạm vi dạy học trên Edufy.
12. Không chuyển nhượng: Bên B không chuyển giao tài khoản, hợp đồng hoặc lớp cho bên thứ ba nếu chưa được Edufy chấp thuận trước bằng văn bản hoặc xác nhận điện tử.
13. Sử dụng thương hiệu: Bên B chỉ được sử dụng tên, logo, tài liệu của Edufy theo hướng dẫn; không được gây hiểu nhầm rằng Bên B là đại diện pháp lý của Edufy.
14. Nghĩa vụ thuế và hóa đơn: Bên B tự kê khai, nộp thuế theo quy định và cung cấp hóa đơn/chứng từ hợp lệ khi Edufy yêu cầu để đối soát thanh toán.
15. Đảm bảo thiết bị và đường truyền: Bên B chuẩn bị thiết bị, phần mềm và đường truyền ổn định; sự cố kỹ thuật phát sinh từ phía Bên B sẽ do Bên B tự khắc phục.
16. Lưu trữ chứng từ: Bên B lưu giữ bằng chứng giờ dạy, trao đổi và biên bản nghiệm thu (nếu có) tối thiểu 06 tháng để phục vụ kiểm tra khi cần thiết.
17. Bồi thường thiệt hại: Bên B chịu trách nhiệm và bồi thường thiệt hại thực tế phát sinh cho Edufy hoặc bên thứ ba do lỗi hoặc vi phạm nghĩa vụ của mình, trừ trường hợp bất khả kháng.
18. Thông báo: Mọi thông báo chính thức sẽ được gửi qua email đã đăng ký; bên nhận có trách nhiệm kiểm tra và phản hồi trong thời hạn hợp lý.
19. Sửa đổi, bổ sung: Mọi thay đổi hợp đồng phải lập thành phụ lục hoặc được xác nhận điện tử trên hệ thống Edufy và có giá trị như hợp đồng chính.
20. Hiệu lực từng phần: Nếu điều khoản nào vô hiệu, phần còn lại vẫn có hiệu lực; các bên phối hợp thay thế bằng điều khoản hợp pháp và tương đương về mục đích.`

export default function TrangKyHopDong({ params }: TrangKyProps) {
  const { contractId } = params
  const router = useRouter()
  const searchParams = useSearchParams()
  const email = searchParams.get("email")
  const token = searchParams.get("token")
  const [contractInfo, setContractInfo] = useState<ContractSigningView | null>(null)
  const [isLoadingContractInfo, setIsLoadingContractInfo] = useState(true)
  const [contractInfoError, setContractInfoError] = useState<string | null>(null)
  const [contractInfoFetchToken, setContractInfoFetchToken] = useState(0)
  const [isSubscriptionStepDone, setIsSubscriptionStepDone] = useState(false)

  const tutorId = contractInfo?.tutorId ?? null
  const handleSubscriptionQrGenerated = useCallback(() => {
    // QR đã được tạo, chờ polling kích hoạt hợp đồng
  }, [])
  const handleSubscriptionActivated = useCallback(() => {
    setIsSubscriptionStepDone(true)
  }, [])

  const bangChuKyRef = useRef<SignatureCanvas | null>(null)

  useEffect(() => {
    let daHuy = false

    const taiThongTinHopDong = async () => {
      setIsLoadingContractInfo(true)
      setContractInfoError(null)
      setContractInfo(null)
      setIsSubscriptionStepDone(false)
      try {
        const thongTin = await contractApi.getContractForSigning(contractId, {
          token,
          email,
        })
        if (!daHuy) {
          setContractInfo(thongTin)
        }
      } catch (loi) {
        const noiDung = loi instanceof Error ? loi.message : "Không thể tải thông tin hợp đồng."
        if (!daHuy) {
          setContractInfoError(noiDung)
        }
      } finally {
        if (!daHuy) {
          setIsLoadingContractInfo(false)
        }
      }
    }

    taiThongTinHopDong()

    return () => {
      daHuy = true
    }
  }, [contractId, contractInfoFetchToken, token, email])

  const [duLieuChuKy, setDuLieuChuKy] = useState<string | null>(null)
  const [dangTai, setDangTai] = useState(false)
  const [thongBao, setThongBao] = useState<ThongBao | null>(null)
  const [daDongYDieuKhoan, setDaDongYDieuKhoan] = useState(false)
  const contractHtml = useMemo(() => {
    if (!contractInfo?.templateContent) {
      return null
    }
    return { __html: contractInfo.templateContent }
  }, [contractInfo?.templateContent])

  const luuChuKy = () => {
    if (!bangChuKyRef.current) {
      setThongBao({ loai: "error", noiDung: "Không thể truy cập bảng ký. Vui lòng tải lại trang." })
      return
    }

    if (bangChuKyRef.current.isEmpty()) {
      setThongBao({ loai: "error", noiDung: "Vui lòng ký trước khi lưu." })
      return
    }

    const base64 = bangChuKyRef.current.getTrimmedCanvas().toDataURL("image/png")
    setDuLieuChuKy(base64)
    setThongBao({ loai: "info", noiDung: "Đã lưu chữ ký tạm. Hãy kéo thả vào hợp đồng để hoàn tất." })
  }

  const xoaChuKy = () => {
    bangChuKyRef.current?.clear()
    setDuLieuChuKy(null)
    setThongBao({ loai: "info", noiDung: "Đã xóa chữ ký. Vui lòng ký lại." })
  }

  const xuLyGui = async (suKien: FormEvent<HTMLFormElement>) => {
    suKien.preventDefault()

    if (!duLieuChuKy) {
      setThongBao({ loai: "error", noiDung: "Bạn chưa lưu chữ ký." })
      return
    }

    if (!daDongYDieuKhoan) {
      setThongBao({ loai: "error", noiDung: "Vui lòng đọc và đồng ý điều khoản trước khi ký." })
      return
    }

    if (!contractInfo) {
      setThongBao({ loai: "error", noiDung: "Hệ thống chưa tải xong nội dung hợp đồng." })
      return
    }

    setDangTai(true)
    setThongBao(null)

    try {
      const base64Signature = duLieuChuKy.split(",")[1] ?? ""
      const hopDongValue = Number(contractInfo.contractValue || contractInfo.contractRate || 0)
      const payload = {
        contractId,
        signature: base64Signature,
        signerRole: "PARTY_B_TUTOR",
        contractValue: Number.isFinite(hopDongValue) && hopDongValue > 0 ? hopDongValue : undefined,
        paymentAccount: contractInfo.paymentAccount || undefined,
      }

      const capNhat = await contractApi.signContract(payload, {
        token,
        email,
      })
      if (capNhat) {
        setContractInfo(capNhat)
      }
      toast.success("Đã gắn chữ ký vào hợp đồng.")

      const thamSo = new URLSearchParams()
      if (email) thamSo.set("email", email)
      if (token) thamSo.set("token", token)
      const duongDan = thamSo.toString()
        ? `/preview/${contractId}?${thamSo.toString()}`
        : `/preview/${contractId}`
      router.push(duongDan)
    } catch (loi) {
      const noiDung = loi instanceof Error ? loi.message : "Không xác định"
      setThongBao({ loai: "error", noiDung: `Không thể ký hợp đồng: ${noiDung}` })
    } finally {
      setDangTai(false)
    }
  }

  if (!isSubscriptionStepDone) {
    return (
      <div className="min-h-screen bg-slate-50">
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-10">
          <header className="space-y-2">
            <h1 className="text-3xl font-semibold text-slate-900">Bước 1 · Đăng ký gói hoạt động</h1>
            <p className="text-sm text-slate-600">
              Hoàn tất thanh toán subscription để kích hoạt tài khoản trước khi ký hợp đồng #{contractId}.
            </p>
          </header>

          <section className="space-y-4">
            {isLoadingContractInfo ? (
              <div className="rounded-3xl border border-orange-100 bg-white/90 p-6 shadow-sm">
                <p className="text-sm text-slate-600">Đang tải thông tin hợp đồng...</p>
              </div>
            ) : contractInfoError ? (
              <div className="space-y-4 rounded-3xl border border-rose-200 bg-rose-50/90 p-6 shadow-sm">
                <p className="text-sm font-semibold text-rose-700">
                  Không thể lấy thông tin hợp đồng: {contractInfoError}
                </p>
                <Button
                  variant="outline"
                  className="w-full sm:w-auto"
                  onClick={() => setContractInfoFetchToken((lan) => lan + 1)}
                >
                  Thử tải lại
                </Button>
              </div>
            ) : !tutorId ? (
              <div className="rounded-3xl border border-amber-200 bg-amber-50/90 p-6 shadow-sm">
                <p className="text-sm text-amber-700">
                  Không tìm thấy thông tin tài khoản gia sư trong hợp đồng. Vui lòng liên hệ quản trị viên để được hỗ trợ.
                </p>
              </div>
            ) : (
              <TutorSubscriptionView
                tutorId={tutorId}
                emailFromLink={email}
                tokenFromLink={token}
                onQrGenerated={handleSubscriptionQrGenerated}
                onSubscriptionActivated={handleSubscriptionActivated}
              />
            )}
          </section>

        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-10">
        <header className="space-y-2">
          <h1 className="text-3xl font-semibold text-slate-900">Ký hợp đồng #{contractId}</h1>
          <p className="text-sm text-slate-600">
            Vui lòng ký trực tiếp trên bảng bên dưới, sau đó kéo chữ ký vào bản hợp đồng để hoàn tất.
          </p>
        </header>

        {thongBao && (
          <div
            className={`rounded-lg border px-4 py-3 text-sm ${thongBao.loai === "error"
              ? "border-rose-200 bg-rose-50 text-rose-800"
              : "border-sky-200 bg-sky-50 text-sky-800"
              }`}
          >
            {thongBao.noiDung}
          </div>
        )}

        <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Bảng ký điện tử</h2>
          <div className="mt-4 h-64 rounded-md border border-dashed border-slate-300 bg-slate-100">
            <SignatureCanvas
              ref={bangChuKyRef}
              penColor="#0f172a"
              backgroundColor="transparent"
              canvasProps={{ className: "h-full w-full rounded-md" }}
            />
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={luuChuKy}
              className="rounded-md bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2"
            >
              Lưu chữ ký
            </button>
            <button
              type="button"
              onClick={xoaChuKy}
              className="rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-300 focus:ring-offset-2"
            >
              Xóa chữ ký
            </button>
          </div>
          {duLieuChuKy && (
            <div className="mt-6 space-y-2">
              <p className="text-sm font-medium text-slate-700">Xem trước chữ ký (PNG):</p>
              <div className="rounded-md border border-slate-200 bg-white p-3">
                <img src={duLieuChuKy} alt="Chữ ký đã lưu" className="mx-auto h-32 object-contain" />
              </div>
            </div>
          )}
        </section>

        {contractHtml && (
          <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Hợp đồng cần ký</h2>
                <p className="mt-1 text-sm text-slate-600">
                  Nội dung bên dưới là bản hợp đồng chính thức. Vị trí chữ ký Bên B đã được cố định trong phần cuối.
                </p>
              </div>
            </div>
            <div
              className="mt-4 max-h-[600px] overflow-auto rounded-lg border border-dashed border-slate-300 bg-white p-4 text-sm leading-relaxed text-slate-800 contract-html-preview"
              dangerouslySetInnerHTML={contractHtml}
            />
          </section>
        )}

        <form onSubmit={xuLyGui} className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Thông tin áp dụng chữ ký</h2>
          <div className="mt-4 space-y-2 text-sm text-slate-600">
            <p className="italic text-slate-500">
              Chữ ký điện tử sẽ được tự động chèn vào khung <strong>ĐẠI DIỆN BÊN B</strong> trong hợp đồng ngay sau khi bạn nhấn
              “Ký hợp đồng”. Bạn có thể xem lại phần hợp đồng phía trên để xác nhận chữ ký đã xuất hiện đúng vị trí.
            </p>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <TermsModal noiDung={NOI_DUNG_DIEU_KHOAN} onTrangThaiDongYThayDoi={setDaDongYDieuKhoan} />
            <p className="text-xs text-slate-500">
              Checkbox đồng ý sẽ chỉ khả dụng sau khi bạn cuộn hết nội dung điều khoản.
            </p>
          </div>

          <button
            type="submit"
            disabled={dangTai || !duLieuChuKy || !daDongYDieuKhoan || !contractInfo}
            className="mt-6 w-full rounded-md bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-emerald-300"
          >
            {dangTai ? "Đang ký hợp đồng..." : "Ký hợp đồng"}
          </button>
        </form>
      </div>
    </div>
  )
}
