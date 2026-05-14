"use client"

import { useEffect, useMemo } from "react"
import { useQuery } from "@tanstack/react-query"

import FileUploadZone from "@/src/component/ui/FileUploadZone"
import { Button } from "@/src/component/ui/Button"
import { cn } from "@/src/lib/utils"
import type {
  CertificateAsset,
  TutorExtractionFieldKey,
  TutorExtractionProfile,
} from "@/src/type/tutor"
import type { TutorApplicationPayload } from "@/src/type/tutor-appilcation"
import {
  OPTIONAL_EXTRACTION_FIELD_KEYS,
  TUTOR_EXTRACTION_FIELD_KEYS,
  TUTOR_REQUIRED_EXTRACTION_FIELD_KEYS,
} from "@/src/lib/tutor-application"
import { tutorApplicationApi } from "@/src/service/tutor-contact-signing/tutor-application"
import { toast } from "sonner"
import { useS3Upload } from "@/src/hook/useS3Upload"
import gradeService from "@/src/service/grade"
import subjectService from "@/src/service/subject"

const FIELD_LABELS: Record<TutorExtractionFieldKey, string> = {
  firstName: "Tên",
  lastName: "Họ",
  dateOfBirth: "Ngày sinh",
  gender: "Giới tính",
  email: "Email",
  phone: "Số điện thoại",
  address: "Địa chỉ",
  strengths: "Điểm mạnh",
  weaknesses: "Điểm yếu",
  workExperience: "Kinh nghiệm làm việc",
  grades: "Khối lớp giảng dạy",
  subjects: "Môn học giảng dạy",
}

const GENDER_OPTIONS = [
  { value: "male", label: "Nam" },
  { value: "female", label: "Nữ" },
  { value: "other", label: "Khác" },
  { value: "prefer_not_to_say", label: "Không tiết lộ" },
]

const normalizeGenderValue = (rawValue?: string | null): TutorApplicationPayload["gender"] => {
  const normalized = rawValue?.trim().toLowerCase()
  if (normalized === "male" || normalized === "female" || normalized === "other") {
    return normalized
  }
  return "other"
}

const OPTIONAL_FIELDS = new Set(OPTIONAL_EXTRACTION_FIELD_KEYS)

export type TutorReviewStepProps = {
  extraction: TutorExtractionProfile
  certificates: CertificateAsset[]
  allowedCertificateMimeTypes: readonly string[]
  addCertificate: (file: File) => { ok: boolean; error?: string }
  removeCertificate: (id: string) => void
  onFieldChange: (field: TutorExtractionFieldKey, value: string) => void
  onBack: () => void
  isConfirming: boolean
  lastError: string | null
  hideMissingIndicators?: boolean
}

