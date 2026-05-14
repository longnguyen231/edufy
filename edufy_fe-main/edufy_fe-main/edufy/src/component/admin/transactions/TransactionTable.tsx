"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { type Dayjs } from "dayjs";
import { SlidersHorizontal, Sparkles, Filter, ArrowDownToLine, Eye } from "lucide-react";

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
import { useAdminTransactions, useExportTransactions } from "@/src/hook/admin/useTransactions";
import type { AdminTransactionSearchParams, AdminTransactionSummary, AdminTransactionStatus } from "@/src/type/admin/transaction";

const STATUS_OPTIONS: AdminTransactionStatus[] = ["PENDING", "PROCESSING", "SUCCESS", "FAILED", "CANCELLED", "EXPIRED"];
const STATUS_LABELS: Record<AdminTransactionStatus, string> = {
  PENDING: "Đang chờ",
  PROCESSING: "Đang xử lý",
  SUCCESS: "Thành công",
  FAILED: "Thất bại",
  CANCELLED: "Đã hủy",
  EXPIRED: "Hết hạn",
};

const STATUS_META: Record<
  AdminTransactionStatus,
  {
    label: string;
    tone: string;
    icon: ReactNode;
  }
> = {
  PENDING: {
    label: "Đang chờ",
    tone: "from-amber-50 to-white text-amber-700 ring-amber-100",
    icon: <Sparkles className="h-4 w-4" />,
  },
  PROCESSING: {
    label: "Đang xử lý",
    tone: "from-sky-50 to-white text-sky-700 ring-sky-100",
    icon: <Sparkles className="h-4 w-4" />,
  },
  SUCCESS: {
    label: "Thành công",
    tone: "from-emerald-50 to-white text-emerald-700 ring-emerald-100",
    icon: <Sparkles className="h-4 w-4" />,
  },
  FAILED: {
    label: "Thất bại",
    tone: "from-rose-50 to-white text-rose-700 ring-rose-100",
    icon: <Sparkles className="h-4 w-4" />,
  },
  CANCELLED: {
    label: "Đã hủy",
    tone: "from-slate-50 to-white text-slate-700 ring-slate-200",
    icon: <Sparkles className="h-4 w-4" />,
  },
  EXPIRED: {
    label: "Hết hạn",
    tone: "from-zinc-50 to-white text-zinc-700 ring-zinc-200",
    icon: <Sparkles className="h-4 w-4" />,
  },
};
const DEFAULT_SIZE = 20;
const STATUS_OPTIONS_PICKER: PickerOption[] = STATUS_OPTIONS.map((status) => ({
  value: status,
  label: STATUS_LABELS[status] ?? status,
}));

const formatCurrency = (value?: number | null) => {
  if (value === undefined || value === null) return "—";
  return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(value);
};

const formatMoneyInput = (value: string) => {
  const digits = value.replace(/\D/g, "");
  if (!digits) return "";
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
};

const toLocalDateTimeString = (value: Dayjs | null, endOfDay = false) => {
  if (!value || !value.isValid()) return undefined;
  const target = endOfDay ? value.endOf("day") : value.startOf("day");
  return target.format("YYYY-MM-DD[T]HH:mm:ss.SSS");
};

const formatDateTime = (value?: string | null) => {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(parsed);
};

interface TransactionTableProps {
  onSelectTransaction: (transaction: AdminTransactionSummary) => void;
}

const TransactionTable = ({ onSelectTransaction }: TransactionTableProps) => {
  const [searchInput, setSearchInput] = useState("");
  const [keyword, setKeyword] = useState("");
  const [statuses, setStatuses] = useState<AdminTransactionStatus[]>([]);
  const [amountFrom, setAmountFrom] = useState("");
  const [amountTo, setAmountTo] = useState("");
  const [fromDate, setFromDate] = useState<Dayjs | null>(null);
  const [toDate, setToDate] = useState<Dayjs | null>(null);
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
  }, [statuses, amountFrom, amountTo, fromDate, toDate]);

  const params = useMemo<AdminTransactionSearchParams>(
    () => ({
      keyword: keyword || undefined,
      statuses: statuses.length ? statuses : undefined,
      amountFrom: amountFrom ? Number(amountFrom.replace(/\D/g, "")) : undefined,
      amountTo: amountTo ? Number(amountTo.replace(/\D/g, "")) : undefined,
      createdFrom: toLocalDateTimeString(fromDate),
      createdTo: toLocalDateTimeString(toDate, true),
      page,
      size: DEFAULT_SIZE,
      sort: "createdDate,DESC",
    }),
    [keyword, statuses, amountFrom, amountTo, fromDate, toDate, page],
  );

  const { data, isLoading, isError } = useAdminTransactions(params);
  const exportTransactions = useExportTransactions(params);
  const transactions = data?.content ?? [];
  const total = data?.totalElements ?? 0;
  const totalPages = data?.totalPages ?? 0;

  const toggleStatus = (status: AdminTransactionStatus) => {
    setStatuses((prev) =>
      prev.includes(status) ? prev.filter((value) => value !== status) : [...prev, status],
    );
  };

