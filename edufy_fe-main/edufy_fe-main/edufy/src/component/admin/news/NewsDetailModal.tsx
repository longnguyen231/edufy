"use client";

import { useAdminNewsDetail } from "@/src/hook/admin/useNews";
import { Modal } from "@/src/component/admin/ui/modal";
import Badge from "@/src/component/admin/ui/badge/Badge";
import type { AdminNewsStatus } from "@/src/type/admin/news";
import { CalendarClock, User, Sparkles } from "lucide-react";

const STATUS_META: Record<AdminNewsStatus, { label: string; color: "warning" | "success" | "info" }> = {
  DRAFT: { label: "Bản nháp", color: "warning" },
  PUBLISHED: { label: "Xuất bản", color: "success" },
  ARCHIVED: { label: "Lưu trữ", color: "info" },
};

interface NewsDetailModalProps {
  newsId: string | null;
  isOpen: boolean;
  onClose: () => void;
}

const formatDate = (value?: string | null) => {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(parsed);
};

const NewsDetailModal = ({ newsId, isOpen, onClose }: NewsDetailModalProps) => {
  const { data, isLoading } = useAdminNewsDetail(newsId ?? undefined);

  const statusMeta = data ? STATUS_META[data.status] : null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      className="mx-auto w-full max-w-5xl overflow-hidden rounded-3xl bg-white shadow-2xl dark:bg-gray-900"
      overlayClassName="fixed inset-0 h-full w-full bg-slate-900/40 backdrop-blur-md"
    >
      {isLoading || !data ? (
        <div className="p-6 text-sm text-slate-500">
          {isLoading ? "Đang tải..." : "Không tìm thấy dữ liệu."}
        </div>
      ) : (
        <div className="flex h-full flex-col">
          <div className="flex-1 overflow-y-auto p-6 sm:p-8">
            <header className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-2">
                  <p className="inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.3em] text-orange-600">
                    <Sparkles className="h-4 w-4" />
                    Tin tức Edufy
                  </p>
                  <h1 className="text-3xl font-bold text-slate-900 dark:text-white">{data.title}</h1>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-300">
                    <span className="inline-flex items-center gap-2 rounded-full bg-slate-50 px-3 py-1 ring-1 ring-slate-100 dark:bg-white/5">
                      <CalendarClock className="h-4 w-4" />
                      Đăng ngày {formatDate(data.publishedAt)}
                    </span>
                    <span className="inline-flex items-center gap-2 rounded-full bg-slate-50 px-3 py-1 ring-1 ring-slate-100 dark:bg-white/5">
                      <User className="h-4 w-4" />
                      {data.authorId || "Không rõ tác giả"}
                    </span>
                    {statusMeta && (
                      <Badge color={statusMeta.color} variant="light">
                        {statusMeta.label}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            </header>

            {data.thumbnailUrl && (
              <div className="relative mt-6 h-72 w-full overflow-hidden rounded-3xl">
                <img
                  src={data.thumbnailUrl}
                  alt={data.title}
                  className="h-full w-full object-cover"
                />
              </div>
            )}

            {data.summary && (
              <p className="mt-6 text-lg text-slate-700 dark:text-slate-200">{data.summary}</p>
            )}

            {data.contentHtml && (
              <div
                className="prose prose-lg max-w-none text-slate-800 dark:prose-invert"
                dangerouslySetInnerHTML={{ __html: data.contentHtml }}
              />
            )}
          </div>
        </div>
      )}
    </Modal>
  );
};

export default NewsDetailModal;
