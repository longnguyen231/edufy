"use client";

import { useState } from "react";
import { FilePlus, ShieldCheck, RefreshCcw, Layers } from "lucide-react";

import PageBreadcrumb from "@/src/component/admin/common/PageBreadCrumb";
import ContractCreateModal from "@/src/component/admin/contracts/ContractCreateModal";
import ContractDetailDrawer from "@/src/component/admin/contracts/ContractDetailDrawer";
import ContractTable from "@/src/component/admin/contracts/ContractTable";
import Button from "@/src/component/admin/ui/button/Button";
import type { AdminContractDetail } from "@/src/type/admin/contract";

const ContractsPageView = () => {
  const [selectedContractId, setSelectedContractId] = useState<string | null>(null);
  const [isDetailOpen, setDetailOpen] = useState(false);
  const [isFormOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<"create" | "renew">("create");
  const [renewContractId, setRenewContractId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"all" | "renewable">("all");

  const openDetail = (contractId: string) => {
    setSelectedContractId(contractId);
    setDetailOpen(true);
  };

  const openCreateModal = () => {
    setFormMode("create");
    setRenewContractId(null);
    setFormOpen(true);
  };

  const openRenewModal = (contractId: string) => {
    setFormMode("renew");
    setRenewContractId(contractId);
    setFormOpen(true);
  };

  const handleCompleted = (detail: AdminContractDetail) => {
    setFormOpen(false);
    openDetail(detail.id);
  };

  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Quản lý hợp đồng" />

      <section className="relative overflow-hidden rounded-3xl border border-orange-200/60 bg-gradient-to-r from-orange-50 via-amber-50 to-white p-6 shadow-lg shadow-orange-100/50">
        <div
          className="pointer-events-none absolute inset-y-0 right-0 w-1/3 bg-gradient-to-l from-white/70 to-transparent"
          aria-hidden
        />
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/80 px-4 py-2 text-xs font-semibold uppercase tracking-[0.25em] text-orange-600 shadow-sm">
              Hợp đồng · Gia sư
            </div>
            <div className="space-y-2">
              <h1 className="text-3xl font-bold text-slate-900">Điều phối, phê duyệt và gia hạn hợp đồng</h1>
              <p className="max-w-3xl text-sm text-slate-600">
                Quan sát nhanh tiến độ, mở chi tiết phiên bản, tải PDF đã ký và thao tác phê duyệt ngay trong một màn hình.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-3 text-sm text-slate-700 sm:grid-cols-3">
              <div className="flex items-center gap-3 rounded-2xl bg-white/90 px-4 py-3 shadow-sm ring-1 ring-orange-100">
                <ShieldCheck className="h-5 w-5 text-emerald-600" />
                <div>
                  <p className="font-semibold text-slate-900">Luồng phê duyệt</p>
                  <p className="text-xs text-slate-500">Truy cập trạng thái & timeline từng hợp đồng.</p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-2xl bg-white/90 px-4 py-3 shadow-sm ring-1 ring-orange-100">
                <RefreshCcw className="h-5 w-5 text-sky-600" />
                <div>
                  <p className="font-semibold text-slate-900">Gia hạn linh hoạt</p>
                  <p className="text-xs text-slate-500">Tạo bản renew, cập nhật mẫu và giá trị.</p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-2xl bg-white/90 px-4 py-3 shadow-sm ring-1 ring-orange-100">
                <Layers className="h-5 w-5 text-orange-600" />
                <div>
                  <p className="font-semibold text-slate-900">Phiên bản & PDF</p>
                  <p className="text-xs text-slate-500">Xem preview HTML, tải draft/signed ngay.</p>
                </div>
              </div>
            </div>
          </div>
          <div className="flex flex-col items-end gap-3">
            <Button
              variant="primary"
              startIcon={<FilePlus className="h-4 w-4" />}
              onClick={openCreateModal}
              className="bg-gradient-to-r from-orange-600 via-orange-500 to-amber-500 hover:from-orange-700 hover:via-orange-600 hover:to-amber-500 ring-1 ring-orange-300 text-white shadow-none"
            >
              Tạo hợp đồng
            </Button>
            <p className="text-xs text-slate-500">Thêm mới hợp đồng và mở chi tiết ngay sau khi lưu.</p>
          </div>
        </div>
      </section>

      <section className="rounded-3xl border border-slate-100 bg-white p-5 shadow-md shadow-slate-100/60 dark:border-white/10 dark:bg-white/[0.02]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-orange-600">Danh sách</p>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Tất cả hợp đồng</h2>
            <p className="text-sm text-slate-500 dark:text-slate-300">
              Chọn một dòng để xem chi tiết, phê duyệt, khóa phiên bản hoặc tải file PDF.
            </p>
          </div>
          <div className="inline-flex rounded-full border border-slate-200 bg-slate-50 p-1 text-xs font-semibold text-slate-600">
            <button
              type="button"
              onClick={() => setActiveTab("all")}
              className={`rounded-full px-4 py-2 transition ${activeTab === "all" ? "bg-white text-orange-600 shadow-sm ring-1 ring-orange-100" : ""}`}
            >
              Tất cả HĐ
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("renewable")}
              className={`rounded-full px-4 py-2 transition ${activeTab === "renewable" ? "bg-white text-orange-600 shadow-sm ring-1 ring-orange-100" : ""}`}
            >
              HĐ hiện tại (có tái ký)
            </button>
          </div>
        </div>

        <div className="mt-4 rounded-2xl border border-slate-100 bg-white shadow-sm">
          <ContractTable
            onSelectContract={openDetail}
            onRenewContract={openRenewModal}
            renewableFilter={activeTab === "renewable" ? true : undefined}
          />
        </div>
      </section>

      <ContractCreateModal
        isOpen={isFormOpen}
        onClose={() => setFormOpen(false)}
        mode={formMode}
        baseContractId={renewContractId}
        onCompleted={handleCompleted}
      />
      <ContractDetailDrawer
        contractId={selectedContractId}
        isOpen={isDetailOpen}
        onClose={() => setDetailOpen(false)}
      />
    </div>
  );
};

export default ContractsPageView;