const TutorReviewStep = ({
  extraction,
  certificates,
  allowedCertificateMimeTypes,
  addCertificate,
  removeCertificate,
  onFieldChange,
  onBack,
  isConfirming,
  lastError,
  hideMissingIndicators = false,
}: TutorReviewStepProps) => {
  const certificateFiles = useMemo(
    () => certificates.map((item) => item.file),
    [certificates],
  )
  const {
    data: grades = [],
    isLoading: isLoadingGrades,
    isError: isGradesError,
  } = useQuery({
    queryKey: ["tutor-application-grades"],
    queryFn: gradeService.getGrades,
  })
  const { data: allSubjects = [] } = useQuery({
    queryKey: ["tutor-application-subjects-all"],
    queryFn: subjectService.getSubjects,
  })

  const selectedGradeId = useMemo(() => {
    const raw = extraction.fields.grades ?? ""
    const [first] = raw
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean)
    return first ?? ""
  }, [extraction.fields.grades])

  const selectedSubjectIds = useMemo(() => {
    const raw = extraction.fields.subjects ?? ""
    return raw
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean)
  }, [extraction.fields.subjects])

  const {
    data: gradeDetail,
    isLoading: isLoadingGradeDetail,
    isError: isGradeDetailError,
  } = useQuery({
    queryKey: ["tutor-application-grade-detail", selectedGradeId],
    queryFn: () => gradeService.getGradeById(selectedGradeId),
    enabled: Boolean(selectedGradeId),
  })

  const subjectsOfSelectedGrade = gradeDetail?.subjects ?? []
  const subjectsToShow = subjectsOfSelectedGrade.length > 0 ? subjectsOfSelectedGrade : allSubjects

  useEffect(() => {
    if (!selectedGradeId) {
      if (selectedSubjectIds.length > 0) {
        onFieldChange("subjects", "")
      }
      return
    }

    if (subjectsToShow.length === 0) {
      if (selectedSubjectIds.length > 0) {
        onFieldChange("subjects", "")
      }
      return
    }

    const allowedSubjectIds = new Set(subjectsToShow.map((subject) => subject.id))
    const prunedSubjectIds = selectedSubjectIds.filter((subjectId) => allowedSubjectIds.has(subjectId))
    if (prunedSubjectIds.length !== selectedSubjectIds.length) {
      onFieldChange("subjects", prunedSubjectIds.join(","))
    }
  }, [onFieldChange, selectedGradeId, selectedSubjectIds, subjectsToShow])

  const isReadyToConfirm = useMemo(() => {
    if (!extraction.isReadyForReview) {
      return false
    }
    const hasEmptyField = TUTOR_REQUIRED_EXTRACTION_FIELD_KEYS.some(
      (key) => !extraction.fields[key]?.trim(),
    )
    return !hasEmptyField
  }, [extraction.fields, extraction.isReadyForReview])

  const { handleUpload } = useS3Upload();

  const handleGradeSelect = (gradeId: string) => {
    if (gradeId === selectedGradeId) return
    onFieldChange("grades", gradeId)
    onFieldChange("subjects", "")
  }

  const handleSubjectToggle = (subjectId: string, checked: boolean) => {
    const nextIds = checked
      ? Array.from(new Set([...selectedSubjectIds, subjectId]))
      : selectedSubjectIds.filter((item) => item !== subjectId)
    onFieldChange("subjects", nextIds.join(","))
  }

  const handleCertificatesChange = (files: File[]) => {
    const existingKeys = certificates.map((item) => `${item.file.name}-${item.file.size}`)
    const incomingKeys = files.map((item) => `${item.name}-${item.size}`)

    // Remove certificates no longer present
    certificates.forEach((asset, index) => {
      const key = existingKeys[index]
      if (!incomingKeys.includes(key)) {
        removeCertificate(asset.id)
      }
    })

    // Add new certificates
    files.forEach((file) => {
      const key = `${file.name}-${file.size}`
      if (!existingKeys.includes(key)) {
        addCertificate(file)
      }
    })
  }

  return (
    <div className="space-y-6 text-slate-800">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Xác nhận thông tin cá nhân</h2>
          <p className="text-sm text-slate-600">
            Kiểm tra nội dung trích xuất và chỉnh sửa nếu cần trước khi hoàn tất.
          </p>
        </div>
      </div>

      {extraction.warnings.length > 0 ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-sm text-amber-700">
          <p className="font-semibold">Cảnh báo từ hệ thống:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {extraction.warnings.map((warning, index) => (
              <li key={`${warning}-${index}`}>{warning}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="rounded-2xl border border-orange-100 bg-white p-6 shadow-lg">
        <div className="grid gap-4 md:grid-cols-2">
          {TUTOR_EXTRACTION_FIELD_KEYS.map((key) => {
            const label = FIELD_LABELS[key]
            const value = extraction.fields[key] ?? ""
            const isOptionalField = OPTIONAL_FIELDS.has(key)
            const isMissing = !isOptionalField && extraction.missingFields.includes(key)
            const shouldHighlightMissing = !hideMissingIndicators && isMissing

            if (key === "grades") {
              const shouldHighlightGrades =
                shouldHighlightMissing ||
                (!hideMissingIndicators && !isLoadingGrades && !selectedGradeId)

              return (
                <div key={key} className="space-y-2 md:col-span-2">
                  <label className="text-sm font-medium text-slate-800" htmlFor={key}>
                    {label}
                    <span className="ml-1 text-destructive">*</span>
                  </label>
                  <div
                    className={cn(
                      "space-y-3 rounded-xl border border-slate-200 bg-white p-4",
                      shouldHighlightGrades && "border-red-400",
                    )}
                  >
                    {isLoadingGrades ? (
                      <p className="text-sm text-slate-600">Đang tải danh sách khối lớp...</p>
                    ) : isGradesError ? (
                      <p className="text-sm text-red-600">Không thể tải danh sách khối lớp. Vui lòng thử lại.</p>
                    ) : grades.length === 0 ? (
                      <p className="text-sm text-slate-600">Chưa có khối lớp nào khả dụng.</p>
                    ) : (
                      <div className="grid gap-2 sm:grid-cols-2">
                        {grades.map((grade) => {
                          const checked = selectedGradeId === grade.id
                          return (
                            <label
                              key={grade.id}
                              className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2 transition hover:border-orange-300"
                            >
                              <input
                                type="radio"
                                name="grade"
                                className="h-4 w-4 accent-orange-500"
                                checked={checked}
                                onChange={() => handleGradeSelect(grade.id)}
                              />
                              <span className="text-sm text-slate-800">{grade.name}</span>
                            </label>
                          )
                        })}
                      </div>
                    )}
                  </div>
                  {shouldHighlightGrades ? (
                    <p className="text-xs text-red-500">Vui lòng chọn một khối lớp bạn có thể giảng dạy.</p>
                  ) : null}
                </div>
              )
            }

            if (key === "subjects") {
              const shouldHighlightSubjects =
                shouldHighlightMissing ||
                (!hideMissingIndicators &&
                  selectedGradeId &&
                  selectedSubjectIds.length === 0)

              return (
                <div key={key} className="space-y-2 md:col-span-2">
                  <label className="text-sm font-medium text-slate-800" htmlFor={key}>
                    {label}
                    <span className="ml-1 text-destructive">*</span>
                  </label>
                  <div
                    className={cn(
                      "space-y-3 rounded-xl border border-slate-200 bg-white p-4",
                      shouldHighlightSubjects && "border-red-400",
                    )}
                  >
                    {!selectedGradeId ? (
                      <p className="text-sm text-slate-600">
                        Hãy chọn khối lớp trước để xem danh sách môn học tương ứng.
                      </p>
                    ) : isLoadingGradeDetail ? (
                      <p className="text-sm text-slate-700">
                        Đang tải môn học cho {grades.find((grade) => grade.id === selectedGradeId)?.name ?? "khối đã chọn"}...
                      </p>
                    ) : isGradeDetailError ? (
                      <p className="text-sm text-red-600">
                        Không thể tải môn học cho khối đã chọn. Vui lòng thử lại.
                      </p>
                    ) : (
                      <div className="space-y-2 rounded-lg border border-slate-200 p-3">
                        <p className="text-sm font-semibold text-slate-800">
                          {grades.find((grade) => grade.id === selectedGradeId)?.name ?? "Khối đã chọn"}
                        </p>
                        {subjectsToShow.length === 0 ? (
                          <p className="text-sm text-slate-600">Chưa có danh sách môn học khả dụng.</p>
                        ) : (
                          <div className="grid gap-2 sm:grid-cols-2">
                            {subjectsToShow.map((subject) => {
                              const checked = selectedSubjectIds.includes(subject.id)
                              return (
                                <label
                                  key={subject.id}
                                  className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2 transition hover:border-orange-300"
                                >
                                  <input
                                    type="checkbox"
                                    className="h-4 w-4 accent-orange-500"
                                    checked={checked}
                                    onChange={(event) => handleSubjectToggle(subject.id, event.target.checked)}
                                  />
                                  <span className="text-sm text-slate-800">{subject.name}</span>
                                </label>
                              )
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  {shouldHighlightSubjects ? (
                    <p className="text-xs text-red-500">Vui lòng chọn ít nhất một môn học bạn có thể giảng dạy.</p>
                  ) : null}
                </div>
              )
            }

            if (key === "gender") {
              return (
                <div key={key} className="space-y-2">
                  <label className="text-sm font-medium text-slate-800" htmlFor={key}>
                    {label}
                    {isOptionalField ? (
                      ""
                    ) : (
                      <span className="ml-1 text-destructive">*</span>
                    )}
                  </label>
                  <select
                    id={key}
                    className={cn(
                      "w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm outline-none transition focus-visible:border-orange-400 focus-visible:ring-2 focus-visible:ring-orange-300/40",
                      shouldHighlightMissing && "border-red-400",
                    )}
                    value={value}
                    onChange={(event) => onFieldChange(key, event.target.value)}
                  >
                    <option value="">Chọn giới tính</option>
                    {GENDER_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  {shouldHighlightMissing ? (
                    <p className="text-xs text-red-500">Trường này chưa có dữ liệu, vui lòng bổ sung.</p>
                  ) : null}
                </div>
              )
            }

            const isTextArea =
              key === "address" ||
              key === "strengths" ||
              key === "weaknesses" ||
              key === "workExperience"

            return (
              <div key={key} className={cn("space-y-2", isTextArea && "md:col-span-2")}>
                <label className="text-sm font-medium text-slate-800" htmlFor={key}>
                  {label}
                  {isOptionalField ? (
                    ""
                  ) : (
                    <span className="ml-1 text-destructive">*</span>
                  )}
                </label>
                {isTextArea ? (
                  <textarea
                    id={key}
                    value={value}
                    onChange={(event) => onFieldChange(key, event.target.value)}
                    rows={key === "address" ? 3 : 4}
                    className={cn(
                      "w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm outline-none transition focus-visible:border-orange-400 focus-visible:ring-2 focus-visible:ring-orange-300/40",
                      shouldHighlightMissing && "border-red-400",
                    )}
                  />
                ) : (
                  <input
                    id={key}
                    type={key === "dateOfBirth" ? "date" : key === "email" ? "email" : "text"}
                    value={value}
                    onChange={(event) => onFieldChange(key, event.target.value)}
                    className={cn(
                      "w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm outline-none transition focus-visible:border-orange-400 focus-visible:ring-2 focus-visible:ring-orange-300/40",
                      shouldHighlightMissing && "border-red-400",
                    )}
                  />
                )}
                {shouldHighlightMissing ? (
                  <p className="text-xs text-red-500">Trường này chưa có dữ liệu, vui lòng bổ sung.</p>
                ) : null}
              </div>
            )
          })}
        </div>
      </div>

      <section className="space-y-3 rounded-2xl border border-orange-100 bg-white p-6 shadow-lg">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Chứng chỉ tùy chọn</h3>
            <p className="text-xs text-slate-600">
              Thêm tối đa 10 tệp (PDF/JPG/PNG ≤ 10MB) để hỗ trợ quá trình xét duyệt.
            </p>
          </div>
        </div>
        <FileUploadZone
          value={certificateFiles}
          onChange={handleCertificatesChange}
          maxFiles={10}
          accept={allowedCertificateMimeTypes.join(",")}
          helperText="Bạn có thể đính kèm nhiều chứng chỉ để hỗ trợ quá trình xét duyệt."
          emptyText="Chưa có chứng chỉ nào được đính kèm."
        />
      </section>

      {lastError ? <p className="text-sm text-red-500">{lastError}</p> : null}

      <div className="flex items-center justify-end gap-3">
        <Button
          type="button"
          onClick={async () => {
            if (!isReadyToConfirm || isConfirming) return

            try {
              const certificateUrls: string[] = []
              if (certificates.length > 0) {
                for (const asset of certificates) {
                  const uploadedUrl = await handleUpload(undefined, asset.file)
                  certificateUrls.push(uploadedUrl)
                }
              }

              const strength = extraction.fields.strengths?.trim() ?? ""
              const weakness = extraction.fields.weaknesses?.trim() ?? ""
              const experience = extraction.fields.workExperience?.trim() ?? ""

              const payload: TutorApplicationPayload = {
                firstName: extraction.fields.firstName?.trim() ?? "",
                lastName: extraction.fields.lastName?.trim() ?? "",
                dateOfBirth: extraction.fields.dateOfBirth?.trim() ?? "",
                gender: normalizeGenderValue(extraction.fields.gender),
                email: extraction.fields.email?.trim() ?? "",
                phone: extraction.fields.phone?.trim() ?? "",
                address: extraction.fields.address?.trim() ?? "",
                strength: strength || undefined,
                weakness: weakness || undefined,
                experience: experience || undefined,
                subjectIds: selectedSubjectIds,
                certificates: certificateUrls.length > 0 ? certificateUrls : undefined,
              }

              await tutorApplicationApi.submitApplication(payload)

              toast.success("Nộp hồ sơ thành công", {
                description: "Chúng tôi sẽ liên hệ bạn trong vòng 3 ngày làm việc.",
              })

              onBack?.()
            } catch (err: any) {
              console.error("Apply tutor failed:", err)

              let message = "Nộp hồ sơ thất bại. Vui lòng thử lại sau."
              if (err?.response?.data?.message) message = err.response.data.message
              else if (err?.message) message = err.message

              toast.error("Nộp hồ sơ thất bại", { description: message })
            }
          }}
          disabled={!isReadyToConfirm || isConfirming}
        >
          {isConfirming ? "Đang hoàn tất..." : "Xác nhận & hoàn tất"}
        </Button>
      </div>
    </div>
  )
}

export default TutorReviewStep
