"use client"
import React, { useCallback, useEffect, useState } from "react"
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "../ui/table";

import Badge from "../ui/badge/Badge";
import Button from "../ui/button/Button"
import Image from "next/image";

import { tutorApplicationApi } from "@/src/service/tutor-contact-signing/tutor-application"
import useConfirm from "@/src/hook/useConfirm"
import type { TutorApplicationListItem } from "@/src/type/tutor-appilcation"
import { toast } from "sonner";
import ViewApplicantModal from "../modal/ViewApplicantModal";

export default function BasicTableOne() {
  const [applications, setApplications] = useState<TutorApplicationListItem[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selectedApplicant, setSelectedApplicant] = useState<TutorApplicationListItem | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)

  const statusConfig = {
    PENDING: { color: "warning", label: "Chờ duyệt" },
    APPROVED: { color: "success", label: "Đã duyệt" },
    REJECTED: { color: "error", label: "Từ chối" },
  } as const

  const buttonColorConfig: Record<
    "APPROVED" | "PENDING" | "REJECTED",
    { view: string; approve: string; reject: string }
  > = {
    APPROVED: {
      view: "bg-green-500 hover:bg-green-600 text-white",
      approve: "bg-green-500 opacity-50 cursor-not-allowed",
      reject: "bg-gray-300 text-gray-600 cursor-not-allowed",
    },
    PENDING: {
      view: "bg-yellow-500 hover:bg-yellow-600 text-white",
      approve: "bg-green-500 hover:bg-green-600 text-white",
      reject: "bg-red-500 hover:bg-red-600 text-white",
    },
    REJECTED: {
      view: "bg-red-500 hover:bg-red-600 text-white",
      approve: "bg-gray-300 text-gray-600 cursor-not-allowed",
      reject: "bg-red-500 opacity-50 cursor-not-allowed",
    },
  }

  const confirm = useConfirm()

  const fetchData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await tutorApplicationApi.getAllApplications()
      console.log("[Tutor Applications Response]", data)
      setApplications(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error("[Tutor Applications Error]", err)
      setError("Không thể tải danh sách hồ sơ.")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let mounted = true

    const init = async () => {
      if (mounted) await fetchData()
    }

    init()

    return () => {
      mounted = false
    }
  }, [fetchData])

  const handleApprove = async (id: string) => {
    toast.promise(
      tutorApplicationApi.approveApplication(id).then(() => fetchData()),
      {
        loading: "Đang duyệt hồ sơ...",
        success: "Duyệt hồ sơ thành công",
        error: "Lỗi khi duyệt hồ sơ",
      }
    )
  }

  const handleReject = async (id: string) => {
    const { confirmed, reason } = await confirm({
      type: "warning",
      title: "Từ chối hồ sơ",
      message: "Nhập lý do từ chối để tiếp tục.",
      confirmText: "Từ chối",
      cancelText: "Hủy",
      requireReason: true,
      reasonLabel: "Lý do từ chối",
      reasonPlaceholder: "Nhập lý do từ chối",
    })
    const trimmedReason = reason?.trim()
    if (!confirmed || !trimmedReason) {
      toast.warning("Vui lòng nhập lý do từ chối")
      return
    }

    toast.promise(
      tutorApplicationApi.rejectApplication(id, trimmedReason).then(() => fetchData()),
      {
        loading: "Đang từ chối hồ sơ...",
        success: "Từ chối hồ sơ thành công",
        error: "Lỗi khi từ chối hồ sơ",
      }
    )
  }

  const handleView = (app: TutorApplicationListItem) => {
    setSelectedApplicant(app)
    setIsModalOpen(true)
  }

  return (
    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-white/[0.05] dark:bg-white/[0.03]">
      <div className="max-w-full overflow-x-auto">
        <div className="min-w-[1102px]">
          <Table>
            {/* Table Header */}
            <TableHeader className="border-b border-gray-100 dark:border-white/[0.05]">
              <TableRow>
                <TableCell
                  isHeader
                  className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
                >
                  Họ tên
                </TableCell>
                <TableCell
                  isHeader
                  className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
                >
                  Email
                </TableCell>
                <TableCell
                  isHeader
                  className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
                >
                  Số điện thoại
                </TableCell>
                <TableCell
                  isHeader
                  className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
                >
                  Trạng thái
                </TableCell>
                <TableCell
                  isHeader
                  className="px-5 py-3 font-medium text-gray-500 text-start text-theme-xs dark:text-gray-400"
                >
                  Ngày nộp
                </TableCell>
                <TableCell isHeader className="px-5 py-3 font-medium text-gray-500 text-theme-xs">
                  Hành động
                </TableCell>
              </TableRow>
            </TableHeader>

            {/* Table Body */}
            <TableBody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
              {loading ? (
                <TableRow>
                  <td colSpan={5} className="text-center py-4 text-gray-500">
                    Đang tải dữ liệu...
                  </td>
                </TableRow>
              ) : error ? (
                <TableRow>
                  <td colSpan={5} className="text-center py-4 text-gray-500">
                    {error}
                  </td>
                </TableRow>
              ) : applications.length === 0 ? (
                <TableRow>
                  <td colSpan={5} className="text-center py-4 text-gray-500">
                    Không có hồ sơ nào
                  </td>
                </TableRow>
              ) : (
                applications.map((app) => (
                  <TableRow key={app.id}>
                    <TableCell className="px-5 py-4 sm:px-6 text-start">
                      <div>
                        <span className="block font-medium text-gray-800 text-theme-sm dark:text-white/90">
                          {app.lastName} {app.firstName}
                        </span>
                        <span className="block text-gray-500 text-theme-xs dark:text-gray-400">
                          {app.address}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">
                      {app.email}
                    </TableCell>
                    <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">
                      {app.phone}
                    </TableCell>
                    <TableCell className="px-4 py-3 text-gray-500 text-start text-theme-sm dark:text-gray-400">
                      <Badge
                        size="sm"
                        color={statusConfig[app.status]?.color ?? "secondary"}
                      >
                        {statusConfig[app.status]?.label ?? app.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="px-4 py-3 text-gray-500 text-theme-sm dark:text-gray-400">
                      {new Date(app.submittedAt).toLocaleDateString("vi-VN")}
                    </TableCell>
                    <TableCell className="px-4 py-3 text-gray-500 text-theme-sm dark:text-gray-400">
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          className={buttonColorConfig[app.status].view}
                          onClick={() => handleView(app)}
                        >
                          Xem
                        </Button>

                        <Button
                          size="sm"
                          className={buttonColorConfig[app.status].approve}
                          onClick={() => handleApprove(app.id)}
                          disabled={app.status !== "PENDING"}
                        >
                          Duyệt
                        </Button>

                        <Button
                          size="sm"
                          className={buttonColorConfig[app.status].reject}
                          onClick={() => handleReject(app.id)}
                          disabled={app.status !== "PENDING"}
                        >
                          Từ chối
                        </Button>
                        <ViewApplicantModal
                          isOpen={isModalOpen}
                          onClose={() => setIsModalOpen(false)}
                          applicant={selectedApplicant}
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  )
}
