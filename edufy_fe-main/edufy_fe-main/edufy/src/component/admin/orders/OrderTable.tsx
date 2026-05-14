"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { type Dayjs } from "dayjs";

import ComponentCard from "@/src/component/admin/common/ComponentCard";
import Button from "@/src/component/admin/ui/button/Button";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/src/component/admin/ui/table";
import BaseDatePicker from "@/src/component/common/BaseDatePicker";
import PickerDropdown, { type PickerOption } from "@/src/component/admin/common/PickerDropdown";
import { useAdminOrderList, useExportOrders } from "@/src/hook/admin/useOrders";
import type { AdminOrderSearchParams } from "@/src/service/order";
import type { AdminOrderSummary } from "@/src/type/admin/order";
import type { OrderStatus } from "@/src/type/order";
import { SlidersHorizontal, Sparkles, Filter, ArrowDownToLine, Eye } from "lucide-react";

const ORDER_STATUS_OPTIONS: OrderStatus[] = [
  "PENDING",
  "PAID",
  "REFUND_PENDING",
  "PARTIALLY_REFUND_PENDING",
  "PARTIALLY_REFUNDED",
  "REFUNDED",
  "CANCELLED",
  "FAILED",
];

const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: "Đang chờ",
  PAID: "Đã thanh toán",
  REFUND_PENDING: "Chờ hoàn",
  PARTIALLY_REFUND_PENDING: "Chờ hoàn một phần",
  PARTIALLY_REFUNDED: "Đã hoàn một phần",
  REFUNDED: "Đã hoàn",
  CANCELLED: "Đã hủy",
  FAILED: "Thất bại",
};

const STATUS_META: Record<
  OrderStatus,
  {
    label: string;
    tone: string;
    icon: ReactNode;
  }
> = {
  PENDING: { label: ORDER_STATUS_LABELS.PENDING, tone: "from-amber-50 to-white text-amber-700 ring-amber-100", icon: <Sparkles className="h-4 w-4" /> },
  PAID: { label: ORDER_STATUS_LABELS.PAID, tone: "from-emerald-50 to-white text-emerald-700 ring-emerald-100", icon: <Sparkles className="h-4 w-4" /> },
  REFUND_PENDING: { label: ORDER_STATUS_LABELS.REFUND_PENDING, tone: "from-sky-50 to-white text-sky-700 ring-sky-100", icon: <Sparkles className="h-4 w-4" /> },
  PARTIALLY_REFUND_PENDING: { label: ORDER_STATUS_LABELS.PARTIALLY_REFUND_PENDING, tone: "from-indigo-50 to-white text-indigo-700 ring-indigo-100", icon: <Sparkles className="h-4 w-4" /> },
  PARTIALLY_REFUNDED: { label: ORDER_STATUS_LABELS.PARTIALLY_REFUNDED, tone: "from-blue-50 to-white text-blue-700 ring-blue-100", icon: <Sparkles className="h-4 w-4" /> },
  REFUNDED: { label: ORDER_STATUS_LABELS.REFUNDED, tone: "from-rose-50 to-white text-rose-700 ring-rose-100", icon: <Sparkles className="h-4 w-4" /> },
  CANCELLED: { label: ORDER_STATUS_LABELS.CANCELLED, tone: "from-slate-50 to-white text-slate-700 ring-slate-200", icon: <Sparkles className="h-4 w-4" /> },
  FAILED: { label: ORDER_STATUS_LABELS.FAILED, tone: "from-rose-50 to-white text-rose-700 ring-rose-100", icon: <Sparkles className="h-4 w-4" /> },
};
const ORDER_STATUS_PICKER: PickerOption[] = [{ value: "", label: "Tất cả trạng thái" }].concat(
  ORDER_STATUS_OPTIONS.map((status) => ({ value: status, label: ORDER_STATUS_LABELS[status] })),
);

const DEFAULT_SIZE = 20;

const formatDateTime = (value?: string | null) => {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(parsed);
};

const formatCurrency = (value?: number | null) => {
  if (value === undefined || value === null) return "—";
  return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(value);
};

const toLocalDateTimeString = (value: Dayjs | null, endOfDay = false) => {
  if (!value || !value.isValid()) return undefined;
  const target = endOfDay ? value.endOf("day") : value.startOf("day");
  return target.format("YYYY-MM-DD[T]HH:mm:ss.SSS");
};

interface OrderTableProps {
  onSelectOrder: (orderId: string) => void;
}

