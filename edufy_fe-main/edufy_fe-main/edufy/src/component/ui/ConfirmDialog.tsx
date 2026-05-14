import { type ReactNode } from "react"

import ConfirmModal from "@/src/component/common/ConfirmModal"

interface ConfirmDialogProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  description?: ReactNode
  confirmText?: string
  cancelText?: string
  isLoading?: boolean
  closeButtonClassName?: string
}

export const ConfirmDialog = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmText = "Xác nhận",
  cancelText = "Huỷ",
  isLoading = false,
  closeButtonClassName,
}: ConfirmDialogProps) => (
  <ConfirmModal
    open={isOpen}
    onCancel={onClose}
    onConfirm={onConfirm}
    title={title}
    message={description}
    confirmText={confirmText}
    cancelText={cancelText}
    loading={isLoading}
    type="warning"
    closeButtonClassName={closeButtonClassName}
  />
)
