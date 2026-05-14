"use client"

import { useEffect, useState } from "react"
import { useQuery } from "@tanstack/react-query"

import { Button } from "@/src/component/ui/Button"
import { cn } from "@/src/lib/utils"
import gradeService from "@/src/service/grade"
import subjectService from "@/src/service/subject"
import preferenceService from "@/src/service/preferences"
import type { PreferencesPayload } from "@/src/type/student"

type TutorNeedsModalProps = {
  isOpen: boolean
  onSkip: () => void
  onSave: (payload: PreferencesPayload) => void
  accountId?: string
}

const TutorNeedsModal = ({ isOpen, onSkip, onSave, accountId }: TutorNeedsModalProps) => {
  const [selectedGradeId, setSelectedGradeId] = useState("")
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (!isOpen) return
    setSelectedGradeId("")
    setSelectedSubjectIds([])
    setError(null)
  }, [isOpen])

  const {
    data: gradeOptions = [],
    isLoading: isLoadingGrades,
    isError: isGradesError,
  } = useQuery({
    queryKey: ["tutor-needs-grades"],
    queryFn: gradeService.getGrades,
    enabled: isOpen,
  })

  const {
    data: gradeDetail,
    isLoading: isLoadingGradeDetail,
    isError: isGradeDetailError,
  } = useQuery({
    queryKey: ["tutor-needs-grade-detail", selectedGradeId],
    queryFn: () => gradeService.getGradeById(selectedGradeId),
    enabled: isOpen && Boolean(selectedGradeId),
  })
  const { data: allSubjects = [] } = useQuery({
    queryKey: ["tutor-needs-subjects-all"],
    queryFn: subjectService.getSubjects,
    enabled: isOpen,
  })

  const subjectsOfSelectedGrade = gradeDetail?.subjects ?? []
  const subjectsToShow = subjectsOfSelectedGrade.length > 0 ? subjectsOfSelectedGrade : allSubjects

  useEffect(() => {
    if (!selectedGradeId) {
      if (selectedSubjectIds.length > 0) {
        setSelectedSubjectIds([])
      }
      return
    }
    if (subjectsToShow.length === 0 && selectedSubjectIds.length > 0) {
      setSelectedSubjectIds([])
      return
    }
    const allowed = new Set(subjectsToShow.map((item) => item.id))
    const pruned = selectedSubjectIds.filter((id) => allowed.has(id))
    if (pruned.length !== selectedSubjectIds.length) {
      setSelectedSubjectIds(pruned)
    }
  }, [selectedGradeId, selectedSubjectIds, subjectsToShow])

  const handleGradeSelect = (gradeId: string) => {
    setSelectedGradeId(gradeId)
    setSelectedSubjectIds([])
    setError(null)
  }

  const handleSubjectToggle = (subjectId: string, checked: boolean) => {
    setSelectedSubjectIds((prev) => {
      if (checked) {
        return Array.from(new Set([...prev, subjectId]))
      }
      return prev.filter((id) => id !== subjectId)
    })
    setError(null)
  }

  const handleSkip = () => {
    setError(null)
    onSkip()
  }

  const handleSave = async () => {
    if (!selectedGradeId) {
      setError("Vui lòng chọn khối/lớp bạn muốn dạy.")
      return
    }
    if (subjectsToShow.length > 0 && selectedSubjectIds.length === 0) {
      setError("Vui lòng chọn ít nhất một môn bạn muốn dạy.")
      return
    }
    setError(null)

    const payload: PreferencesPayload = {
      gradeIds: selectedGradeId ? [selectedGradeId] : [],
      subjectIds: selectedSubjectIds,
    }

    try {
      setIsSaving(true)
      if (accountId) {
        await preferenceService.updateTutorPreferences(accountId, payload)
      }
      onSave(payload)
    } catch (err: any) {
      const message = err?.response?.data?.message || err?.message || "Không thể lưu môn dạy mong muốn."
      setError(message)
    } finally {
      setIsSaving(false)
    }
  }

  if (!isOpen) {
    return null
  }

  return (
    <div className="fixed inset-0 z-[120000] flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={handleSkip} />
      <div className="relative z-10 w-full max-w-3xl rounded-3xl bg-white p-8 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h3 className="text-xl font-bold text-slate-900">Chia sẻ môn bạn muốn dạy</h3>
            <p className="text-sm text-slate-600">
              Chọn các môn bạn tự tin giảng dạy để Edufy gợi ý lớp phù hợp nhất với bạn.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSkip}
            className="text-sm text-slate-500 hover:text-slate-700"
          >
            Để sau
          </button>
        </div>

        <div className="mt-6 space-y-5">
          <div className="space-y-3">
            <p className="text-sm font-semibold text-slate-800">Khối/lớp bạn muốn dạy</p>
            <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
              {isLoadingGrades ? (
                <p className="text-sm text-slate-600">Đang tải danh sách khối lớp...</p>
              ) : isGradesError ? (
                <p className="text-sm text-red-600">Không thể tải khối lớp. Vui lòng thử lại.</p>
              ) : gradeOptions.length === 0 ? (
                <p className="text-sm text-slate-600">Chưa có danh sách khối/lớp.</p>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  {gradeOptions.map((grade) => (
                    <label
                      key={grade.id}
                      className={cn(
                        "flex items-center gap-3 rounded-xl border px-3 py-2 transition",
                        selectedGradeId === grade.id
                          ? "border-orange-400 bg-orange-50"
                          : "border-slate-200 bg-white hover:border-orange-200",
                      )}
                    >
                      <input
                        type="radio"
                        name="tutor-grade"
                        className="h-4 w-4 accent-orange-500"
                        checked={selectedGradeId === grade.id}
                        onChange={() => handleGradeSelect(grade.id)}
                      />
                      <span className="text-sm text-slate-800">{grade.name}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-sm font-semibold text-slate-800">Môn học bạn muốn dạy</p>
            <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
              {!selectedGradeId ? (
                <p className="text-sm text-slate-600">Hãy chọn khối/lớp để xem danh sách môn học tương ứng.</p>
              ) : isLoadingGradeDetail ? (
                <p className="text-sm text-slate-700">Đang tải môn học...</p>
              ) : isGradeDetailError ? (
                <p className="text-sm text-red-600">Không thể tải môn học, vui lòng thử lại.</p>
              ) : subjectsToShow.length === 0 ? (
                <p className="text-sm text-slate-600">Chưa có danh sách môn học khả dụng.</p>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  {subjectsToShow.map((subject) => {
                    const checked = selectedSubjectIds.includes(subject.id)
                    return (
                      <label
                        key={subject.id}
                        className={cn(
                          "flex items-center gap-3 rounded-xl border px-3 py-2 transition",
                          checked
                            ? "border-orange-400 bg-orange-50"
                            : "border-slate-200 bg-white hover:border-orange-200",
                        )}
                      >
                        <input
                          type="checkbox"
                          className="h-4 w-4 accent-orange-500"
                          checked={checked}
                          onChange={(event) => handleSubjectToggle(subject.id, event.target.checked)}
                        />
                        <div className="flex flex-col">
                          <span className="text-sm text-slate-800">{subject.name}</span>
                          {subject.title ? (
                            <span className="text-xs text-slate-500">{subject.title}</span>
                          ) : null}
                        </div>
                      </label>
                    )
                  })}
                </div>
              )}
            </div>
          </div>

          {error ? <p className="text-sm text-red-600">{error}</p> : null}

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={handleSkip}
              className="w-full border-slate-300 text-slate-700 hover:bg-slate-100 sm:w-auto"
              disabled={isSaving}
            >
              Để sau
            </Button>
            <Button
              type="button"
              onClick={handleSave}
              className="w-full bg-primary text-primary-foreground hover:bg-primary/90 sm:w-auto"
              disabled={isSaving}
            >
              {isSaving ? "Đang lưu..." : "Lưu môn dạy"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default TutorNeedsModal
