"use client"

import { useEffect, useMemo, useState } from "react"
import { Loader2, Plus, RefreshCcw, Search, Trash2, Pencil, Eye } from "lucide-react"
import { toast } from "sonner"
import { useRouter } from "next/navigation"

import ComponentCard from "@/src/component/admin/common/ComponentCard"
import PickerDropdown, { type PickerOption } from "@/src/component/admin/common/PickerDropdown"
import Button from "@/src/component/admin/ui/button/Button"
import { Modal } from "@/src/component/admin/ui/modal"
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/src/component/admin/ui/table"
import Pagination from "@/src/component/admin/tables/Pagination"
import { useAdminGrades, useCreateGrade, useDeleteGrade, useUpdateGrade } from "@/src/hook/admin/useGrades"
import { useAdminSubjects } from "@/src/hook/admin/useSubjectsAdmin"
import useConfirm from "@/src/hook/useConfirm"
import type { AdminGrade, AdminGradePayload, AdminGradeSearchParams } from "@/src/type/admin/grade"
import useDebounce from "@/src/hook/useDebounce"
import RecycleBinConfirm from "@/src/component/admin/recycle-bin/RecycleBinConfirm"

const sortOptions = [
  { label: "Mới nhất", value: "createdDate,desc" },
  { label: "Cũ nhất", value: "createdDate,asc" },
  { label: "Tên A-Z", value: "name,asc" },
  { label: "Tên Z-A", value: "name,desc" },
  { label: "Lớp bé → lớn", value: "grade-asc" },
  { label: "Lớp lớn → bé", value: "grade-desc" },
]

