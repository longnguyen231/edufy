"use client"

import { useMemo, useState } from "react"

import PageBreadcrumb from "@/src/component/admin/common/PageBreadCrumb"
import PopularityWidget from "@/src/component/admin/subscription-plans/PopularityWidget"
import SubscriptionPlanDetailDrawer from "@/src/component/admin/subscription-plans/SubscriptionPlanDetailDrawer"
import SubscriptionPlanForm from "@/src/component/admin/subscription-plans/SubscriptionPlanForm"
import SubscriptionPlanTable from "@/src/component/admin/subscription-plans/SubscriptionPlanTable"
import {
  useAdminSubscriptionPlanDetail,
  useCreateSubscriptionPlan,
  useUpdateSubscriptionPlan,
} from "@/src/hook/admin/useSubscriptionPlans"
import type { AdminSubscriptionPlanPayload } from "@/src/type/admin/subscription-plan"

const SubscriptionPlansPageView = () => {
  const [isFormOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<"create" | "edit">("create")
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null)
  const [isDetailOpen, setDetailOpen] = useState(false)

  const shouldLoadPlan = Boolean(selectedPlanId) && (isFormOpen || isDetailOpen)
  const { data: planDetail, isLoading: isLoadingDetail } = useAdminSubscriptionPlanDetail(shouldLoadPlan ? selectedPlanId ?? undefined : undefined)

  const createMutation = useCreateSubscriptionPlan()
  const updateMutation = useUpdateSubscriptionPlan()

  const openCreate = () => {
    setFormMode("create")
    setSelectedPlanId(null)
    setFormOpen(true)
  }

  const openEdit = (id: string) => {
    setFormMode("edit")
    setSelectedPlanId(id)
    setFormOpen(true)
  }

  const openDetail = (id: string) => {
    setSelectedPlanId(id)
    setDetailOpen(true)
  }

  const closeForm = () => setFormOpen(false)
  const closeDetail = () => setDetailOpen(false)

  const handleSubmit = async (payload: AdminSubscriptionPlanPayload) => {
    if (formMode === "edit" && selectedPlanId) {
      await updateMutation.mutateAsync({ id: selectedPlanId, payload })
    } else {
      await createMutation.mutateAsync(payload)
    }
  }

  const initialFormData = useMemo(() => {
    if (formMode === "edit" && planDetail && isFormOpen) {
      return planDetail
    }
    return undefined
  }, [formMode, isFormOpen, planDetail])

  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Gói đăng ký gia sư" />
      <PopularityWidget />
      <SubscriptionPlanTable onCreate={openCreate} onEdit={openEdit} onView={openDetail} />
      <SubscriptionPlanForm
        mode={formMode}
        isOpen={isFormOpen}
        onClose={closeForm}
        initialData={initialFormData}
        isLoading={formMode === "edit" && isLoadingDetail}
        onSubmit={handleSubmit}
      />
      <SubscriptionPlanDetailDrawer isOpen={isDetailOpen} onClose={closeDetail} plan={planDetail} />
    </div>
  )
}

export default SubscriptionPlansPageView
