import type { Metadata } from "next"
import AdminOverview from "@/src/component/admin/dashboard/AdminOverview"

export const metadata: Metadata = {
  title: "Tổng quan quản trị | Edufy Admin",
  description: "Dashboard tổng hợp chỉ số hệ thống Edufy",
}

export default function AdminDashboardPage() {
  return <AdminOverview />
}
