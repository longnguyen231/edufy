"use client";

import { useMemo, useState } from "react";
import { type Dayjs } from "dayjs";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import ComponentCard from "@/src/component/admin/common/ComponentCard";
import RecycleBinConfirm from "@/src/component/admin/recycle-bin/RecycleBinConfirm";
import Badge from "@/src/component/admin/ui/badge/Badge";
import Button from "@/src/component/admin/ui/button/Button";
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/src/component/admin/ui/table";
import FeaturedToggle from "@/src/component/admin/news/FeaturedToggle";
import NewsStatusMenu from "@/src/component/admin/news/NewsStatusMenu";
import BaseDatePicker from "@/src/component/common/BaseDatePicker";
import PickerDropdown, { type PickerOption } from "@/src/component/admin/common/PickerDropdown";
import {
  useAdminNewsList,
  useChangeNewsStatus,
  useDeleteNews,
  useToggleNewsFeatured,
} from "@/src/hook/admin/useNews";
import useConfirm from "@/src/hook/useConfirm";
import type { AdminNewsStatus } from "@/src/type/admin/news";
import { SlidersHorizontal, RotateCcw, Sparkles, Filter } from "lucide-react";
const toLocalDateTimeString = (value: Dayjs | null, endOfDay = false) => {
  if (!value || !value.isValid()) return undefined;
  const target = endOfDay ? value.endOf("day") : value.startOf("day");
  return target.format("YYYY-MM-DD[T]HH:mm:ss.SSS");
};

const STATUS_BADGE_META: Record<AdminNewsStatus, { label: string; color: "warning" | "success" | "info" }> = {
  DRAFT: { label: "Bản nháp", color: "warning" },
  PUBLISHED: { label: "Xuất bản", color: "success" },
  ARCHIVED: { label: "Đã lưu trữ", color: "info" },
};

const SORT_OPTIONS = [
  { label: "Ngày tạo mới nhất", value: "createdDate,DESC" },
  { label: "Ngày tạo cũ nhất", value: "createdDate,ASC" },
  { label: "Ngày cập nhật", value: "lastModifiedDate,DESC" },
  { label: "Ngày xuất bản", value: "publishedAt,DESC" },
  { label: "Tiêu đề A-Z", value: "title,ASC" },
];
const STATUS_PICKER_OPTIONS: PickerOption[] = [
  { value: "all", label: "Tất cả trạng thái" },
  { value: "DRAFT", label: "Bản nháp" },
  { value: "PUBLISHED", label: "Đã xuất bản" },
  { value: "ARCHIVED", label: "Đã lưu trữ" },
];

const FEATURE_PICKER_OPTIONS: PickerOption[] = [
  { value: "all", label: "Tất cả" },
  { value: "featured", label: "Nổi bật" },
  { value: "normal", label: "Thông thường" },
];

const PAGE_SIZE_OPTIONS = [10, 20, 50];

interface NewsTableProps {
  onCreateNews: () => void;
  onEditNews: (newsId: string) => void;
  onViewNews: (newsId: string) => void;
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

const NewsTable = ({ onCreateNews, onEditNews, onViewNews }: NewsTableProps) => {
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] = useState<AdminNewsStatus | "all">("all");
  const [featuredFilter, setFeaturedFilter] = useState<"all" | "featured" | "normal">("all");
  const [fromPublishedAt, setFromPublishedAt] = useState<Dayjs | null>(null);
  const [toPublishedAt, setToPublishedAt] = useState<Dayjs | null>(null);
  const [sort, setSort] = useState<string>(SORT_OPTIONS[0].value);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(PAGE_SIZE_OPTIONS[0]);
  const [showFilters, setShowFilters] = useState(false);

  const queryParams = useMemo(
    () => ({
      keyword: keyword.trim() || undefined,
      status: status !== "all" ? status : undefined,
      isFeatured:
        featuredFilter === "all" ? undefined : featuredFilter === "featured",
      fromPublishedAt: toLocalDateTimeString(fromPublishedAt),
      toPublishedAt: toLocalDateTimeString(toPublishedAt, true),
      page,
      size,
      sort,
    }),
    [keyword, status, featuredFilter, fromPublishedAt, toPublishedAt, page, size, sort],
  );