const GradeFormModal = ({
  mode,
  isOpen,
  onClose,
  initial,
  onSubmit,
}: {
  mode: "create" | "edit"
  isOpen: boolean
  onClose: () => void
  initial?: AdminGrade | null
  onSubmit: (payload: AdminGradePayload) => Promise<void>
}) => {
  const [name, setName] = useState(initial?.name ?? "")
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    setName(initial?.name ?? "")
  }, [initial])

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setIsSubmitting(true)
    try {
      await onSubmit({ name: name.trim() })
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
      className="mx-auto w-full max-w-md rounded-3xl bg-white shadow-2xl"
      overlayClassName="fixed inset-0 h-full w-full bg-slate-900/30 backdrop-blur-sm"
    >
      <form onSubmit={handleSubmit} className="space-y-4 p-6">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">{mode === "edit" ? "Chỉnh sửa khối lớp" : "Tạo khối lớp"}</h3>
          <p className="text-sm text-slate-500">Nhập tên khối lớp (ví dụ: Khối 6, Khối 12...).</p>
        </div>
        <div className="space-y-1">
          <label className="text-sm font-medium text-slate-700">Tên khối *</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm text-slate-800 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            placeholder="VD: Khối 10"
          />
        </div>
        <div className="flex items-center justify-end gap-3">
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Hủy
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Đang lưu..." : mode === "edit" ? "Lưu" : "Tạo mới"}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

const GradeTable = () => {
  const [keyword, setKeyword] = useState("")
  const [sort, setSort] = useState(sortOptions[0].value)
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(10)
  const [modalMode, setModalMode] = useState<"create" | "edit">("create")
  const [selectedGrade, setSelectedGrade] = useState<AdminGrade | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [detailGrade, setDetailGrade] = useState<AdminGrade | null>(null)
  const [isDetailOpen, setIsDetailOpen] = useState(false)
  const [deletePermanently, setDeletePermanently] = useState(false)

  const debouncedKeyword = useDebounce(keyword, 300)

  const apiSort = sort.startsWith("grade-") ? undefined : sort

  const params: AdminGradeSearchParams = useMemo(
    () => ({
      keyword: debouncedKeyword || undefined,
      sort: apiSort,
      page,
      size,
    }),
    [apiSort, debouncedKeyword, page, size],
  )

  const { data, isLoading, isFetching, isError, error, refetch } = useAdminGrades(params)
  const createGrade = useCreateGrade()
  const updateGrade = useUpdateGrade()
  const deleteGrade = useDeleteGrade()
  const confirm = useConfirm()
  const router = useRouter()
  const grades = data?.content ?? []
  const totalPages = Math.max(1, data?.totalPages ?? 1)
  const sortDropdownOptions: PickerOption[] = useMemo(
    () => sortOptions.map((option) => ({ value: option.value, label: option.label })),
    [],
  )

  const openCreate = () => {
    setModalMode("create")
    setSelectedGrade(null)
    setIsModalOpen(true)
  }

  const openEdit = (grade: AdminGrade) => {
    setModalMode("edit")
    setSelectedGrade(grade)
    setIsModalOpen(true)
  }

  const handleSubmit = async (payload: AdminGradePayload) => {
    const normalizedName = payload.name.trim().toLowerCase()
    const isDuplicate = grades.some(
      (grade) => grade.name.trim().toLowerCase() === normalizedName && (!selectedGrade || grade.id !== selectedGrade.id),
    )
    if (isDuplicate) {
      toast.error("Khối lớp đã tồn tại")
      return
    }
    if (modalMode === "edit" && selectedGrade) {
      await updateGrade.mutateAsync({ id: selectedGrade.id, payload })
    } else {
      await createGrade.mutateAsync(payload)
    }
  }

  const handleDelete = async (id: string) => {
    setDeletePermanently(false)
    const { confirmed, reason } = await confirm({
      type: "delete",
      title: "Đưa vào Recycle Bin",
      message: (
        <RecycleBinConfirm
          entityLabel="Bản ghi"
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
    await deleteGrade.mutateAsync({
      id,
      payload: { reason: reason || undefined, module: "admin/grades", force: deletePermanently },
    })
    toast.success(deletePermanently ? "Đã xoá vĩnh viễn" : "Đã đưa vào Recycle Bin", {
      action: deletePermanently
        ? undefined
        : {
            label: "Mở Recycle Bin",
            onClick: () => router.push("/admin/recycle-bin?entityType=GRADE"),
          },
    })
    setDeletePermanently(false)
  }

  const handleRefresh = async () => {
    setKeyword("")
    setSort(sortOptions[0].value)
    setPage(0)
    setSize(10)
    await refetch()
  }

  const detailSubjects = useAdminSubjects(
    detailGrade
      ? {
          gradeId: detailGrade.id,
          page: 0,
          size: 100,
          sort: "name,asc",
        }
      : { page: 0, size: 0 },
  )

  const gradeNumber = (name: string) => {
    const match = name.match(/(\d+)/)
    return match ? parseInt(match[1], 10) : Number.NaN
  }

  const sortedGrades = useMemo(() => {
    if (!grades) return []
    if (sort === "grade-asc" || sort === "grade-desc") {
      const sorted = [...grades].sort((a, b) => {
        const aNum = gradeNumber(a.name)
        const bNum = gradeNumber(b.name)
        if (Number.isNaN(aNum) && Number.isNaN(bNum)) return a.name.localeCompare(b.name)
        if (Number.isNaN(aNum)) return 1
        if (Number.isNaN(bNum)) return -1
        return sort === "grade-asc" ? aNum - bNum : bNum - aNum
      })
      return sorted
    }
    return grades
  }, [grades, sort])

  return (
    <ComponentCard title="Quản lý khối lớp" desc="Theo dõi và cấu hình các khối lớp phục vụ phân môn.">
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
              placeholder="Tìm khối lớp"
            />
          </div>
          <div className="w-full max-w-xs">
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
            Thêm khối lớp
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <Table className="min-w-[800px] divide-y divide-slate-100">
          <TableHeader className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <TableRow>
              <TableCell isHeader className="px-4 py-3 text-left">Tên khối</TableCell>
              <TableCell isHeader className="px-4 py-3 text-left">Môn học</TableCell>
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
                    Đang tải khối lớp...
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
            ) : sortedGrades.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="px-6 py-10 text-center text-slate-500">
                  Chưa có khối lớp nào.
                </TableCell>
              </TableRow>
            ) : (
              sortedGrades.map((grade) => (
                <TableRow key={grade.id} className="border-b border-slate-50 last:border-0">
                  <TableCell className="px-4 py-3 text-sm font-semibold text-slate-900">{grade.name}</TableCell>
                  <TableCell className="px-4 py-3 text-sm text-slate-700">{grade.subjectCount ?? 0}</TableCell>
                  <TableCell className="px-4 py-3 text-sm text-slate-700">{grade.tutorCount ?? 0}</TableCell>
                  <TableCell className="px-4 py-3 text-sm text-slate-700">{grade.sessionCount ?? 0}</TableCell>
                  <TableCell className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button size="sm" variant="outline" startIcon={<Eye className="h-4 w-4" />} onClick={() => {
                        setDetailGrade(grade)
                        setIsDetailOpen(true)
                      }}>
                        Chi tiết
                      </Button>
                      <Button size="sm" variant="outline" startIcon={<Pencil className="h-4 w-4" />} onClick={() => openEdit(grade)}>
                        Sửa
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-red-600"
                        startIcon={<Trash2 className="h-4 w-4" />}
                        onClick={() => handleDelete(grade.id)}
                        disabled={deleteGrade.isPending}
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

      <GradeFormModal
        mode={modalMode}
        isOpen={isModalOpen}
        onClose={() => {
          setModalMode("create")
          setSelectedGrade(null)
          setIsModalOpen(false)
        }}
        initial={modalMode === "edit" ? selectedGrade : null}
        onSubmit={handleSubmit}
      />

      <Modal
        isOpen={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        className="mx-auto w-full max-w-3xl rounded-3xl bg-white shadow-2xl"
        overlayClassName="fixed inset-0 h-full w-full bg-slate-900/30 backdrop-blur-sm"
      >
        <div className="space-y-4 p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">Chi tiết khối lớp</h3>
              <p className="text-sm text-slate-500">Các môn đang thuộc khối {detailGrade?.name ?? ""}</p>
            </div>
          </div>
          {detailSubjects.isLoading ? (
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
              Đang tải môn học...
            </div>
          ) : detailSubjects.isError ? (
            <div className="space-y-2 text-sm text-red-600">
              <p>Không thể tải danh sách môn học.</p>
              <Button variant="outline" onClick={() => detailSubjects.refetch()}>
                Thử lại
              </Button>
            </div>
          ) : (
            <div className="max-h-[420px] overflow-y-auto rounded-2xl border border-slate-100">
              <Table className="min-w-full divide-y divide-slate-100">
                <TableHeader className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <TableRow>
                    <TableCell isHeader className="px-4 py-3 text-left">Môn học</TableCell>
                    <TableCell isHeader className="px-4 py-3 text-left">Gia sư</TableCell>
                    <TableCell isHeader className="px-4 py-3 text-left">Buổi học</TableCell>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(detailSubjects.data?.content ?? []).length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={3} className="px-6 py-8 text-center text-slate-500">
                        Chưa có môn học trong khối này.
                      </TableCell>
                    </TableRow>
                  ) : (
                    (detailSubjects.data?.content ?? []).map((subject) => (
                      <TableRow key={subject.id} className="border-b border-slate-50 last:border-0">
                        <TableCell className="px-4 py-3 text-sm font-semibold text-slate-900">
                          <p>{subject.name}</p>
                          {subject.title && <p className="text-xs text-slate-500">{subject.title}</p>}
                        </TableCell>
                        <TableCell className="px-4 py-3 text-sm text-slate-700">{subject.tutorCount ?? 0}</TableCell>
                        <TableCell className="px-4 py-3 text-sm text-slate-700">{subject.sessionCount ?? 0}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </Modal>
    </ComponentCard>
  )
}

export default GradeTable
