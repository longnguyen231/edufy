"use client"

import ComponentCard from "@/src/component/admin/common/ComponentCard"
import Badge from "@/src/component/admin/ui/badge/Badge"
import { useAdminSubscriptionPlanPopularity } from "@/src/hook/admin/useSubscriptionPlans"

const PopularityWidget = () => {
  const { data, isLoading } = useAdminSubscriptionPlanPopularity(5)
  const items = data ?? []

  const leastItems = [...items].reverse()

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <ComponentCard title="Gói phổ biến" desc="Top gói được đăng ký nhiều nhất.">
        {isLoading ? (
          <p className="text-sm text-slate-500">Đang tải...</p>
        ) : items.length === 0 ? (
          <p className="text-sm text-slate-500">Chưa có dữ liệu đăng ký.</p>
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <PopularityRow key={item.plan.id} name={item.plan.name} code={item.plan.code} total={item.totalRegistrations} />
            ))}
          </div>
        )}
      </ComponentCard>

      <ComponentCard title="Gói ít được chọn" desc="Các gói có lượt đăng ký thấp.">
        {isLoading ? (
          <p className="text-sm text-slate-500">Đang tải...</p>
        ) : leastItems.length === 0 ? (
          <p className="text-sm text-slate-500">Chưa có dữ liệu.</p>
        ) : (
          <div className="space-y-3">
            {leastItems.map((item) => (
              <PopularityRow key={item.plan.id} name={item.plan.name} code={item.plan.code} total={item.totalRegistrations} muted />
            ))}
          </div>
        )}
      </ComponentCard>
    </div>
  )
}

const PopularityRow = ({ name, code, total, muted }: { name: string; code: string; total: number; muted?: boolean }) => (
  <div className="flex items-center justify-between rounded-xl border border-slate-100 px-4 py-3 shadow-sm">
    <div>
      <p className={`text-sm font-semibold ${muted ? "text-slate-600" : "text-slate-900"}`}>{name}</p>
      <p className="text-xs text-slate-500">Mã: {code}</p>
    </div>
    <Badge variant="light" color={muted ? "info" : "success"}>
      {total} lượt
    </Badge>
  </div>
)

export default PopularityWidget