  const { data, isLoading, isFetching } = useAdminNewsList(queryParams);
  const changeStatusMutation = useChangeNewsStatus();
  const toggleFeaturedMutation = useToggleNewsFeatured();
  const deleteMutation = useDeleteNews();
  const confirm = useConfirm();
  const router = useRouter();
  const [deletePermanently, setDeletePermanently] = useState(false);

  const newsList = data?.content ?? [];
  const totalElements = data?.totalElements ?? 0;
  const totalPages = Math.max(1, data?.totalPages ?? 1);

  const handleDelete = async (id: string) => {
    setDeletePermanently(false);
    const { confirmed, reason } = await confirm({
      type: "delete",
      title: "Đưa vào Recycle Bin",
      message: (
        <RecycleBinConfirm
          entityLabel="Bài viết"
          deletePermanently={deletePermanently}
          onDeletePermanentlyChange={setDeletePermanently}
        />
      ),
      confirmText: "Xác nhận",
      cancelText: "Hủy",
      requireReason: true,
      reasonLabel: "Lý do xoá",
      reasonPlaceholder: "Nhập lý do để tiếp tục",
    });
    if (!confirmed) return;
    await deleteMutation.mutateAsync({
      id,
      payload: { reason: reason || undefined, module: "admin/news", force: deletePermanently },
    });
    toast.success(deletePermanently ? "Đã xoá vĩnh viễn" : "Đã đưa vào Recycle Bin", {
      action: deletePermanently
        ? undefined
        : { label: "Mở Recycle Bin", onClick: () => router.push("/admin/recycle-bin?entityType=NEWS") },
    });
    setDeletePermanently(false);
  };

  const handleStatusChange = async (id: string, newStatus: AdminNewsStatus) => {
    try {
      await changeStatusMutation.mutateAsync({ id, newStatus });
    } catch (_) {
      /* handled */
    }
  };

  const handleFeaturedChange = async (id: string, isFeatured: boolean) => {
    try {
      await toggleFeaturedMutation.mutateAsync({ id, isFeatured });
    } catch (_) {
      /* handled */
    }
  };

  const isMutatingRow = (id: string) => {
    const statusPending = changeStatusMutation.isPending && changeStatusMutation.variables?.id === id;
    const featuredPending = toggleFeaturedMutation.isPending && toggleFeaturedMutation.variables?.id === id;
    const deletePending = deleteMutation.isPending && deleteMutation.variables?.id === id;
    return statusPending || featuredPending || deletePending;
  };

  const resetFilters = () => {
    setKeyword("");
    setStatus("all");
    setFeaturedFilter("all");
    setFromPublishedAt(null);
    setToPublishedAt(null);
    setSort(SORT_OPTIONS[0].value);
    setPage(0);
    setSize(PAGE_SIZE_OPTIONS[0]);
    setShowFilters(false);
  };

  const activeFilterCount =
    (status !== "all" ? 1 : 0) +
    (featuredFilter !== "all" ? 1 : 0) +
    (fromPublishedAt ? 1 : 0) +
    (toPublishedAt ? 1 : 0) +
    (sort !== SORT_OPTIONS[0].value ? 1 : 0);

