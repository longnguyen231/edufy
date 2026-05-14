"use client"

import { Trash2, FolderMinus } from "lucide-react"
import { Textarea } from "@/src/component/ui/Textarea"

type Props = {
  entityLabel: string
  deletePermanently: boolean
  onDeletePermanentlyChange: (value: boolean) => void
  showReasonInput?: boolean
  reason?: string
  onReasonChange?: (value: string) => void
}

const RecycleBinConfirm = ({
  entityLabel,
  deletePermanently,
  onDeletePermanentlyChange,
  showReasonInput = false,
  reason = "",
  onReasonChange,
}: Props) => {
  return (
    <div className="space-y-5">
      <div className="flex flex-col items-center text-center space-y-2 pb-2 border-b border-slate-100">
        <div className="h-12 w-12 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center shadow-sm">
          <FolderMinus size={26} />
        </div>
        <h2 className="text-base font-semibold text-slate-800">Di chuyển vào Recycle Bin</h2>
        <p className="text-xs text-slate-500 max-w-xs">
          {entityLabel} sẽ được đưa vào thùng rác. Bạn có thể khôi phục trong vòng 30 ngày.
        </p>
      </div>

      {showReasonInput ? (
        <div className="space-y-2">
          <label className="text-xs font-medium text-slate-700">Lý do</label>
          <Textarea
            rows={3}
            value={reason}
            onChange={(e) => onReasonChange?.(e.target.value)}
            placeholder="Nhập lý do để tiện tra soát"
            className="w-full bg-white"
          />
        </div>
      ) : null}

      {/* <label className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 cursor-pointer">
        <input
          type="checkbox"
          checked={deletePermanently}
          onChange={(e) => onDeletePermanentlyChange(e.target.checked)}
          className="h-4 w-4 rounded border-red-400 text-red-500 focus:ring-red-400"
        />
        <span className="flex items-center gap-2 text-xs font-semibold text-red-600 leading-tight">
          <Trash2 className="h-4 w-4" />
          Xoá vĩnh viễn ngay (không thể khôi phục)
        </span>
      </label> */}
    </div>
  )
}

export default RecycleBinConfirm
