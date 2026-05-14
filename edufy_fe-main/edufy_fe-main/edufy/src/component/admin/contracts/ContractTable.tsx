"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { FileClock, FileCheck, FileText, FileX, ShieldBan, PauseCircle, Eye, Sparkles } from "lucide-react";

import ComponentCard from "@/src/component/admin/common/ComponentCard";
import Badge from "@/src/component/admin/ui/badge/Badge";
import Button from "@/src/component/admin/ui/button/Button";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/src/component/admin/ui/table";
import { useContracts } from "@/src/hook/admin/useContracts";
import type { AdminContractStatus, AdminContractSummary } from "@/src/type/admin/contract";

const STATUS_META: Record<
  AdminContractStatus,
  {
    label: string;
    color: "primary" | "success" | "error" | "warning" | "info";
    icon: ReactNode;
    tone: string;
  }
> = {
  DRAFT: {
    label: "Bản nháp",
    color: "warning",
    icon: <FileText className="h-4 w-4" />,
    tone: "from-amber-50 to-white text-amber-700 ring-amber-100",
  },
  PENDING: {
    label: "Chờ duyệt",
    color: "info",
    icon: <FileClock className="h-4 w-4" />,
    tone: "from-sky-50 to-white text-sky-700 ring-sky-100",
  },
  ACTIVE: {
    label: "Đang hiệu lực",
    color: "success",
    icon: <ShieldBan className="h-4 w-4 rotate-180" />,
    tone: "from-emerald-50 to-white text-emerald-700 ring-emerald-100",
  },
  REJECTED: {
    label: "Từ chối",
    color: "error",
    icon: <FileX className="h-4 w-4" />,
    tone: "from-rose-50 to-white text-rose-700 ring-rose-100",
  },
  SIGNED: {
    label: "Đã ký",
    color: "primary",
    icon: <FileCheck className="h-4 w-4" />,
    tone: "from-orange-50 to-white text-orange-700 ring-orange-100",
  },
  TERMINATED: {
    label: "Đã kết thúc",
    color: "error",
    icon: <ShieldBan className="h-4 w-4" />,
    tone: "from-slate-50 to-white text-slate-700 ring-slate-200",
  },
  SUSPENDED: {
    label: "Tạm dừng",
    color: "warning",
    icon: <PauseCircle className="h-4 w-4" />,
    tone: "from-amber-50 to-white text-amber-700 ring-amber-100",
  },
};

const DEFAULT_PAGE_SIZE = 20;

const formatDate = (value?: string | null) => {
  if (!value) {
    return "—";
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return "—";
  }
  return new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(parsed);
};

interface ContractTableProps {
  onSelectContract: (contractId: string) => void;
  onRenewContract?: (contractId: string) => void;
  pageSize?: number;
  renewableFilter?: boolean;
}

