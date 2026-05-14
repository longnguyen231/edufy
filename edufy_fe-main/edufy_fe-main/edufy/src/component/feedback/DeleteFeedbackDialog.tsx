import { ConfirmDialog } from "@/src/component/ui/ConfirmDialog"

type DeleteFeedbackDialogProps = {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
  isLoading?: boolean
  feedbackPreview?: string | null
}

const normalizePreview = (value?: string | null) => {
  if (!value) return ""
  const trimmed = value.trim()
  if (trimmed.length <= 140) return trimmed
  return `${trimmed.slice(0, 140)}…`
}

export const DeleteFeedbackDialog = ({
  isOpen,
  onClose,
  onConfirm,
  isLoading = false,
  feedbackPreview,
}: DeleteFeedbackDialogProps) => {
  const preview = normalizePreview(feedbackPreview)

  return (
    <ConfirmDialog
      isOpen={isOpen}
      onClose={onClose}
      onConfirm={onConfirm}
      title="Xóa phản hồi?"
      description={
        <div className="space-y-2 text-sm text-slate-600">
          <p>Phản hồi sẽ bị xóa vĩnh viễn và không thể khôi phục.</p>
          {preview ? (
            <p className="rounded-2xl bg-slate-50 px-3 py-2 text-xs text-slate-500">“{preview}”</p>
          ) : null}
        </div>
      }
      confirmText="Xóa phản hồi"
      cancelText="Giữ lại"
      isLoading={isLoading}
    />
  )
}

export default DeleteFeedbackDialog
