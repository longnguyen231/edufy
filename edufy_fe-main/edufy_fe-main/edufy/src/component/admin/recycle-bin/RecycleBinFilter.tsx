"use client"

import { useEffect, useMemo, useState } from "react"
import { type Dayjs } from "dayjs"
import { CalendarRange, Filter, RefreshCcw, Search } from "lucide-react"

import Button from "@/src/component/admin/ui/button/Button"
import BaseDateRangePicker from "@/src/component/common/BaseDateRangePicker"
import type { RecycleBinFilter as RecycleFilter } from "@/src/service/admin/recycle-bin"

type Props = {
  value: RecycleFilter
  onChange: (next: Partial<RecycleFilter>) => void
  onReset: () => void
  entityOptions?: { value: string; label: string }[]
}

export const RECYCLE_ENTITY_TYPES = [
  { value: "GRADE", label: "Bảng khối lớp" },
  { value: "SUBJECT", label: "Bảng môn học" },
  { value: "SUBSCRIPTION_PLAN", label: "Bảng gói đăng ký" },
  { value: "NEWS", label: "Bảng tin tức" },
]

const RecycleBinFilter = ({ value, onChange, onReset, entityOptions }: Props) => {
  const [dateRange, setDateRange] = useState<[Dayjs | null, Dayjs | null]>([null, null])
  const typeOptions = entityOptions ?? RECYCLE_ENTITY_TYPES
  const isFiltered = useMemo(
    () => Boolean(value.entityType || value.deletedBy || value.keyword || value.deletedFrom || value.deletedTo),
    [value.deletedBy, value.deletedFrom, value.deletedTo, value.entityType, value.keyword],
  )

  useEffect(() => {
    if (!value.deletedFrom && !value.deletedTo) {
      setDateRange([null, null])
    }
  }, [value.deletedFrom, value.deletedTo])

  const handleApply = () => {
    onChange({
      deletedFrom: dateRange[0]?.toISOString(),
      deletedTo: dateRange[1]?.toISOString(),
    })
  }

  const handleReset = () => {
    setDateRange([null, null])
    onReset()
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 px-4 py-3">
        <div className="flex items-center gap-3 text-sm font-semibold text-slate-800">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
            <Filter className="h-4 w-4" />
          </span>
          <div>
            <p>Bộ lọc Recycle Bin</p>
            <p className="text-xs font-normal text-slate-500">Thu hẹp kết quả theo loại bản ghi, người xoá và thời gian.</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isFiltered && <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-orange-700">Đang áp dụng bộ lọc</span>}
          <Button size="sm" variant="outline" startIcon={<RefreshCcw className="h-4 w-4" />} onClick={handleReset}>
            Đặt lại
          </Button>
          <Button size="sm" startIcon={<Search className="h-4 w-4" />} onClick={handleApply}>
            Áp dụng
          </Button>
        </div>
      </div>
    </div>
  )
}

export default RecycleBinFilter
