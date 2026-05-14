"use client";

import { useState } from "react";

import PageBreadcrumb from "@/src/component/admin/common/PageBreadCrumb";
import NewsDetailModal from "@/src/component/admin/news/NewsDetailModal";
import NewsFormModal from "@/src/component/admin/news/NewsFormModal";
import NewsTable from "@/src/component/admin/news/NewsTable";
import { useAdminNewsDetail } from "@/src/hook/admin/useNews";

const NewsPageView = () => {
  const [isFormOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<"create" | "edit">("create");
  const [selectedNewsId, setSelectedNewsId] = useState<string | null>(null);
  const [isDetailOpen, setDetailOpen] = useState(false);

  const shouldLoadFormData = formMode === "edit" && isFormOpen && Boolean(selectedNewsId);
  const { data: editingNews, isLoading: isLoadingEditingNews } = useAdminNewsDetail(
    shouldLoadFormData ? selectedNewsId ?? undefined : undefined,
  );

  const openCreateModal = () => {
    setFormMode("create");
    setSelectedNewsId(null);
    setFormOpen(true);
  };

  const openEditModal = (newsId: string) => {
    setFormMode("edit");
    setSelectedNewsId(newsId);
    setFormOpen(true);
  };

  const openDetailModal = (newsId: string) => {
    setSelectedNewsId(newsId);
    setDetailOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
  };

  const closeDetail = () => {
    setDetailOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageBreadcrumb pageTitle="Quản lý tin tức" />
      <NewsTable onCreateNews={openCreateModal} onEditNews={openEditModal} onViewNews={openDetailModal} />
      <NewsFormModal
        mode={formMode}
        isOpen={isFormOpen}
        onClose={closeForm}
        initialData={formMode === "edit" ? editingNews : undefined}
        isLoading={formMode === "edit" && isLoadingEditingNews}
      />
      <NewsDetailModal newsId={selectedNewsId} isOpen={isDetailOpen} onClose={closeDetail} />
    </div>
  );
};

export default NewsPageView;