const OrderTable = ({ onSelectOrder }: OrderTableProps) => {
  const [searchInput, setSearchInput] = useState("");
  const [keyword, setKeyword] = useState("");
  const [statuses, setStatuses] = useState<OrderStatus[]>([]);
  const [fromDate, setFromDate] = useState<Dayjs | null>(null);
  const [toDate, setToDate] = useState<Dayjs | null>(null);
  const [studentId, setStudentId] = useState("");
  const [page, setPage] = useState(0);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    const debounce = setTimeout(() => {
      setKeyword(searchInput.trim());
      setPage(0);
    }, 350);
    return () => clearTimeout(debounce);
  }, [searchInput]);

  useEffect(() => {
    setPage(0);
  }, [statuses, fromDate, toDate, studentId]);

  const queryParams = useMemo<AdminOrderSearchParams>(
    () => ({
      page,
      size: DEFAULT_SIZE,
      keyword: keyword || undefined,
      studentId: studentId.trim() || undefined,
      statuses: statuses.length > 0 ? statuses : undefined,
      createdFrom: toLocalDateTimeString(fromDate),
      createdTo: toLocalDateTimeString(toDate, true),
      sort: "createdDate,DESC",
    }),
    [keyword, statuses, fromDate, toDate, studentId, page],
  );

  const { data, isLoading, isError } = useAdminOrderList(queryParams);
  const exportOrders = useExportOrders(queryParams);

  const orders = data?.content ?? [];
  const total = data?.totalElements ?? 0;
  const totalPages = data?.totalPages ?? 0;

  const resetFilters = () => {
    setStatuses([]);
    setFromDate(null);
    setToDate(null);
    setStudentId("");
    setSearchInput("");
    setKeyword("");
    setPage(0);
    setShowFilters(false);
  };

const activeFilterCount =
  (statuses.length ? 1 : 0) + (fromDate ? 1 : 0) + (toDate ? 1 : 0) + (studentId ? 1 : 0);

