"use client"

import { useEffect, useState } from "react"
import { Modal } from "@/src/component/admin/ui/modal"
import Button from "@/src/component/admin/ui/button/Button"
import type { AdminAccount, AdminAccountPayload } from "@/src/type/admin/account"

type Mode = "create" | "edit"

const ROLES: Array<{ value: string; label: string }> = [
  { value: "SUPER_ADMIN", label: "Super Admin" },
  { value: "CONTENT", label: "Nội dung" },
  { value: "FINANCE", label: "Tài chính" },
  { value: "SUPPORT", label: "Hỗ trợ" },
]

interface AdminAccountFormProps {
  mode: Mode
  isOpen: boolean
  onClose: () => void
  initial?: AdminAccount | null
  onSubmit: (payload: AdminAccountPayload) => Promise<void>
}

export default function AdminAccountForm({ mode, isOpen, onClose, initial, onSubmit }: AdminAccountFormProps) {
  const [form, setForm] = useState<AdminAccountPayload>({
    email: "",
    firstName: "",
    lastName: "",
    password: "",
    role: "",
    sendVerifyEmail: true,
  })
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (!isOpen) return
    if (mode === "edit" && initial) {
      setForm({
        email: initial.email ?? "",
        firstName: initial.firstName ?? "",
        lastName: initial.lastName ?? "",
        password: "",
        role: Array.isArray(initial.roles) && initial.roles.length > 0 ? initial.roles[0] : "",
        sendVerifyEmail: false,
      })
    } else {
      setForm({
        email: "",
        firstName: "",
        lastName: "",
        password: "",
        role: "",
        sendVerifyEmail: true,
      })
    }
  }, [initial, isOpen, mode])

  const handleChange = (key: keyof AdminAccountPayload, value: string | boolean) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setIsSubmitting(true)
    try {
      await onSubmit(form)
      onClose()
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!isOpen) return null

  return (
    <Modal isOpen={isOpen} onClose={onClose} className="mx-auto w-full max-w-2xl rounded-3xl bg-white shadow-2xl">
      <form onSubmit={handleSubmit} className="space-y-5 p-6">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">{mode === "edit" ? "Chỉnh sửa tài khoản" : "Tạo tài khoản admin"}</h3>
          <p className="text-sm text-slate-500">Quản lý tài khoản nội bộ, phân quyền và kích hoạt email.</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <label className="space-y-1 text-sm text-slate-700">
            <span className="font-medium">Họ</span>
            <input
              value={form.lastName ?? ""}
              onChange={(e) => handleChange("lastName", e.target.value)}
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </label>
          <label className="space-y-1 text-sm text-slate-700">
            <span className="font-medium">Tên</span>
            <input
              value={form.firstName ?? ""}
              onChange={(e) => handleChange("firstName", e.target.value)}
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </label>
          <label className="md:col-span-2 space-y-1 text-sm text-slate-700">
            <span className="font-medium">Email *</span>
            <input
              required
              type="email"
              value={form.email}
              onChange={(e) => handleChange("email", e.target.value)}
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              placeholder="admin@example.com"
            />
          </label>
          {mode === "create" && (
            <label className="md:col-span-2 space-y-1 text-sm text-slate-700">
              <span className="font-medium">Mật khẩu *</span>
              <input
                required
                type="password"
                value={form.password ?? ""}
                onChange={(e) => handleChange("password", e.target.value)}
                className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                placeholder="••••••••"
              />
            </label>
          )}
          <label className="space-y-1 text-sm text-slate-700">
            <span className="font-medium">Vai trò</span>
            <select
              value={form.role ?? ""}
              onChange={(e) => handleChange("role", e.target.value)}
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="">Chọn vai trò</option>
              {ROLES.map((role) => (
                <option key={role.value} value={role.value}>
                  {role.label}
                </option>
              ))}
            </select>
          </label>
          {mode === "create" && (
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={form.sendVerifyEmail ?? false}
                onChange={(e) => handleChange("sendVerifyEmail", e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary"
              />
              Gửi email xác minh
            </label>
          )}
        </div>

        <div className="flex items-center justify-end gap-3">
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Hủy
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Đang lưu..." : mode === "edit" ? "Lưu thay đổi" : "Tạo mới"}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
