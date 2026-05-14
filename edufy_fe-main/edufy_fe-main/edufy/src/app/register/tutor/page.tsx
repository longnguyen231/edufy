"use client"

import { useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import { Card } from "@/src/component/ui/Card"
import { RegisterForm } from "@/src/component/forms/RegisterForm"
import contractApi from "@/src/service/tutor-contact-signing/contact"
import type { RegisterFormValues } from "@/src/component/forms/RegisterForm"

const moTaDieuHuong = {
  tieuDe: "Tạo tài khoản gia sư Edufy",
  phuDe:
    "Hoàn tất bước này để kích hoạt tài khoản, sau đó bạn sẽ nhận được mã OTP xác thực email trước khi nộp CV.",
}

const TrangDangKyGiaSuTuHopDong = () => {
  const searchParams = useSearchParams()
  const email = searchParams.get("email")
  const contractId = searchParams.get("contractId")
  const token = searchParams.get("token")

  const [initialValues, setInitialValues] = useState<Partial<RegisterFormValues>>({})
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchTutorInfo = async () => {
      if (!email || !contractId) {
        setIsLoading(false)
        return
      }

      try {
        setIsLoading(true)
        setError(null)
        const contractData = await contractApi.getContractForSigning(contractId, {
          token,
          email,
        })

        // Nếu hợp đồng cho phép bỏ qua đăng ký, điều hướng thẳng (phòng khi user gõ URL trực tiếp)
        if (contractData.skipRegistrationStep) {
          const params = new URLSearchParams()
          params.set("contractId", contractId)
          if (email) params.set("email", email)
          if (token) params.set("token", token)
          // Trang success xử lý finalize một lần nữa nếu cần
          window.location.replace(`/success/${contractId}?${params.toString()}`)
          return
        }

        // Parse fullName thành firstName và lastName
        const lastName = contractData.tutorLastName 
        const firstName = contractData.tutorFirstName

        setInitialValues({
          email: contractData.tutorEmail || email,
          firstName,
          lastName,
          phone: contractData.tutorPhone || "",
          dateOfBirth: contractData.tutorDob || ""
        })
      } catch (err) {
        console.error("Lỗi khi lấy thông tin tutor:", err)
        setError("Không thể tải thông tin từ hợp đồng. Vui lòng nhập thủ công.")
        // Nếu lỗi, chỉ set email từ URL params
        if (email) {
          setInitialValues({ email })
        }
      } finally {
        setIsLoading(false)
      }
    }

    fetchTutorInfo()
  }, [email, contractId, token])

  if (isLoading) {
    return (
      <main className="mx-auto w-full max-w-xl">
        <Card className="space-y-8 border border-border bg-card/95 p-8 shadow-xl backdrop-blur">
          <div className="flex items-center justify-center py-12">
            <div className="text-center space-y-4">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mx-auto" />
              <p className="text-sm text-muted-foreground">Đang tải thông tin từ hợp đồng...</p>
            </div>
          </div>
        </Card>
      </main>
    )
  }

  return (
    <main className="mx-auto w-full max-w-xl">
      <Card className="space-y-8 border border-border bg-card/95 p-8 shadow-xl backdrop-blur">
        <header className="space-y-2 text-center">
          <h1 className="text-3xl font-semibold text-foreground">{moTaDieuHuong.tieuDe}</h1>
          <p className="text-sm text-muted-foreground">{moTaDieuHuong.phuDe}</p>
        </header>

        {error && (
          <div className="rounded-lg border border-orange-200 bg-orange-50 p-4 text-sm text-orange-800">
            <p className="font-medium">⚠️ Lưu ý</p>
            <p className="mt-1">{error}</p>
          </div>
        )}

        <RegisterForm
          role="tutor"
          initialValues={initialValues}
        />
      </Card>
    </main>
  )
}

export default TrangDangKyGiaSuTuHopDong