const renderStatusBadge = (status: OrderStatus) => {
  const meta = STATUS_META[status];
  if (!meta) return <span className="text-xs">{status}</span>;
  return (
    <div
      className={`inline-flex items-center gap-2 rounded-full bg-gradient-to-r ${meta.tone} px-3 py-1 text-xs font-semibold shadow-sm ring-1 whitespace-nowrap`}
    >
      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/70 text-current shadow-inner">
        {meta.icon}
      </span>
      <span className="pr-1">{meta.label}</span>
    </div>
  );
};

  return (
    <ComponentCard title="Đơn thanh toán" desc="Danh sách đơn hàng được tạo từ các lượt booking.">
      <div className="space-y-5">
        <div className="rounded-2xl border border-orange-100 bg-gradient-to-r from-orange-50 via-amber-50 to-white p-4 shadow-sm">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-orange-600">
              <Sparkles className="h-4 w-4" />
              Quản trị đơn thanh toán
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="rounded-full bg-white px-3 py-1 font-medium ring-1 ring-orange-100">Tìm nhanh</span>
              <span className="rounded-full bg-white px-3 py-1 font-medium ring-1 ring-orange-100">Bộ lọc trạng thái</span>
              <span className="rounded-full bg-white px-3 py-1 font-medium ring-1 ring-orange-100">Xuất Excel</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col gap-3 xl:flex-row xl:items-center">
            <div className="relative w-full max-w-md">
              <input
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Tìm theo mã đơn, học viên..."
                className="h-11 w-full rounded-lg border border-gray-200 bg-white px-4 text-sm text-slate-700 shadow-sm ring-1 ring-transparent transition focus:border-orange-400 focus:ring-orange-100 dark:border-white/10 dark:bg-gray-900 dark:text-white"
              />
              <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-gray-400">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M21 21L16.65 16.65M19 11.5C19 15.6421 15.6421 19 11.5 19C7.35786 19 4 15.6421 4 11.5C4 7.35786 7.35786 4 11.5 4C15.6421 4 19 7.35786 19 11.5Z"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            </div>
            {(keyword || activeFilterCount > 0) && (
              <Button
                variant="outline"
                size="sm"
                onClick={resetFilters}
                className="self-start rounded-full border-slate-200 bg-white px-4 text-slate-700 hover:border-orange-300 hover:text-orange-600 cursor-pointer"
              >
                Xóa bộ lọc
              </Button>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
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
            <Button
              variant="outline"
              onClick={() => exportOrders.mutate()}
              disabled={exportOrders.isPending}
              className="rounded-lg"
            >
              <ArrowDownToLine className="mr-2 h-4 w-4" />
              {exportOrders.isPending ? "Đang xuất..." : "Xuất Excel"}
            </Button>
          </div>
        </div>

        {showFilters && (
          <div className="space-y-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-inner dark:border-white/10 dark:bg-white/[0.02]">
            <div className="grid gap-4 lg:grid-cols-3">
              <div className="space-y-3 rounded-xl border border-gray-100 bg-slate-50/70 p-4 shadow-sm dark:border-white/10 dark:bg-white/[0.02]">
                <p className="text-sm font-semibold text-slate-700 dark:text-white">Khoảng thời gian</p>
                <div className="grid grid-cols-2 gap-3">
                  <BaseDatePicker
                    value={fromDate}
                    onChange={(value) => setFromDate(value)}
                    allowClear
                    size="middle"
                    className="h-10 w-full"
                  />
                  <BaseDatePicker
                    value={toDate}
                    onChange={(value) => setToDate(value)}
                    allowClear
                    size="middle"
                    className="h-10 w-full"
                  />
                </div>
              </div>
              <div className="space-y-3 rounded-xl border border-gray-100 bg-slate-50/70 p-4 shadow-sm dark:border-white/10 dark:bg-white/[0.02]">
                <p className="text-sm font-semibold text-slate-700 dark:text-white">Học viên</p>
                <input
                  type="text"
                  value={studentId}
                  onChange={(event) => setStudentId(event.target.value)}
                  placeholder="ID hoặc email học viên"
                  className="h-10 w-full rounded-lg border border-gray-200 px-3 text-sm text-slate-600 focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-100 dark:border-white/10 dark:bg-gray-900 dark:text-white"
                />
              </div>
              <div className="space-y-3 rounded-xl border border-gray-100 bg-slate-50/70 p-4 shadow-sm dark:border-white/10 dark:bg-white/[0.02]">
                <p className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-white">
                  <Filter className="h-4 w-4 text-orange-500" />
                  Trạng thái
                </p>
                <PickerDropdown
                  label="Chọn trạng thái"
                  value={statuses[0] ?? ""}
                  onChange={(value) => setStatuses(value ? [value as OrderStatus] : [])}
                  options={ORDER_STATUS_PICKER}
                  placeholder="Tất cả"
                />
              </div>
            </div>
          </div>
        )}

        <div className="divide-y divide-gray-100 rounded-3xl border border-gray-100 bg-white shadow-sm dark:divide-white/10 dark:border-white/10 dark:bg-white/[0.02]">
          <Table>
            <TableHeader>
              <TableRow>
                <TableCell className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-300">
                  Order ID
                </TableCell>
                <TableCell className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-300">
                  Học viên
                </TableCell>
                <TableCell className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-300">
                  Tổng tiền
                </TableCell>
                <TableCell className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-300">
                  Trạng thái
                </TableCell>
                <TableCell className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-300">
                  Ngày tạo
                </TableCell>
                <TableCell className="px-6 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-300">
                  —
                </TableCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="px-6 py-4 text-center text-sm text-slate-500">
                    Đang tải dữ liệu...
                  </TableCell>
                </TableRow>
              ) : isError ? (
                <TableRow>
                  <TableCell colSpan={6} className="px-6 py-4 text-center text-sm text-error-500">
                    Không thể tải danh sách đơn hàng.
                  </TableCell>
                </TableRow>
              ) : orders.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="px-6 py-4 text-center text-sm text-slate-500">
                    Chưa có dữ liệu.
                  </TableCell>
                </TableRow>
              ) : (
                orders.map((order: AdminOrderSummary) => (
                  <TableRow
                    key={order.id}
                    className="cursor-pointer transition hover:bg-brand-50/50 dark:hover:bg-white/5"
                    onClick={() => onSelectOrder(order.id)}
                  >
                    <TableCell className="px-6 py-4 font-semibold text-slate-800 dark:text-white">
                      #{order.id}
                    </TableCell>
                    <TableCell className="px-6 py-4">
                      <div className="flex flex-col">
                        <span>{order.studentName}</span>
                        <span className="text-xs text-slate-500 dark:text-slate-300">{order.studentId}</span>
                      </div>
                    </TableCell>
                    <TableCell className="px-6 py-4 text-sm font-semibold text-slate-800 dark:text-white">
                      {formatCurrency(order.totalAmount)}
                    </TableCell>
                    <TableCell className="px-6 py-4">
                      {renderStatusBadge(order.status)}
                    </TableCell>
                    <TableCell className="px-6 py-4 text-sm text-slate-600 dark:text-slate-300">
                      {formatDateTime(order.createdDate)}
                    </TableCell>
                    <TableCell className="px-6 py-4 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onSelectOrder(order.id)}
                        className="px-2"
                        aria-label="Xem chi tiết"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>

          <div className="flex flex-col gap-3 border-t border-gray-100 px-6 py-4 text-sm text-slate-500 dark:border-white/10 dark:text-slate-300 sm:flex-row sm:items-center sm:justify-between">
            <span>
              Hiển thị {orders.length} / {total} đơn
            </span>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setPage((prev) => Math.max(prev - 1, 0))} disabled={page === 0}>
                Trước
              </Button>
              <span>
                Trang {totalPages === 0 ? 0 : page + 1} / {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setPage((prev) => (totalPages === 0 ? prev : Math.min(prev + 1, totalPages - 1)))
                }
                disabled={totalPages === 0 || page >= totalPages - 1}
              >
                Tiếp
              </Button>
            </div>
          </div>
        </div>
      </div>
    </ComponentCard>
  );
};

export default OrderTable;
