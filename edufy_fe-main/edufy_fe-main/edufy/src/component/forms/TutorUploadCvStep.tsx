"use client"

import { useMemo } from "react"

import FileUploadZone from "@/src/component/ui/FileUploadZone"
import { Button } from "@/src/component/ui/Button"
import type { TutorCvUpload } from "@/src/type/tutor"

const REQUIRED_FIELDS = [
  "Họ",
  "Tên",
  "Ngày sinh",
  "Giới tính",
  "Email",
  "Số điện thoại",
  "Địa chỉ",
]

export type TutorUploadCvStepProps = {
  cvUpload: TutorCvUpload
  allowedMimeTypes: readonly string[]
  onSelectFile: (file: File | null) => { ok: boolean; error?: string }
  onSubmitCv: () => Promise<void>
  isSubmitting: boolean
  lastError: string | null
  onManualEntry: () => void
}

const formatAllowedMimeTypes = (mimeTypes: readonly string[]) =>
  mimeTypes
    .map((type) => {
      if (type === "application/pdf") return "PDF"
      if (type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document")
        return "DOCX"
      if (type === "application/msword") return "DOC"
      return type
    })
    .join(", ")

const TutorUploadCvStep = ({
  cvUpload,
  allowedMimeTypes,
  onSelectFile,
  onSubmitCv,
  isSubmitting,
  lastError,
  onManualEntry,
}: TutorUploadCvStepProps) => {
  const files = useMemo(() => (cvUpload.file ? [cvUpload.file] : []), [cvUpload.file])

  const statusLabel = useMemo(() => {
    switch (cvUpload.webhookStatus) {
      case "sending":
        return "Đang gửi CV tới webhook..."
      case "succeeded":
        return "Đã nhận CV và trích xuất dữ liệu thành công."
      case "failed":
        return cvUpload.lastWebhookError ?? "Gửi CV thất bại, vui lòng thử lại."
      default:
        return ""
    }
  }, [cvUpload.lastWebhookError, cvUpload.webhookStatus])

  const helperText = `Chỉ chấp nhận định dạng ${formatAllowedMimeTypes(allowedMimeTypes)}. Kích thước tối đa 10MB.`

  return (
    <div className="space-y-6 text-slate-800">
      <section className="rounded-2xl border border-orange-100 bg-white p-6 shadow-lg">
        <h2 className="text-lg font-semibold text-slate-900">Chuẩn bị CV</h2>
        <p className="mt-2 text-sm text-slate-600">
          CV cần bao gồm đầy đủ thông tin sau để hệ thống xử lý chính xác:
        </p>
        <ul className="mt-3 list-disc space-y-1 pl-6 text-sm text-slate-700">
          {REQUIRED_FIELDS.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>

      <section className="space-y-4 rounded-2xl border border-orange-100 bg-white p-6 shadow-lg">
        <FileUploadZone
          value={files}
          onChange={(next) => {
            const first = next.at(-1) ?? null
            onSelectFile(first)
          }}
          maxFiles={1}
          accept={allowedMimeTypes.join(",")}
          helperText={helperText}
          emptyText="Chưa có tệp nào được chọn."
        />

        {statusLabel ? (
          <p className="text-sm text-orange-600" data-status={cvUpload.webhookStatus}>
            {statusLabel}
          </p>
        ) : null}
        {lastError && cvUpload.webhookStatus !== "failed" ? (
          <p className="text-sm text-red-500">{lastError}</p>
        ) : null}

        <div className="flex items-center justify-between gap-3">
          <Button
            type="button"
            variant="ghost"
            className="text-orange-600 hover:bg-orange-100"
            onClick={onManualEntry}
            disabled={isSubmitting}
          >
            Điền thông tin thủ công
          </Button>
          <Button type="button" onClick={onSubmitCv} disabled={!cvUpload.file || isSubmitting}>
            {isSubmitting ? "Đang gửi CV..." : cvUpload.webhookStatus === "succeeded" ? "Gửi lại CV" : "Gửi CV"}
          </Button>
        </div>
      </section>
    </div>
  )
}

export default TutorUploadCvStep
