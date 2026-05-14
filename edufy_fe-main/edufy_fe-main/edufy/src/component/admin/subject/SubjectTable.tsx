"use client"

import { useEffect, useMemo, useState } from "react"
import { Loader2, Plus, RefreshCcw, Search, Trash2, Pencil } from "lucide-react"
import { toast } from "sonner"
import { useRouter } from "next/navigation"

import ComponentCard from "@/src/component/admin/common/ComponentCard"
import PickerDropdown, { type PickerOption } from "@/src/component/admin/common/PickerDropdown"
import Button from "@/src/component/admin/ui/button/Button"
import { Modal } from "@/src/component/admin/ui/modal"
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/src/component/admin/ui/table"
import Pagination from "@/src/component/admin/tables/Pagination"
import { useAdminSubjects, useCreateSubject, useDeleteSubject, useUpdateSubject } from "@/src/hook/admin/useSubjectsAdmin"
import { useAdminGrades } from "@/src/hook/admin/useGrades"
import useConfirm from "@/src/hook/useConfirm"
import type { AdminSubject, AdminSubjectPayload, AdminSubjectSearchParams } from "@/src/type/admin/subject-admin"
import useDebounce from "@/src/hook/useDebounce"
import RecycleBinConfirm from "@/src/component/admin/recycle-bin/RecycleBinConfirm"

const NAME_MAX_LENGTH = 50
const sortOptions = [
  { label: "Mới nhất", value: "createdDate,desc" },
  { label: "Cũ nhất", value: "createdDate,asc" },
  { label: "Tên A-Z", value: "name,asc" },
  { label: "Tên Z-A", value: "name,desc" },
]

const SubjectFormModal = ({
  mode,
  isOpen,
  onClose,
  initial,
  grades,
  onSubmit,
}: {
  mode: "create" | "edit"
  isOpen: boolean
  onClose: () => void
  initial?: AdminSubject | null
  grades: { id: string; name: string }[]
  onSubmit: (payload: AdminSubjectPayload) => Promise<void>
}) => {
  const [name, setName] = useState(initial?.name ?? "")
  const [title, setTitle] = useState(initial?.title ?? "")
  const [gradeId, setGradeId] = useState(initial?.gradeId ?? "")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const trimmedName = name.trim()
  const nameLength = trimmedName.length
  const isNameTooLong = nameLength > NAME_MAX_LENGTH

  useEffect(() => {
    setName(initial?.name ?? "")
    setTitle(initial?.title ?? "")
    setGradeId(initial?.gradeId ?? "")
  }, [initial])

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!trimmedName) {
      toast.error("Tên môn không được để trống")
      return
    }
    if (isNameTooLong) {
      toast.error(`Tên môn tối đa ${NAME_MAX_LENGTH} ký tự`)
      return
    }
    setIsSubmitting(true)
    try {
      await onSubmit({
        name: trimmedName,
        title: title.trim() || undefined,
        gradeId: gradeId || undefined,
      })
      onClose()
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!isOpen) return null

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      className="mx-auto w-full max-w-lg rounded-3xl bg-white shadow-2xl"
      overlayClassName="fixed inset-0 h-full w-full bg-slate-900/30 backdrop-blur-sm"
    >
      <form onSubmit={handleSubmit} className="space-y-4 p-6">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">{mode === "edit" ? "Chỉnh sửa môn học" : "Tạo môn học"}</h3>
          <p className="text-sm text-slate-500">Nhập thông tin môn học và gán khối phù hợp.</p>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <label className="space-y-1 text-sm text-slate-700">
            <span className="font-medium">Tên môn *</span>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={NAME_MAX_LENGTH}
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-800 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              placeholder="VD: Toán"
            />
            <div className="flex items-center justify-between text-xs">
              <span className={isNameTooLong ? "text-red-600" : "text-slate-500"}>
                {isNameTooLong ? `Tên môn vượt quá ${NAME_MAX_LENGTH} ký tự` : `Tối đa ${NAME_MAX_LENGTH} ký tự`}
              </span>
              <span className={isNameTooLong ? "text-red-600" : "text-slate-400"}>
                {nameLength}/{NAME_MAX_LENGTH}
              </span>
            </div>
          </label>
          <label className="space-y-1 text-sm text-slate-700">
            <span className="font-medium">Tên hiển thị</span>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-800 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              placeholder="VD: Toán học nâng cao"
            />
          </label>
        </div>
        <label className="space-y-1 text-sm text-slate-700">
          <span className="font-medium">Thuộc khối</span>
          <select
            value={gradeId}
            onChange={(e) => setGradeId(e.target.value)}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-800 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          >
            <option value="">Chọn khối (tùy chọn)</option>
            {grades.map((grade) => (
              <option key={grade.id} value={grade.id}>
                {grade.name}
              </option>
            ))}
          </select>
        </label>
        <div className="flex items-center justify-end gap-3">
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Hủy
          </Button>
          <Button type="submit" disabled={isSubmitting || isNameTooLong}>
            {isSubmitting ? "Đang lưu..." : mode === "edit" ? "Lưu" : "Tạo mới"}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

