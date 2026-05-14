import ComponentCard from "@/src/component/admin/common/ComponentCard";
import PageBreadcrumb from "@/src/component/admin/common/PageBreadCrumb";
import CVList from "@/src/component/admin/cv-management/CVList";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Quản lý CV | Edufy Admin",
  description: "Trang quản lý hồ sơ gia sư",
}

export default function CVManagement() {
  return (
    <div>
      <PageBreadcrumb pageTitle="Quản lý CV" />
      <div className="space-y-6">
        <ComponentCard title="CV Management">
          <CVList />
        </ComponentCard>
      </div>
    </div>
  );
}
