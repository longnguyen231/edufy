"use client"

import { useEffect, useState } from "react"
import { createPortal } from "react-dom"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { KeyRound, X } from "lucide-react"

import Button from "@/src/component/admin/ui/button/Button"
import type { AdminRealmUser } from "@/src/type/admin/user"
import { useResetAdminPassword } from "@/src/hook/admin/useAdminUsers"

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*(),.?":{}|<>]).+$/

const resetPasswordSchema = z.object({
  newPassword: z
    .string()
    .min(1, { message: "Mật khẩu không được để trống" })
    .min(8, { message: "Mật khẩu phải có độ dài từ 8 đến 64 ký tự" })
    .max(64, { message: "Mật khẩu phải có độ dài từ 8 đến 64 ký tự" })
    .regex(PASSWORD_REGEX, {
      message: "Mật khẩu phải có ít nhất 1 chữ thường, 1 chữ in hoa, 1 chữ số và 1 ký tự đặc biệt",
    }),
})

export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>

type ResetAdminPasswordDialogProps = {
  user: AdminRealmUser | null
  isOpen: boolean
  onClose: () => void
}

const ResetAdminPasswordDialog = ({ user, isOpen, onClose }: ResetAdminPasswordDialogProps) => {
  const [mounted, setMounted] = useState(false)
  const resetPasswordMutation = useResetAdminPassword()
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { newPassword: "" },
  })

  useEffect(() => {
    setMounted(true)
    return () => setMounted(false)
  }, [])

  useEffect(() => {
    if (isOpen) {
      reset({ newPassword: "" })
    }
  }, [isOpen, reset])

  if (!isOpen || !user || !mounted) {
    return null
  }

  const handleFormSubmit = handleSubmit(async (values) => {
    try {
      await resetPasswordMutation.mutateAsync({ id: user.id, newPassword: values.newPassword })
      reset({ newPassword: "" })
      onClose()
    } catch (error) {
      console.error("Không thể đặt lại mật khẩu", error)
    }
  })

  const isSubmitting = resetPasswordMutation.isPending

  return createPortal(
    <div className="fixed inset-0 z-[200000] flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={isSubmitting ? undefined : onClose} />
      <div className="relative z-10 w-full max-w-lg rounded-3xl border border-white/70 bg-white p-8 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          className="absolute right-4 top-4 rounded-full p-2 text-slate-500 hover:bg-slate-100 disabled:cursor-not-allowed"
        >
          <X className="h-5 w-5" />
        </button>

        <form onSubmit={handleFormSubmit} className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <KeyRound className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase text-primary">Bảo mật</p>
              <h2 className="text-2xl font-semibold text-slate-900">Đặt lại mật khẩu</h2>
            </div>
          </div>

          <div className="rounded-2xl bg-slate-50/80 px-4 py-3 text-sm text-slate-600">
            Đang đặt lại cho tài khoản <span className="font-semibold">{user.username ?? user.email ?? user.id}</span>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700" htmlFor="newPassword">
              Mật khẩu mới
            </label>
            <input
              id="newPassword"
              type="password"
              autoComplete="new-password"
              className={`h-12 w-full rounded-2xl border px-4 text-sm shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                errors.newPassword ? "border-red-500" : "border-slate-200"
              }`}
              placeholder="Nhập mật khẩu đáp ứng đủ yêu cầu"
              disabled={isSubmitting}
              {...register("newPassword")}
            />
            {errors.newPassword ? (
              <p className="text-sm text-red-500">{errors.newPassword.message}</p>
            ) : (
              <p className="text-sm text-slate-500">
                Mật khẩu phải dài 8-64 ký tự và có chữ thường, chữ in hoa, số và ký tự đặc biệt.
              </p>
            )}
          </div>

          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting} className="rounded-2xl px-6">
              Huỷ
            </Button>
            <Button
              type="submit"
              className="rounded-2xl bg-primary px-6 text-white hover:bg-primary/90"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Đang đặt lại..." : "Đặt lại"}
            </Button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  )
}

export default ResetAdminPasswordDialog