const SubjectTable = () => {
  const [keyword, setKeyword] = useState("")
  const [sort, setSort] = useState(sortOptions[0].value)
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(10)
  const [gradeId, setGradeId] = useState("")
  const [modalMode, setModalMode] = useState<"create" | "edit">("create")
  const [selectedSubject, setSelectedSubject] = useState<AdminSubject | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)

  const debouncedKeyword = useDebounce(keyword, 300)

  const params: AdminSubjectSearchParams = useMemo(
    () => ({
      keyword: debouncedKeyword || undefined,
      gradeId: gradeId || undefined,
      sort,
      page,
      size,
    }),
    [debouncedKeyword, gradeId, page, size, sort],
  )

  const { data, isLoading, isFetching, isError, error, refetch } = useAdminSubjects(params)
  const { data: gradeOptions } = useAdminGrades({ page: 0, size: 100, sort: "name,asc" })
  const createSubject = useCreateSubject()
  const updateSubject = useUpdateSubject()
  const deleteSubject = useDeleteSubject()
  const confirm = useConfirm()
  const router = useRouter()
  const [deletePermanently, setDeletePermanently] = useState(false)

  const subjects = data?.content ?? []
  const totalPages = Math.max(1, data?.totalPages ?? 1)
  const grades = gradeOptions?.content ?? []
  const gradeDropdownOptions: PickerOption[] = useMemo(
    () => grades.map((grade) => ({ value: grade.id, label: grade.name })),
    [grades],
  )
  const sortDropdownOptions: PickerOption[] = useMemo(
    () => sortOptions.map((option) => ({ value: option.value, label: option.label })),
    [],
  )
  const gradeNameMap = useMemo(() => {
    const map: Record<string, string> = {}
    grades.forEach((grade) => {
      map[grade.id] = grade.name
    })
    return map
  }, [grades])

  const openCreate = () => {
    setModalMode("create")
    setSelectedSubject(null)
    setIsModalOpen(true)
  }

  const openEdit = (subject: AdminSubject) => {
    setModalMode("edit")
    setSelectedSubject(subject)
    setIsModalOpen(true)
  }

  const handleSubmit = async (payload: AdminSubjectPayload) => {
    const normalizedName = payload.name.trim().toLowerCase()
    const normalizedGradeId = payload.gradeId?.trim() || ""
    const isDuplicate = subjects.some(
      (subject) =>
        subject.name.trim().toLowerCase() === normalizedName &&
        (subject.gradeId?.trim() || "") === normalizedGradeId &&
        (!selectedSubject || subject.id !== selectedSubject.id),
    )
    if (isDuplicate) {
      toast.error("Môn học đã tồn tại trong khối này")
      return
    }
    if (modalMode === "edit" && selectedSubject) {
      await updateSubject.mutateAsync({ id: selectedSubject.id, payload })
    } else {
      await createSubject.mutateAsync(payload)
    }
  }

  const handleDelete = async (id: string) => {
    setDeletePermanently(false)
    const { confirmed, reason } = await confirm({
      type: "delete",
      title: "Đưa vào Recycle Bin",
      message: (
        <RecycleBinConfirm
          entityLabel="Môn học"
          deletePermanently={deletePermanently}
          onDeletePermanentlyChange={setDeletePermanently}
        />
      ),
      confirmText: "Xác nhận",
      cancelText: "Hủy",
      requireReason: true,
      reasonLabel: "Lý do xoá",
      reasonPlaceholder: "Nhập lý do để tiếp tục",
    })
    if (!confirmed) return
    await deleteSubject.mutateAsync({
      id,
      payload: { reason: reason || undefined, module: "admin/subjects", force: deletePermanently },
    })
    toast.success(deletePermanently ? "Đã xoá vĩnh viễn" : "Đã đưa vào Recycle Bin", {
      action: deletePermanently
        ? undefined
        : { label: "Mở Recycle Bin", onClick: () => router.push("/admin/recycle-bin?entityType=SUBJECT") },
    })
    setDeletePermanently(false)
  }

  const handleRefresh = async () => {
    setKeyword("")
    setGradeId("")
    setSort(sortOptions[0].value)
    setPage(0)
    setSize(10)
    await refetch()
  }

  return (
    <ComponentCard title="Quản lý môn học" desc="Tìm kiếm, thêm mới và chỉnh sửa môn học theo khối.">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative h-11 w-full max-w-xs">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={keyword}
              onChange={(event) => {
                setKeyword(event.target.value)
                setPage(0)
              }}
              className="h-11 w-full rounded-lg border border-gray-200 px-4 pl-9 text-sm text-slate-700 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              placeholder="Tìm môn học"
            />
          </div>
          <div className="grid w-full gap-3 sm:grid-cols-2 md:grid-cols-3">
            <PickerDropdown
              label="Khối"
              options={gradeDropdownOptions}
              value={gradeId}
              onChange={(next) => {
                if (typeof next === "string") {
                  setGradeId(next)
                  setPage(0)
                }
              }}
              placeholder="Tất cả khối"
            />
            <PickerDropdown
              label="Sắp xếp"
              options={sortDropdownOptions}
              value={sort}
              onChange={(next) => {
                if (typeof next === "string") {
                  setSort(next)
                  setPage(0)
                }
              }}
              searchable={false}
            />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={handleRefresh}
            startIcon={<RefreshCcw className={isFetching ? "h-4 w-4 animate-spin" : "h-4 w-4"} />}
            disabled={isFetching}
          >
            Làm mới
          </Button>
          <Button onClick={openCreate} startIcon={<Plus className="h-4 w-4" />}>
            Thêm môn học
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <Table className="min-w-[900px] divide-y divide-slate-100">
          <TableHeader className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <TableRow>
              <TableCell isHeader className="px-4 py-3 text-left">Môn học</TableCell>
              <TableCell isHeader className="px-4 py-3 text-left">Thuộc khối</TableCell>
              <TableCell isHeader className="px-4 py-3 text-left">Gia sư</TableCell>
              <TableCell isHeader className="px-4 py-3 text-left">Buổi học</TableCell>
              <TableCell isHeader className="px-4 py-3 text-right">Thao tác</TableCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={5} className="px-6 py-10 text-center text-slate-600">
                  <div className="flex items-center justify-center gap-3">
                    <Loader2 className="h-5 w-5 animate-spin text-primary" />
                    Đang tải môn học...
                  </div>
                </TableCell>
              </TableRow>
            ) : isError ? (
              <TableRow>
                <TableCell colSpan={5} className="px-6 py-10 text-center text-red-600">
                  <div className="space-y-3">
                    <p>{error instanceof Error ? error.message : "Không thể tải dữ liệu."}</p>
                    <Button onClick={() => refetch()} className="rounded-2xl bg-primary text-white hover:bg-primary/90">
                      Thử lại
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ) : subjects.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="px-6 py-10 text-center text-slate-500">
                  Chưa có môn học nào.
                </TableCell>
              </TableRow>
            ) : (
              subjects.map((subject) => (
                <TableRow key={subject.id} className="border-b border-slate-50 last:border-0">
                  <TableCell className="px-4 py-3 text-sm font-semibold text-slate-900">
                    <p>{subject.name}</p>
                    {subject.title && <p className="text-xs text-slate-500">{subject.title}</p>}
                  </TableCell>
                  <TableCell className="px-4 py-3 text-sm text-slate-700">
                    {subject.gradeId ? gradeNameMap[subject.gradeId] ?? subject.gradeId : "—"}
                  </TableCell>
                  <TableCell className="px-4 py-3 text-sm text-slate-700">{subject.tutorCount ?? 0}</TableCell>
                  <TableCell className="px-4 py-3 text-sm text-slate-700">{subject.sessionCount ?? 0}</TableCell>
                  <TableCell className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button size="sm" variant="outline" startIcon={<Pencil className="h-4 w-4" />} onClick={() => openEdit(subject)}>
                        Sửa
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-red-600"
                        startIcon={<Trash2 className="h-4 w-4" />}
                        onClick={() => handleDelete(subject.id)}
                        disabled={deleteSubject.isPending}
                      >
                        Xóa
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-col items-center justify-between gap-3 pt-4 md:flex-row">
        <div className="flex items-center gap-2 text-sm text-slate-600">
          <span>Kích thước trang:</span>
          <div className="w-40">
            <PickerDropdown
              label="Số dòng"
              options={[10, 20, 50].map((option) => ({ value: String(option), label: `${option}/trang` }))}
              value={String(size)}
              onChange={(next) => {
                if (typeof next === "string") {
                  setSize(Number(next))
                  setPage(0)
                }
              }}
              searchable={false}
            />
          </div>
        </div>
        <Pagination currentPage={page + 1} totalPages={totalPages} onPageChange={(p) => setPage(Math.max(0, p - 1))} />
      </div>

      <SubjectFormModal
        mode={modalMode}
        isOpen={isModalOpen}
        onClose={() => {
          setModalMode("create")
          setSelectedSubject(null)
          setIsModalOpen(false)
        }}
        initial={modalMode === "edit" ? selectedSubject : null}
        grades={grades}
        onSubmit={handleSubmit}
      />
    </ComponentCard>
  )
}

export default SubjectTable