const ContractTable = ({
  onSelectContract,
  onRenewContract,
  pageSize = DEFAULT_PAGE_SIZE,
  renewableFilter,
}: ContractTableProps) => {
  const [searchInput, setSearchInput] = useState("");
  const [keyword, setKeyword] = useState("");
  const [statuses, setStatuses] = useState<AdminContractStatus[]>([]);
  const [page, setPage] = useState(0);

  useEffect(() => {
    const debounce = setTimeout(() => {
      setKeyword(searchInput.trim());
      setPage(0);
    }, 350);
    return () => clearTimeout(debounce);
  }, [searchInput]);

  useEffect(() => {
    setPage(0);
  }, [statuses]);

  const queryParams = useMemo(
    () => ({
      query: keyword || undefined,
      statuses: statuses.length > 0 ? statuses : undefined,
      page,
      size: pageSize,
      sort: "lastModifiedDate,DESC",
      renewable: renewableFilter,
    }),
    [keyword, page, pageSize, statuses, renewableFilter],
  );

  const { data, isLoading, isError, isFetching } = useContracts(queryParams);

  const contracts = data?.content ?? [];
  const totalElements = data?.totalElements ?? 0;
  const totalPages = data?.totalPages ?? 0;

  const toggleStatus = (status: AdminContractStatus) => {
    setStatuses((prev) =>
      prev.includes(status) ? prev.filter((item) => item !== status) : [...prev, status],
    );
  };

  const resetFilters = () => {
    setStatuses([]);
    setSearchInput("");
    setKeyword("");
    setPage(0);
  };

  const renderStatusBadge = (status: AdminContractStatus) => {
    const meta = STATUS_META[status];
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
    <ComponentCard title="" desc="">
      <div className="space-y-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex w-full flex-1 items-center gap-3">
            <div className="relative w-full max-w-md">
              <input
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Tìm kiếm theo tiêu đề hoặc mã hợp đồng..."
                className="h-11 w-full rounded-lg border border-gray-200 bg-white px-4 text-sm text-slate-700 shadow-sm transition focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200 dark:border-white/10 dark:bg-gray-900 dark:text-white"
              />
              <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-gray-400">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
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
            {(keyword || statuses.length > 0) && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-sm font-medium text-brand-500 hover:text-brand-600 cursor-pointer"
              >
                Xóa bộ lọc
              </button>
            )}
          </div>
          <span className="text-sm text-slate-500 dark:text-slate-300">
            {isFetching ? "Đang đồng bộ..." : `${totalElements} hợp đồng`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {(Object.keys(STATUS_META) as AdminContractStatus[]).map((status) => {
            const isActive = statuses.includes(status);
            const meta = STATUS_META[status];
            return (
              <button
                key={status}
                type="button"
                onClick={() => toggleStatus(status)}
                className={`rounded-full border px-3 py-1.5 text-sm font-medium transition ${isActive
                    ? "border-brand-500 bg-brand-50 text-brand-600 shadow-sm dark:border-brand-400 dark:bg-brand-500/10 dark:text-brand-200"
                    : "border-gray-200 text-slate-500 hover:border-brand-300 hover:text-brand-500 dark:border-white/10 dark:text-slate-300"
                  }`}
              >
                <span className="flex items-center gap-2">
                  <span className="text-slate-400">{meta.icon}</span>
                  {meta.label}
                </span>
              </button>
            );
          })}
        </div>

        <div className="rounded-xl border border-gray-100 bg-white shadow-sm dark:border-white/10 dark:bg-white/[0.02]">
          <div className="max-w-full overflow-x-auto">
            <Table className="min-w-[960px] divide-y divide-gray-100 dark:divide-white/[0.08]">
              <TableHeader className="bg-slate-50 dark:bg-white/[0.02]">
                <TableRow>
                  <TableCell
                    isHeader
                    className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
                  >
                    Mã hợp đồng
                  </TableCell>
                  <TableCell
                    isHeader
                    className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
                  >
                    Tiêu đề
                  </TableCell>
                  {/* <TableCell
                    isHeader
                    className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
                  >
                    Đối tác
                  </TableCell> */}
                  <TableCell
                    isHeader
                    className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
                  >
                    Bắt đầu
                  </TableCell>
                  <TableCell
                    isHeader
                    className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
                  >
                    Kết thúc
                  </TableCell>
                  <TableCell
                    isHeader
                    className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
                  >
                    Hết hạn
                  </TableCell>
                  <TableCell
                    isHeader
                    className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
                  >
                    Cập nhật
                  </TableCell>
                  <TableCell
                    isHeader
                    className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
                  >
                    Trạng thái
                  </TableCell>
                  <TableCell
                    isHeader
                    className="px-6 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500"
                  >
                    Thao tác
                  </TableCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={9} className="px-6 py-6 text-center text-sm text-slate-500">
                      Đang tải danh sách hợp đồng...
                    </TableCell>
                  </TableRow>
                ) : isError ? (
                  <TableRow>
                    <TableCell colSpan={9} className="px-6 py-6 text-center text-sm text-error-500">
                      Không thể tải dữ liệu hợp đồng. Vui lòng thử lại sau.
                    </TableCell>
                  </TableRow>
                ) : contracts.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="px-6 py-6 text-center text-sm text-slate-500">
                      Chưa có hợp đồng nào khớp với bộ lọc hiện tại.
                    </TableCell>
                  </TableRow>
                ) : (
                  contracts.map((contract: AdminContractSummary) => {
                    const isTutorRenewRequest = Boolean(contract.tutorWantRenew);
                    return (
                      <TableRow
                        key={contract.id}
                        className={`border-b border-gray-100 last:border-none dark:border-white/10 transition ${isTutorRenewRequest ? "bg-amber-50/70 ring-1 ring-amber-200/80 dark:bg-amber-500/10 dark:ring-amber-400/50" : ""}`}
                      >
                        <TableCell className="px-6 py-4 text-sm font-medium text-slate-700 dark:text-white">
                          {contract.code}
                        </TableCell>
                        <TableCell className="px-6 py-4 text-sm text-slate-600 dark:text-slate-200">
                          <div className="space-y-1">
                            <p>{contract.title}</p>
                            {isTutorRenewRequest && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-1 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-200 dark:bg-amber-500/20 dark:text-amber-100 dark:ring-amber-400/60">
                                <Sparkles className="h-3.5 w-3.5" />
                                Gia sư đề nghị tái ký miễn phí
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="px-6 py-4 text-sm text-slate-600 dark:text-slate-300">
                          {formatDate(contract.startDate)}
                        </TableCell>
                        <TableCell className="px-6 py-4 text-sm text-slate-600 dark:text-slate-300">
                          {formatDate(contract.endDate)}
                        </TableCell>
                        <TableCell className="px-6 py-4 text-sm text-slate-600 dark:text-slate-300">
                          <div className="space-y-1">
                            <span>{formatDate(contract.expiresAt)}</span>
                            {contract.expiringSoon && (
                              <span className="inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700 dark:bg-amber-500/10 dark:text-amber-200">
                                Sắp hết hạn
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="px-6 py-4 text-sm text-slate-600 dark:text-slate-300">
                          {formatDate(contract.updatedAt)}
                        </TableCell>
                        <TableCell className="px-6 py-4">
                          {renderStatusBadge(contract.status)}
                        </TableCell>
                        <TableCell className="px-6 py-4 text-right">
                          <div className="flex flex-wrap justify-end gap-2">
                            {contract.renewable && onRenewContract && (
                              <Button variant="outline" size="sm" onClick={() => onRenewContract(contract.id)}>
                                Tái ký
                              </Button>
                            )}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => onSelectContract(contract.id)}
                              className="px-2"
                              aria-label="Xem chi tiết"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  }))}
              </TableBody>
            </Table>
          </div>
          <div className="flex flex-col gap-3 border-t border-gray-100 px-6 py-4 text-sm text-slate-500 dark:border-white/10 dark:text-slate-300 sm:flex-row sm:items-center sm:justify-between">
            <span>
              Hiển thị {contracts.length} / {totalElements} hợp đồng
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((prev) => Math.max(prev - 1, 0))}
                disabled={page === 0}
                className="px-4 py-2"
              >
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
                className="px-4 py-2"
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

export default ContractTable;
