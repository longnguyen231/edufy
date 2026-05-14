"use client"

import { type ComponentType, type ReactNode } from "react"
import { AlertTriangle, Edit3, Save, Trash2, Wrench } from "lucide-react"

import { Modal } from "@/src/component/admin/ui/modal"
import { Button } from "@/src/component/ui/Button"
import { Textarea } from "@/src/component/ui/Textarea"

export type ConfirmIntent = "delete" | "update" | "save" | "edit" | "warning" | "info"

type ConfirmModalProps = {
  open: boolean
  title?: string
  message?: ReactNode
  type?: ConfirmIntent
  confirmText?: string
  cancelText?: string
  showCancel?: boolean
  loading?: boolean
  disableConfirm?: boolean
  requireReason?: boolean
  reasonLabel?: string
  reasonPlaceholder?: string
  value?: string
  errorText?: string | null
  onValueChange?: (value: string) => void
  onConfirm: () => void
  onCancel: () => void
  closeButtonClassName?: string
}

const intentStyle: Record<
  ConfirmIntent,
  {
    icon: ComponentType<{ className?: string }>
    badgeBg: string
    badgeText: string
    defaultTitle: string
    confirmVariant: "default" | "destructive"
  }
> = {
  delete: {
    icon: Trash2,
    badgeBg: "bg-red-50",
    badgeText: "text-red-600",
    defaultTitle: "Xóa dữ liệu",
    confirmVariant: "destructive",
  },
  update: {
    icon: Wrench,
    badgeBg: "bg-blue-50",
    badgeText: "text-blue-600",
    defaultTitle: "Cập nhật thay đổi",
    confirmVariant: "default",
  },
  save: {
    icon: Save,
    badgeBg: "bg-emerald-50",
    badgeText: "text-emerald-600",
    defaultTitle: "Lưu thông tin",
    confirmVariant: "default",
  },
  edit: {
    icon: Edit3,
    badgeBg: "bg-indigo-50",
    badgeText: "text-indigo-600",
    defaultTitle: "Xác nhận chỉnh sửa",
    confirmVariant: "default",
  },
  warning: {
    icon: AlertTriangle,
    badgeBg: "bg-amber-50",
    badgeText: "text-amber-600",
    defaultTitle: "Xác nhận thao tác",
    confirmVariant: "default",
  },
  info: {
    icon: AlertTriangle,
    badgeBg: "bg-slate-100",
    badgeText: "text-slate-600",
    defaultTitle: "Thông báo",
    confirmVariant: "default",
  },
}

export const ConfirmModal = ({
  open,
  title,
  message,
  type = "warning",
  confirmText = "Xác nhận",
  cancelText = "Huỷ",
  showCancel = true,
  loading = false,
  disableConfirm = false,
  requireReason = false,
  reasonLabel = "Ghi chú",
  reasonPlaceholder = "Nhập lý do hoặc ghi chú",
  value = "",
  errorText,
  onValueChange,
  onConfirm,
  onCancel,
  closeButtonClassName,
}: ConfirmModalProps) => {
  const style = intentStyle[type] ?? intentStyle.warning
  const Icon = style.icon
  const trimmedValue = value?.trim() ?? ""
  const confirmDisabled = disableConfirm || (requireReason && trimmedValue.length === 0) || loading

  return (
    <Modal
      isOpen={open}
      onClose={loading ? () => {} : onCancel}
      className="mx-auto w-full max-w-lg rounded-3xl bg-white shadow-2xl"
      overlayClassName="fixed inset-0 h-full w-full bg-gray-900/50 backdrop-blur-sm"
      closeButtonClassName={closeButtonClassName}
    >
      <div className="space-y-5 p-6">
        <div className="flex gap-3">
          {/* <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ${style.badgeBg}`}>
            <Icon className={`h-5 w-5 ${style.badgeText}`} />
          </div> */}
          <div className="flex-1 space-y-1">
            <h3 className="text-lg font-semibold text-slate-900">{title || style.defaultTitle}</h3>
            {message ? (
              <div className="text-sm text-slate-600" onClick={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()}>
                {message}
              </div>
            ) : null}
          </div>
        </div>

        {requireReason ? (
          <div className="space-y-2">
            <label htmlFor="confirm-modal-reason" className="text-sm font-medium text-slate-700">
              {reasonLabel}
            </label>
            <Textarea
              id="confirm-modal-reason"
              value={value}
              onChange={(event) => onValueChange?.(event.target.value)}
              placeholder={reasonPlaceholder}
              disabled={loading}
              className="min-h-[96px]"
            />
            {errorText ? <p className="text-xs text-red-600">{errorText}</p> : null}
          </div>
        ) : null}

        <div className="flex items-center justify-end gap-3 pt-2">
          {showCancel ? (
            <Button
              variant="outline"
              onClick={onCancel}
              disabled={loading}
              className="min-w-[96px] cursor-pointer"
            >
              {cancelText}
            </Button>
          ) : null}
          <Button
            onClick={onConfirm}
            disabled={confirmDisabled}
            className="min-w-[120px] cursor-pointer"
            variant={style.confirmVariant}
          >
            {loading ? "Đang xử lý..." : confirmText}
          </Button>
        </div>
      </div>
    </Modal>
  )
}

export default ConfirmModal
