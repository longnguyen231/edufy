"use client"

import { useMemo, useState } from "react"
import { type Dayjs } from "dayjs"
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

import ComponentCard from "@/src/component/admin/common/ComponentCard"
import RecycleBinTable from "@/src/component/admin/recycle-bin/RecycleBinTable"
import recycleBinService, {
  type RecycleBinPage as RecyclePageData,
  type RecycleBinFilter as Filter,
  type RecycleBinRecord,
} from "@/src/service/admin/recycle-bin"
import { useAuth } from "@/src/hook/useAuth"
import { resolveAdminScope } from "@/src/util/admin-access"

type UiFilter = {
  keyword?: string
  entityType?: string
  deletedFrom?: Dayjs | null
  deletedTo?: Dayjs | null
  page: number
  size: number
  sort?: string
}

const defaultFilter: UiFilter = { page: 0, size: 20, sort: "deletedAt,desc", entityType: "all", deletedFrom: null, deletedTo: null }

const RecycleBinPage = () => {
  const [filters, setFilters] = useState<UiFilter>(defaultFilter)
  const queryClient = useQueryClient()
  const { user } = useAuth()

  const adminScope = resolveAdminScope(user)
  const needsFinanceEnforcement = adminScope === "finance"
  const needsScheduleEnforcement = adminScope === "schedule"

  const apiFilters: Filter = useMemo(
    () => ({
      page: filters.page,
      size: filters.size,
      sort: filters.sort,
      keyword: filters.keyword?.trim() || undefined,
      entityType: filters.entityType && filters.entityType !== "all" ? filters.entityType : undefined,
      deletedFrom: filters.deletedFrom ? filters.deletedFrom.startOf("day").toISOString() : undefined,
      deletedTo: filters.deletedTo ? filters.deletedTo.endOf("day").toISOString() : undefined,
    }),
    [filters],
  )

  const { data, isFetching, refetch } = useQuery<RecyclePageData>({
    queryKey: ["recycle-bin", apiFilters],
    queryFn: () => recycleBinService.search(apiFilters),
    placeholderData: keepPreviousData,
    enabled: !(needsFinanceEnforcement || needsScheduleEnforcement),
  })

  const removeFromCache = (ids: string[]) => {
    queryClient.setQueryData<RecyclePageData | undefined>(["recycle-bin", apiFilters], (prev) => {
      if (!prev) return prev
      const remaining = prev.content.filter((item) => !ids.includes(item.id))
      const removed = prev.content.length - remaining.length
      return {
        ...prev,
        content: remaining,
        totalElements: Math.max(0, (prev.totalElements ?? remaining.length) - removed),
      }
    })
  }

  const handleRestore = async (rows: RecycleBinRecord | RecycleBinRecord[]) => {
    const targets = Array.isArray(rows) ? rows : [rows]
    const fails: string[] = []
    for (const r of targets) {
      try {
        await recycleBinService.restore(r.entityType, r.entityId)
        removeFromCache([r.id])
      } catch (error: any) {
        fails.push(`${r.entityType}:${r.entityId} - ${error?.message ?? "Restore failed"}`)
      }
    }
    if (fails.length) {
      toast.error(`Khôi phục lỗi: ${fails.length}`, { description: fails.join("; ") })
    } else {
      toast.success("Đã khôi phục thành công")
    }
    void refetch()
  }

  const handlePurge = async (rows: RecycleBinRecord | RecycleBinRecord[]) => {
    const targets = Array.isArray(rows) ? rows : [rows]
    const fails: string[] = []
    for (const r of targets) {
      try {
        await recycleBinService.purge(r.entityType, r.entityId)
        removeFromCache([r.id])
      } catch (error: any) {
        fails.push(`${r.entityType}:${r.entityId} - ${error?.message ?? "Purge failed"}`)
      }
    }
    if (fails.length) {
      toast.error(`Xoá vĩnh viễn lỗi: ${fails.length}`, { description: fails.join("; ") })
    } else {
      toast.success("Đã xoá vĩnh viễn")
    }
    void refetch()
  }

  return (
    <div className="space-y-6">
      <ComponentCard
        title="Bản ghi đã xoá"
        desc={`Quản lý ${data?.totalElements ?? 0} bản ghi trong Recycle Bin và thao tác hàng loạt.`}
      >
        <RecycleBinTable
          data={data}
          total={data?.totalElements}
          loading={isFetching}
          keyword={filters.keyword}
          entityType={filters.entityType}
          deletedFrom={filters.deletedFrom}
          deletedTo={filters.deletedTo}
          onKeywordChange={(keyword) => setFilters((prev) => ({ ...prev, keyword, page: 0 }))}
          onEntityTypeChange={(entityType) => setFilters((prev) => ({ ...prev, entityType, page: 0 }))}
          onDeletedFromChange={(value) => setFilters((prev) => ({ ...prev, deletedFrom: value, page: 0 }))}
          onDeletedToChange={(value) => setFilters((prev) => ({ ...prev, deletedTo: value, page: 0 }))}
          onRefresh={() => void refetch()}
          onPageChange={(page) => setFilters((prev) => ({ ...prev, page }))}
          onPageSizeChange={(size) => setFilters((prev) => ({ ...prev, size, page: 0 }))}
          onRestore={(row) => handleRestore(row)}
          onPurge={(row) => handlePurge(row)}
          onBulkRestore={(rows) => handleRestore(rows)}
          onBulkPurge={(rows) => handlePurge(rows)}
        />
      </ComponentCard>
    </div>
  )
}

export default RecycleBinPage
