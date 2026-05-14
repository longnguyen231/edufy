"use client"

import { useEffect, useMemo } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/src/component/ui/Card"
import TutorReviewStep from "@/src/component/forms/TutorReviewStep"
import { useTutorApplication } from "@/src/hook/useTutorApplication"
import { TUTOR_REQUIRED_EXTRACTION_FIELD_KEYS } from "@/src/lib/tutor-application"
import { Button } from "@/src/component/ui/Button"
import * as Tabs from "@radix-ui/react-tabs"
import { CheckCircle, Clock, Shield } from "lucide-react"

const ApplyPage = () => {
  const {
    extraction,
    certificates,
    missingFields,
    warnings,
    allowedCertificateMimeTypes,
    isConfirming,
    lastError,
    updateField,
    addCertificate,
    removeCertificate,
    resetAll,
    startManualEntry,
    isManualEntry,
    isManualSubmitting
  } = useTutorApplication()

  useEffect(() => {
    // Chạy một lần để khởi tạo chế độ nhập tay, tránh lặp setState gây loop
    startManualEntry()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const canConfirm = useMemo(() => {
    const hasEmptyField = TUTOR_REQUIRED_EXTRACTION_FIELD_KEYS.some(
      (key) => !extraction.fields[key]?.trim(),
    )
    return extraction.isReadyForReview && !hasEmptyField
  }, [extraction.fields, extraction.isReadyForReview])

  const handleRestart = () => {
    resetAll()
    startManualEntry()
  }

  return (
    <main className="bg-[#fff7ed]">
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-white via-[#fffbf5] to-[#fdebd3]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(255,176,31,0.25),transparent_60%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_right,rgba(254,215,170,0.35),transparent_65%)]" />

        <div className="relative container mx-auto grid gap-12 px-4 py-20 lg:grid-cols-[minmax(0,0.38fr)_minmax(0,0.62fr)] lg:items-start">
          <div className="space-y-10 text-slate-900">
            <div className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white/70 px-4 py-1 text-xs font-semibold uppercase tracking-[0.3em] text-orange-500 shadow-sm">
              Đội ngũ gia sư Edufy
            </div>
            <div className="space-y-5">
              <h1 className="text-4xl font-black leading-tight drop-shadow-sm sm:text-5xl lg:text-6xl">
                Cùng Edufy lan tỏa tri thức và cảm hứng học tập
              </h1>
              <p className="max-w-xl text-sm text-slate-600 sm:text-base">
                Hoàn thiện hồ sơ chất lượng cao để được ghép đôi với học viên phù hợp, nhận hỗ trợ chuyên môn từ đội ngũ Edufy và khai thác tối đa thời gian rảnh của bạn.
              </p>
            </div>

            <Card className="border-orange-100 bg-white/90 text-slate-900 shadow-xl backdrop-blur">
              <CardHeader className="flex flex-col gap-4">
                <CardTitle className="text-lg font-semibold text-slate-900">Cam kết từ Edufy</CardTitle>
                <CardDescription className="text-slate-600">
                  Chúng tôi đồng hành cùng bạn xuyên suốt quá trình giảng dạy với các nguồn lực được chuẩn hóa.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 text-sm text-slate-700">
                <div className="flex items-start gap-3">
                  <CheckCircle className="mt-1 h-4 w-4 text-emerald-500" />
                  <span>Lộ trình onboarding cá nhân hóa, cung cấp tài nguyên giảng dạy theo từng môn học.</span>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="mt-1 h-4 w-4 text-sky-500" />
                  <span>Chủ động thời gian với lịch dạy linh hoạt, hệ thống nhắc lịch giúp tối ưu hiệu suất.</span>
                </div>
                <div className="flex items-start gap-3">
                  <Shield className="mt-1 h-4 w-4 text-amber-500" />
                  <span>Hợp đồng rõ ràng, đảm bảo quyền lợi và thanh toán minh bạch cho từng buổi học.</span>
                </div>
              </CardContent>
            </Card>

            <Tabs.Root defaultValue="benefits" className="space-y-4">
              <Tabs.List className="inline-flex rounded-full bg-white/80 p-1 text-xs font-semibold uppercase tracking-[0.2em] text-slate-500 shadow">
                <Tabs.Trigger
                  value="benefits"
                  className="rounded-full px-4 py-2 transition data-[state=active]:bg-orange-500 data-[state=active]:text-white"
                >
                  Lợi ích
                </Tabs.Trigger>
                <Tabs.Trigger
                  value="requirements"
                  className="rounded-full px-4 py-2 transition data-[state=active]:bg-orange-500 data-[state=active]:text-white"
                >
                  Điều kiện
                </Tabs.Trigger>
                <Tabs.Trigger
                  value="process"
                  className="rounded-full px-4 py-2 transition data-[state=active]:bg-orange-500 data-[state=active]:text-white"
                >
                  Quy trình
                </Tabs.Trigger>
              </Tabs.List>

              <Tabs.Content value="benefits" className="space-y-2 text-sm text-slate-600">
                <p>• Nhận hỗ trợ pedagogical alignment từ đội ngũ chuyên môn.</p>
                <p>• Tham gia cộng đồng gia sư để chia sẻ kinh nghiệm và tài liệu chất lượng.</p>
              </Tabs.Content>
              <Tabs.Content value="requirements" className="space-y-2 text-sm text-slate-600">
                <p>• Sở hữu chứng chỉ hợp lệ và tối thiểu 01 năm kinh nghiệm giảng dạy.</p>
                <p>• Cam kết duy trì chất lượng buổi học và phản hồi học viên trong vòng 24h.</p>
              </Tabs.Content>
              <Tabs.Content value="process" className="space-y-2 text-sm text-slate-600">
                <p>• Bước 1: Điền thông tin cá nhân.</p>
                <p>• Bước 2: Kiểm tra, bổ sung thông tin và gửi hồ sơ.</p>
                <p>• Bước 3: Edufy phỏng vấn và ghép đôi với học viên phù hợp.</p>
              </Tabs.Content>
            </Tabs.Root>
          </div>

          <div className="relative">
            <div className="absolute inset-0 rounded-[32px] bg-white/10 blur-3xl" />
            <div className="relative">
              <main className="min-h-screen bg-gradient-to-br from-orange-50 via-amber-50 to-orange-100 py-12">
                <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-6">
                  <header className="space-y-3 text-center text-slate-900">
                    <h1 className="text-3xl font-bold">Đăng ký trở thành gia sư Edufy</h1>
                    <p className="text-sm text-slate-600">
                      Điền đầy đủ thông tin CV thủ công, rà soát lại và gửi hồ sơ trong ít phút.
                    </p>
                  </header>

                  <section className="space-y-8 rounded-3xl border border-orange-100 bg-white/90 p-8 text-slate-900 shadow-xl shadow-orange-100/50 backdrop-blur">
                    <TutorReviewStep
                      extraction={extraction}
                      certificates={certificates}
                      allowedCertificateMimeTypes={allowedCertificateMimeTypes}
                      addCertificate={addCertificate}
                      removeCertificate={removeCertificate}
                      onFieldChange={updateField}
                      onBack={handleRestart}
                      // isConfirming={isConfirming}
                      isConfirming={isConfirming || isManualSubmitting}
                      lastError={lastError}
                      hideMissingIndicators={isManualEntry}
                    />

                    <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
                      <span>
                        {missingFields.length > 0
                          ? `Trường còn thiếu: ${missingFields.join(", ")}`
                          : warnings.length > 0
                            ? `Cảnh báo: ${warnings.join(" | ")}`
                            : extraction.isReadyForReview
                              ? "Thông tin đã sẵn sàng để xác nhận."
                              : "Vui lòng nhập thông tin để tiếp tục."}
                      </span>
                      {!canConfirm ? (
                        <span>Vui lòng nhập đủ các trường bắt buộc để bật nút xác nhận.</span>
                      ) : null}
                    </div>
                  </section>

                  <footer className="flex items-center justify-between text-xs text-slate-600">
                    <Button
                      variant="ghost"
                      onClick={handleRestart}
                      className="text-orange-600 hover:bg-orange-100"
                    >
                      Làm mới biểu mẫu
                    </Button>
                    <span>Điền đủ các trường bắt buộc để bật nút xác nhận.</span>
                  </footer>
                </div>
              </main>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}

export default ApplyPage