  return (
    <ComponentCard title="Danh sách bài viết" desc="Quản lý nội dung tin tức hiển thị trên website.">
      <div className="rounded-2xl border border-orange-100 bg-gradient-to-r from-orange-50 via-amber-50 to-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-orange-600">
            <Sparkles className="h-4 w-4" />
            Quản trị tin tức
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="rounded-full bg-white px-3 py-1 font-medium ring-1 ring-orange-100">Tìm kiếm nhanh</span>
            <span className="rounded-full bg-white px-3 py-1 font-medium ring-1 ring-orange-100">Bộ lọc trạng thái</span>
            <span className="rounded-full bg-white px-3 py-1 font-medium ring-1 ring-orange-100">Lịch xuất bản</span>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-3 xl:flex-row xl:items-center">
          <div className="relative w-full max-w-md">
            <input
              value={keyword}
              onChange={(event) => {
                setKeyword(event.target.value);
                setPage(0);
              }}
              className="h-11 w-full rounded-lg border border-gray-200 bg-white px-4 text-sm text-slate-700 shadow-sm ring-1 ring-transparent transition focus:border-orange-400 focus:ring-orange-100 dark:border-white/10 dark:bg-gray-900 dark:text-white"
              placeholder="Tìm kiếm tiêu đề hoặc slug"
            />
          </div>
          {(keyword || activeFilterCount > 0) && (
            <Button
              variant="outline"
              size="sm"
              onClick={resetFilters}
              className="self-start rounded-full border-slate-200 bg-white px-4 text-slate-700 hover:border-orange-300 hover:text-orange-600"
            >
              <RotateCcw className="mr-2 h-4 w-4" />
              Đặt lại
            </Button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            onClick={() => setShowFilters((prev) => !prev)}
            className="rounded-lg"
          >
            <SlidersHorizontal className="mr-2 h-4 w-4" />
            Bộ lọc
            {activeFilterCount > 0 && (
              <span className="ml-2 rounded-full bg-orange-50 px-2 py-0.5 text-xs font-semibold text-orange-600">
                {activeFilterCount}
              </span>
            )}
          </Button>
          <span className="text-sm text-slate-500 dark:text-slate-300">
            {isFetching ? "Đang đồng bộ..." : `${totalElements} bài viết`}
          </span>
          <Button onClick={onCreateNews}>Thêm bài viết</Button>
        </div>
      </div>

      {showFilters && (
        <div className="mt-2 space-y-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-inner dark:border-white/10 dark:bg-white/[0.02]">
          <div className="grid gap-4 lg:grid-cols-4">
            <div className="space-y-3 rounded-xl border border-gray-100 bg-slate-50/70 p-4 shadow-sm dark:border-white/10 dark:bg-white/[0.02]">
              <p className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-white">
                <Filter className="h-4 w-4 text-orange-500" />
                Trạng thái
              </p>
              <PickerDropdown
                label="Chọn trạng thái"
                value={status}
                onChange={(value) => {
                  setStatus(value as AdminNewsStatus | "all");
                  setPage(0);
                }}
                options={STATUS_PICKER_OPTIONS}
                placeholder="Tất cả trạng thái"
              />
            </div>
            <div className="space-y-3 rounded-xl border border-gray-100 bg-slate-50/70 p-4 shadow-sm dark:border-white/10 dark:bg-white/[0.02]">
              <p className="text-sm font-semibold text-slate-700 dark:text-white">Loại bài viết</p>
              <PickerDropdown
                label="Chọn hiển thị"
                value={featuredFilter}
                onChange={(value) => {
                  setFeaturedFilter(value as typeof featuredFilter);
                  setPage(0);
                }}
                options={FEATURE_PICKER_OPTIONS}
                placeholder="Tất cả"
              />
            </div>
            <div className="space-y-3 rounded-xl border border-gray-100 bg-slate-50/70 p-4 shadow-sm dark:border-white/10 dark:bg-white/[0.02]">
              <p className="text-sm font-semibold text-slate-700 dark:text-white">Ngày xuất bản</p>
              <div className="grid grid-cols-2 gap-3">
                <BaseDatePicker
                  value={fromPublishedAt}
                  onChange={(value) => {
                    setFromPublishedAt(value);
                    setPage(0);
                  }}
                  placeholder="Từ ngày"
                  allowClear
                  size="middle"
                  className="h-11 w-full"
                />
                <BaseDatePicker
                  value={toPublishedAt}
                  onChange={(value) => {
                    setToPublishedAt(value);
                    setPage(0);
                  }}
                  placeholder="Đến ngày"
                  allowClear
                  size="middle"
                  className="h-11 w-full"
                />
              </div>
            </div>
            <div className="space-y-3 rounded-xl border border-gray-100 bg-slate-50/70 p-4 shadow-sm dark:border-white/10 dark:bg-white/[0.02]">
              <p className="text-sm font-semibold text-slate-700 dark:text-white">Sắp xếp</p>
              <PickerDropdown
                label="Chọn sắp xếp"
                value={sort}
                onChange={(value) => {
                  setSort(value as string);
                  setPage(0);
                }}
                options={SORT_OPTIONS}
                searchable={false}
              />
            </div>
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-gray-100 bg-white shadow-sm dark:border-white/10 dark:bg-white/[0.02]">
        <div className="max-w-full overflow-x-auto">
          <Table className="min-w-[960px] divide-y divide-gray-100 dark:divide-white/10">
            <TableHeader className="bg-slate-50 dark:bg-white/[0.02]">
              <TableRow>
                <TableCell isHeader className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Bài viết
                </TableCell>
                <TableCell isHeader className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Trạng thái
                </TableCell>
                <TableCell isHeader className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Nổi bật
                </TableCell>
                <TableCell isHeader className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Xuất bản
                </TableCell>
                <TableCell isHeader className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Tạo lúc
                </TableCell>
                <TableCell isHeader className="px-6 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Hành động
                </TableCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="px-6 py-10 text-center text-sm text-slate-500">
                    Đang tải dữ liệu...
                  </TableCell>
                </TableRow>
              ) : newsList.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="px-6 py-10 text-center text-sm text-slate-500">
                    Chưa có bài viết nào phù hợp bộ lọc.
                  </TableCell>
                </TableRow>
              ) : (
                newsList.map((news) => {
                  const statusMeta = STATUS_BADGE_META[news.status];
                  return (
                    <TableRow key={news.id} className="hover:bg-slate-50/60 dark:hover:bg-white/[0.03]">
                      <TableCell className="px-6 py-4">
                        <div className="space-y-1">
                          <div className="text-sm font-semibold text-slate-800 dark:text-white">
                            {news.title}
                          </div>
                          <div className="text-xs text-slate-500">Slug: {news.slug}</div>
                          {news.summary && (
                            <p className="text-xs text-slate-500 line-clamp-2">{news.summary}</p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="px-6 py-4">
                        <div className="flex flex-col gap-2">
                          <Badge color={statusMeta.color} size="sm">
                            {statusMeta.label}
                          </Badge>
                          <NewsStatusMenu
                            value={news.status}
                            onChange={(newStatus) => handleStatusChange(news.id, newStatus)}
                            disabled={isMutatingRow(news.id)}
                          />
                        </div>
                      </TableCell>
                      <TableCell className="px-6 py-4">
                        <FeaturedToggle
                          value={Boolean(news.isFeatured)}
                          onChange={(checked) => handleFeaturedChange(news.id, checked)}
                          disabled={isMutatingRow(news.id)}
                        />
                      </TableCell>
                      <TableCell className="px-6 py-4 text-sm text-slate-600">
                        {formatDate(news.publishedAt)}
                      </TableCell>
                      <TableCell className="px-6 py-4 text-sm text-slate-600">
                        {formatDate(news.createdAt)}
                      </TableCell>
                      <TableCell className="px-6 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => onViewNews(news.id)}
                            className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:border-brand-300 hover:text-brand-500"
                          >
                            Xem
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditNews(news.id)}
                            className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:border-brand-300 hover:text-brand-500"
                          >
                            Sửa
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(news.id)}
                            disabled={deleteMutation.isPending}
                            className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-500 hover:border-red-300 hover:text-red-600 disabled:opacity-60"
                          >
                            Xóa
                          </button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <div className="flex flex-col gap-3 border-t border-gray-100 pt-4 text-sm text-slate-600 dark:border-white/10 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-2">
          <span>Hiển thị</span>
          <select
            value={size}
            onChange={(event) => {
              setSize(Number(event.target.value));
              setPage(0);
            }}
            className="rounded-lg border border-gray-200 px-2 py-1 text-sm focus:border-brand-500 focus:outline-none"
          >
            {PAGE_SIZE_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}/trang
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setPage((current) => Math.max(0, current - 1))}
            disabled={page === 0}
            className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-medium text-slate-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Trước
          </button>
          <span>
            Trang {page + 1} / {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setPage((current) => (current + 1 < totalPages ? current + 1 : current))}
            disabled={page + 1 >= totalPages}
            className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-medium text-slate-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Sau
          </button>
        </div>
      </div>
    </ComponentCard>
  );
};

export default NewsTable;
