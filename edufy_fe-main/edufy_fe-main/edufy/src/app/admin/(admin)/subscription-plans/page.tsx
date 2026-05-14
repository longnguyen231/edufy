import type { Metadata } from "next"

import SubscriptionPlansPageView from "./SubscriptionPlansPageView"

export const metadata: Metadata = {
  title: "Gói đăng ký gia sư | Edufy Admin",
  description: "Quản lý các gói subscription cho gia sư",
}

const AdminSubscriptionPlansPage = () => {
  return <SubscriptionPlansPageView />
}

export default AdminSubscriptionPlansPage
