import { useState } from "react"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "sonner"
import { Eye, EyeOff, Loader2, Lock } from "lucide-react"

import { Button } from "@/src/component/ui/Button"
import { Input } from "@/src/component/ui/Input"
import { Label } from "@/src/component/ui/Label"
import authService from "@/src/service/auth"
import type { ChangePasswordPayload } from "@/src/type/auth"
import { cn } from "@/src/lib/utils"

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^\w\s]).{8,}$/

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Vui lòng nhập mật khẩu hiện tại"),
    newPassword: z
      .string()
      .regex(PASSWORD_REGEX, {
        message: "Mật khẩu phải có ít nhất 8 ký tự, bao gồm chữ hoa, chữ thường, số và ký tự đặc biệt",
      }),
    confirmPassword: z.string().min(1, "Vui lòng xác nhận mật khẩu mới"),
  })
  .superRefine((values, context) => {
    if (values.newPassword !== values.confirmPassword) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["confirmPassword"],
        message: "Mật khẩu mới và xác nhận không trùng khớp",
      })
    }
    if (values.newPassword === values.currentPassword) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["newPassword"],
        message: "Mật khẩu mới phải khác mật khẩu hiện tại",
      })
    }
  })

type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>

type ChangePasswordSectionProps = {
  role?: "student" | "tutor"
  className?: string
  title?: string
  description?: string
  badgeText?: string
  variant?: "card" | "inline"
}

const ChangePasswordSection = ({
  role = "student",
  className,
  title = "Đổi mật khẩu",
  description = "Duy trì mật khẩu mạnh để bảo vệ tài khoản Edufy.",
  badgeText = "Bảo mật",
  variant = "card",
}: ChangePasswordSectionProps) => {
  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
    mode: "onChange",
  })

  const handleResetForm = () => {
    reset({
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    })
    setShowCurrentPassword(false)
    setShowNewPassword(false)
    setShowConfirmPassword(false)
  }

  const onSubmit = async (values: ChangePasswordFormValues) => {
    const payload: ChangePasswordPayload = {
      oldPassword: values.currentPassword,
      newPassword: values.newPassword,
    }
    try {
      const message = await authService.changePassword(payload, role)
      handleResetForm()
      toast.success("Đổi mật khẩu thành công", {
        description: message || "Mật khẩu mới đã được cập nhật.",
      })
    } catch (error) {
      const description = error instanceof Error ? error.message : "Không thể đổi mật khẩu. Vui lòng thử lại."
      toast.error("Đổi mật khẩu thất bại", { description })
    }
  }

  const isChangingPassword = isSubmitting

  const containerClass = cn(
    variant === "inline"
      ? "rounded-[28px] border border-white/70 bg-white p-6 shadow-[0_26px_60px_-40px_rgba(15,23,42,0.12)]"
      : "relative overflow-hidden rounded-[28px] border border-slate-100 bg-white p-8 shadow-[0_40px_80px_-60px_rgba(15,23,42,0.45)]",
    className,
  )

  return (
    <section className={containerClass}>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.4em] text-primary">Bảo mật tài khoản</p>
          <h3 className="mt-2 text-2xl font-bold text-slate-900">{title}</h3>
          <p className="mt-1 text-sm text-slate-600">{description}</p>
        </div>
        <div className="rounded-2xl bg-primary/10 px-4 py-2 text-xs font-semibold text-primary">
          <Lock className="mr-2 inline h-4 w-4" />
          {badgeText}
        </div>
      </div>

      <form className="space-y-5" onSubmit={handleSubmit(onSubmit)}>
        <div className="space-y-2">
          <Label htmlFor="currentPassword">Mật khẩu hiện tại</Label>
          <div className="relative">
            <Input
              id="currentPassword"
              type={showCurrentPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Nhập mật khẩu đang dùng"
              className="pr-10"
              {...register("currentPassword")}
              aria-invalid={Boolean(errors.currentPassword)}
              disabled={isChangingPassword}
            />
            <button
              type="button"
              onClick={() => setShowCurrentPassword((prev) => !prev)}
              className="absolute inset-y-0 right-3 flex items-center text-muted-foreground transition hover:text-foreground"
              aria-label={showCurrentPassword ? "Ẩn mật khẩu hiện tại" : "Hiện mật khẩu hiện tại"}
            >
              {showCurrentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.currentPassword && <p className="text-sm text-destructive">{errors.currentPassword.message}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="newPassword">Mật khẩu mới</Label>
          <div className="relative">
            <Input
              id="newPassword"
              type={showNewPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Tạo mật khẩu mạnh"
              className="pr-10"
              {...register("newPassword")}
              aria-invalid={Boolean(errors.newPassword)}
              disabled={isChangingPassword}
            />
            <button
              type="button"
              onClick={() => setShowNewPassword((prev) => !prev)}
              className="absolute inset-y-0 right-3 flex items-center text-muted-foreground transition hover:text-foreground"
              aria-label={showNewPassword ? "Ẩn mật khẩu mới" : "Hiện mật khẩu mới"}
            >
              {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <p className="text-xs text-muted-foreground">
            Mật khẩu phải có tối thiểu 8 ký tự, bao gồm chữ hoa, chữ thường, số và ký tự đặc biệt.
          </p>
          {errors.newPassword && <p className="text-sm text-destructive">{errors.newPassword.message}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="confirmPassword">Xác nhận mật khẩu mới</Label>
          <div className="relative">
            <Input
              id="confirmPassword"
              type={showConfirmPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Nhập lại mật khẩu mới"
              className="pr-10"
              {...register("confirmPassword")}
              aria-invalid={Boolean(errors.confirmPassword)}
              disabled={isChangingPassword}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              className="absolute inset-y-0 right-3 flex items-center text-muted-foreground transition hover:text-foreground"
              aria-label={showConfirmPassword ? "Ẩn xác nhận mật khẩu" : "Hiện xác nhận mật khẩu"}
            >
              {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.confirmPassword && <p className="text-sm text-destructive">{errors.confirmPassword.message}</p>}
        </div>

        <div className="flex flex-wrap justify-end gap-3">
          <Button type="button" variant="outline" onClick={handleResetForm} disabled={!isDirty || isChangingPassword}>
            Làm mới
          </Button>
          <Button type="submit" disabled={!isDirty || isChangingPassword} className="gap-2 rounded-2xl px-6">
            {isChangingPassword ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
            <span>{isChangingPassword ? "Đang cập nhật..." : "Lưu mật khẩu mới"}</span>
          </Button>
        </div>
      </form>
    </section>
  )
}

export default ChangePasswordSection