const resetFilters = () => {
  setStatuses([]);
  setAmountFrom("");
  setAmountTo("");
  setFromDate(null);
    setToDate(null);
    setSearchInput("");
    setKeyword("");
    setPage(0);
  };

  const activeFilterCount =
    (statuses.length ? 1 : 0) +
    (amountFrom ? 1 : 0) +
    (amountTo ? 1 : 0) +
    (fromDate ? 1 : 0) +
    (toDate ? 1 : 0);

  const renderStatusBadge = (status: AdminTransactionStatus) => {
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
    <ComponentCard title="Giao dịch" desc="Theo dõi log thanh toán giữa học viên và hệ thống.">
      <div className="space-y-5">
        <div className="rounded-2xl border border-orange-100 bg-gradient-to-r from-orange-50 via-amber-50 to-white p-4 shadow-sm">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-orange-600">
              <Sparkles className="h-4 w-4" />
              Quản trị giao dịch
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
                placeholder="Tìm theo mã giao dịch"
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
            {(keyword || statuses.length || fromDate || toDate || amountFrom || amountTo) && (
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
            <Button variant="outline" onClick={() => setShowFilters((prev) => !prev)} className="rounded-lg">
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
              onClick={() => exportTransactions.mutate()}
              disabled={exportTransactions.isPending}
              className="rounded-lg"
            >
              <ArrowDownToLine className="mr-2 h-4 w-4" />
              {exportTransactions.isPending ? "Đang xuất..." : "Xuất Excel"}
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
                <p className="text-sm font-semibold text-slate-700 dark:text-white">Số tiền (VND)</p>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={formatMoneyInput(amountFrom)}
                    onChange={(event) => setAmountFrom(event.target.value)}
                    placeholder="Từ"
                    className="h-10 w-full rounded-lg border border-gray-200 px-3 text-sm text-slate-600 focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-100 dark:border-white/10 dark:bg-gray-900 dark:text-white"
                  />
                  <input
                    type="text"
                    inputMode="numeric"
                    value={formatMoneyInput(amountTo)}
                    onChange={(event) => setAmountTo(event.target.value)}
                    placeholder="Đến"
                    className="h-10 w-full rounded-lg border border-gray-200 px-3 text-sm text-slate-600 focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-100 dark:border-white/10 dark:bg-gray-900 dark:text-white"
                  />
                </div>
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <div className="space-y-2">
                <p className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-white">
                  <Filter className="h-4 w-4 text-orange-500" />
                  Trạng thái
                </p>
                <PickerDropdown
                  label="Chọn trạng thái"
                  value={statuses[0] ?? ""}
                  onChange={(value) => {
                    if (typeof value === "string" && value) {
                      setStatuses([value as AdminTransactionStatus]);
                    } else {
                      setStatuses([]);
                    }
                  }}
                  options={[{ value: "", label: "Tất cả" }, ...STATUS_OPTIONS_PICKER]}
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
                  Mã giao dịch
                </TableCell>
                <TableCell className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-300">
                  Order ID
                </TableCell>
                <TableCell className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-300">
                  Số tiền
                </TableCell>
                <TableCell className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-300">
                  Trạng thái
                </TableCell>
                <TableCell className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-300">
                  Hết hạn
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
                    Không thể tải danh sách giao dịch.
                  </TableCell>
                </TableRow>
              ) : transactions.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="px-6 py-4 text-center text-sm text-slate-500">
                    Chưa có dữ liệu.
                  </TableCell>
                </TableRow>
              ) : (
                transactions.map((tx) => (
                  <TableRow
                    key={tx.id}
                    className="cursor-pointer transition hover:bg-brand-50/50 dark:hover:bg-white/5"
                    onClick={() => onSelectTransaction(tx)}
                  >
                    <TableCell className="px-6 py-4 font-semibold text-slate-800 dark:text-white">
                      {tx.transactionCode}
                    </TableCell>
                    <TableCell className="px-6 py-4 text-sm text-slate-600 dark:text-slate-300">
                      {tx.entityId}
                    </TableCell>
                    <TableCell className="px-6 py-4 text-sm font-semibold text-slate-800 dark:text-white">
                      {formatCurrency(tx.amount)}
                    </TableCell>
                    <TableCell className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-200">
                      {renderStatusBadge(tx.status as AdminTransactionStatus)}
                    </TableCell>
                    <TableCell className="px-6 py-4 text-sm text-slate-600 dark:text-slate-300">
                      {formatDateTime(tx.expiresAt)}
                    </TableCell>
                    <TableCell className="px-6 py-4 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onSelectTransaction(tx)}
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
              Hiển thị {transactions.length} / {total} giao dịch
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

export default TransactionTable;
