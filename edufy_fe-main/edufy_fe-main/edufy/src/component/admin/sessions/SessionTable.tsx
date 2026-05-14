"use client";

import { useEffect, useMemo, useState } from "react";
import { type Dayjs } from "dayjs";
import { SlidersHorizontal } from "lucide-react";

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
import { getSessionStatusBadgeClass, getSessionStatusLabel } from "@/src/constant/session";
import { 
  // useExportSessions, 
  useSessionList } from "@/src/hook/admin/useSessions";
import BaseDatePicker from "@/src/component/common/BaseDatePicker";
import { useAdminTutorList } from "@/src/hook/admin/useTutors";
import { useAdminStudentList } from "@/src/hook/admin/useStudents";
import type {
  SessionSearchParams,
  SessionStatus,
  SessionSummary,
  PaymentStatus,
  SessionParticipant,
} from "@/src/type/admin/session";

const ADMIN_SESSION_STATUSES: SessionStatus[] = [
  "PENDING",
  "CONFIRMED",
  "HOLDING",
  "COMPLETED",
  "CANCELLED_BY_STUDENT",
  "CANCELLED_BY_TUTOR",
  "CANCELLED",
];

const PAYMENT_META: Record<
  PaymentStatus,
  { label: string; color: "primary" | "success" | "error" | "warning" | "info" }
> = {
  PENDING: { label: "Chờ thanh toán", color: "warning" },
  PAID: { label: "Đã thanh toán", color: "success" },
  REFUND_PENDING: { label: "Đang hoàn", color: "info" },
  PARTIALLY_REFUND_PENDING: { label: "Hoàn một phần (chờ)", color: "info" },
  PARTIALLY_REFUNDED: { label: "Đã hoàn một phần", color: "primary" },
  REFUNDED: { label: "Đã hoàn", color: "error" },
  CANCELLED: { label: "Đã hủy", color: "warning" },
  FAILED: { label: "Thất bại", color: "error" },
};

const DEFAULT_PAGE_SIZE = 20;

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

const toLocalDateString = (value: Dayjs | null) => {
  if (!value || !value.isValid()) return undefined;
  return value.format("YYYY-MM-DD");
};

interface SessionTableProps {
  onSelectSession: (sessionId: string) => void;
  onCreateSession?: () => void;
}

const SessionTable = ({ onSelectSession, onCreateSession }: SessionTableProps) => {
  const [searchInput, setSearchInput] = useState("");
  const [keyword, setKeyword] = useState("");
  const [statuses, setStatuses] = useState<SessionStatus[]>([]);
  const [paymentStatuses, setPaymentStatuses] = useState<PaymentStatus[]>([]);
  const [showFilters, setShowFilters] = useState(false);
  const [fromDate, setFromDate] = useState<Dayjs | null>(null);
  const [toDate, setToDate] = useState<Dayjs | null>(null);
  const [page, setPage] = useState(0);
  const [tutorEntry, setTutorEntry] = useState("");
  const [studentEntry, setStudentEntry] = useState("");
  const [tutorIds, setTutorIds] = useState<string[]>([]);
  const [studentIds, setStudentIds] = useState<string[]>([]);

  useEffect(() => {
    const debounce = setTimeout(() => {
      setKeyword(searchInput.trim());
      setPage(0);
    }, 350);
    return () => clearTimeout(debounce);
  }, [searchInput]);

  useEffect(() => {
    setPage(0);
  }, [statuses, paymentStatuses, fromDate, toDate, tutorIds, studentIds]);

  const queryParams = useMemo<SessionSearchParams>(
    () => ({
      query: keyword || undefined,
      statuses: statuses.length > 0 ? statuses : undefined,
      paymentStatuses: paymentStatuses.length > 0 ? paymentStatuses : undefined,
      dateFrom: toLocalDateString(fromDate),
      dateTo: toLocalDateString(toDate),
      tutorIds: tutorIds.length > 0 ? tutorIds : undefined,
      studentIds: studentIds.length > 0 ? studentIds : undefined,
      page,
      size: DEFAULT_PAGE_SIZE,
      sort: "scheduledAt,ASC",
    }),
    [keyword, statuses, paymentStatuses, fromDate, toDate, tutorIds, studentIds, page],
  );

  const { data, isLoading, isError, isFetching } = useSessionList(queryParams);
  // const exportParams = useMemo(
  //   () => ({
  //     ...queryParams,
  //     page: undefined,
  //     size: undefined,
  //   }),
  //   [queryParams],
  // );
  // const exportSessions = useExportSessions(exportParams);

  const tutorOptionParams = useMemo(
    () => ({
      page: 0,
      size: 50,
      sort: "firstName,asc",
    }),
    [],
  );
  const studentOptionParams = useMemo(
    () => ({
      page: 0,
      size: 50,
      sort: "firstName,asc",
    }),
    [],
  );
  const tutorOptionsQuery = useAdminTutorList(tutorOptionParams);
  const studentOptionsQuery = useAdminStudentList(studentOptionParams);

  const sessions = data?.content ?? [];
  const totalElements = data?.totalElements ?? 0;
  const totalPages = data?.totalPages ?? 0;
  const activeFilterCount =
    (statuses.length > 0 ? 1 : 0) +
    (paymentStatuses.length > 0 ? 1 : 0) +
    (fromDate ? 1 : 0) +
    (toDate ? 1 : 0) +
    (tutorIds.length > 0 ? 1 : 0) +
    (studentIds.length > 0 ? 1 : 0);

  const toggleStatus = (status: SessionStatus) => {
    setStatuses((prev) =>
      prev.includes(status) ? prev.filter((item) => item !== status) : [...prev, status],
    );
  };

  const togglePaymentStatus = (status: PaymentStatus) => {
    setPaymentStatuses((prev) =>
      prev.includes(status) ? prev.filter((item) => item !== status) : [...prev, status],
    );
  };

  const addTutorId = () => {
    const trimmed = tutorEntry.trim();
    if (!trimmed) return;
    setTutorIds((prev) => (prev.includes(trimmed) ? prev : [...prev, trimmed]));
    setTutorEntry("");
  };

  const addStudentId = () => {
    const trimmed = studentEntry.trim();
    if (!trimmed) return;
    setStudentIds((prev) => (prev.includes(trimmed) ? prev : [...prev, trimmed]));
    setStudentEntry("");
  };

  const toggleTutorId = (id: string) => {
    setTutorIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const toggleStudentId = (id: string) => {
    setStudentIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const resetFilters = () => {
    setStatuses([]);
    setPaymentStatuses([]);
    setFromDate(null);
    setToDate(null);
    setSearchInput("");
    setKeyword("");
    setTutorEntry("");
    setStudentEntry("");
    setTutorIds([]);
    setStudentIds([]);
    setPage(0);
  };

  return (
    <ComponentCard
      title="Lịch học"
      desc="Theo dõi các buổi học đã đặt, tiến độ thực hiện và trạng thái thanh toán."
    >
      <div className="space-y-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col gap-3 xl:flex-row xl:items-center">
            <div className="relative w-full max-w-md">
              <input
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Tìm kiếm theo mã buổi học, gia sư, học viên..."
                className="h-11 w-full rounded-lg border border-gray-200 bg-white px-4 text-sm text-slate-700 shadow-sm transition focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200 dark:border-white/10 dark:bg-gray-900 dark:text-white"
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
            {(keyword ||
              statuses.length > 0 ||
              paymentStatuses.length > 0 ||
              fromDate ||
              toDate ||
              tutorIds.length > 0 ||
              studentIds.length > 0) && (
              <Button
                variant="outline"
                size="sm"
                onClick={resetFilters}
                className="self-start rounded-full border-slate-200 bg-white px-4 text-slate-700 hover:border-brand-300 hover:text-brand-600 cursor-pointer"
              >
                Xóa bộ lọc
              </Button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="hidden text-sm text-slate-500 dark:text-slate-300 lg:block">
              {isFetching ? "Đang đồng bộ..." : `${totalElements} buổi học`}
            </span>
            <Button
              variant="outline"
              onClick={() => setShowFilters((prev) => !prev)}
              className="rounded-lg"
            >
              <SlidersHorizontal className="mr-2 h-4 w-4" />
              Bộ lọc
              {activeFilterCount > 0 && (
                <span className="ml-2 rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-600">
                  {activeFilterCount}
                </span>
              )}
            </Button>
            {/* <Button
              variant="outline"
              onClick={() => exportSessions.mutate()}
              disabled={exportSessions.isPending}
              className="rounded-lg"
            >
              {exportSessions.isPending ? "Đang xuất..." : "Xuất Excel"}
            </Button> */}
            {onCreateSession && (
              <Button variant="primary" onClick={onCreateSession}>
                Tạo buổi học
              </Button>
            )}
          </div>
        </div>

        {showFilters && (
          <div className="space-y-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-inner dark:border-white/10 dark:bg-white/[0.02]">
            <div className="grid gap-4 lg:grid-cols-3">
              <div className="space-y-3 rounded-xl border border-gray-100 bg-gradient-to-br from-slate-50 via-white to-slate-100 p-4 shadow-sm dark:border-white/10 dark:bg-white/[0.03]">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-slate-700 dark:text-white">Khoảng thời gian</p>
                  <span className="text-xs uppercase tracking-wide text-slate-400">Từ · Đến</span>
                </div>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <label className="space-y-1 text-sm text-slate-600 dark:text-slate-200">
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-300">Từ ngày</span>
                    <BaseDatePicker
                      value={fromDate}
                      onChange={(value) => setFromDate(value)}
                      allowClear
                      size="middle"
                      className="h-10 w-full rounded-lg border border-slate-200 bg-white px-2 dark:border-white/10 dark:bg-white/[0.02]"
                    />
                  </label>
                  <label className="space-y-1 text-sm text-slate-600 dark:text-slate-200">
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-300">Đến ngày</span>
                    <BaseDatePicker
                      value={toDate}
                      onChange={(value) => setToDate(value)}
                      allowClear
                      size="middle"
                      className="h-10 w-full rounded-lg border border-slate-200 bg-white px-2 dark:border-white/10 dark:bg-white/[0.02]"
                    />
                  </label>
                </div>
              </div>

              <ParticipantSelector
                label="Gia sư"
                placeholder="Nhập ID hoặc email rồi nhấn Thêm"
                entry={tutorEntry}
                onEntryChange={setTutorEntry}
                onAdd={addTutorId}
                values={tutorIds}
                onToggle={toggleTutorId}
                options={tutorOptionsQuery.data?.content ?? []}
                loading={tutorOptionsQuery.isLoading}
                emptyLabel="Chưa có gia sư."
                buildLabel={(item) =>
                  `${[item.lastName, item.firstName].filter(Boolean).join(" ") || item.username || item.id} ${
                    item.email ? `· ${item.email}` : ""
                  }`
                }
              />

              <ParticipantSelector
                label="Học viên"
                placeholder="Nhập ID hoặc email rồi nhấn Thêm"
                entry={studentEntry}
                onEntryChange={setStudentEntry}
                onAdd={addStudentId}
                values={studentIds}
                onToggle={toggleStudentId}
                options={studentOptionsQuery.data?.content ?? []}
                loading={studentOptionsQuery.isLoading}
                emptyLabel="Chưa có học viên."
                buildLabel={(item) =>
                  `${[item.lastName, item.firstName].filter(Boolean).join(" ") || item.username || item.id} ${
                    item.email ? `· ${item.email}` : ""
                  }`
                }
              />
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <FilterBlock
                title="Trạng thái lịch"
                items={ADMIN_SESSION_STATUSES.map((status) => ({
                  value: status,
                  label: getSessionStatusLabel(status),
                  checked: statuses.includes(status),
                }))}
                onToggle={(value) => toggleStatus(value as SessionStatus)}
              />
              <FilterBlock
                title="Trạng thái thanh toán"
                items={(Object.keys(PAYMENT_META) as PaymentStatus[]).map((status) => ({
                  value: status,
                  label: PAYMENT_META[status].label,
                  checked: paymentStatuses.includes(status),
                }))}
                onToggle={(value) => togglePaymentStatus(value as PaymentStatus)}
              />
            </div>
          </div>
        )}

        <div className="rounded-xl border border-gray-100 bg-white shadow-sm dark:border-white/10 dark:bg-white/[0.02]">
          <div className="max-w-full overflow-x-auto">
            <Table className="min-w-[1024px] divide-y divide-gray-100 dark:divide-white/[0.08]">
              <TableHeader className="bg-slate-50 dark:bg-white/[0.02]">
                <TableRow>
                  <TableCell isHeader className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Mã / Môn học
                  </TableCell>
                  <TableCell isHeader className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Gia sư
                  </TableCell>
                  <TableCell isHeader className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Học viên
                  </TableCell>
                  <TableCell isHeader className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Thời gian
                  </TableCell>
                  <TableCell isHeader className="px-6 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Phí học
                  </TableCell>
                  {/* <TableCell isHeader className="px-6 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Chi trả gia sư
                  </TableCell> */}
                  <TableCell isHeader className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Trạng thái
                  </TableCell>
                  <TableCell isHeader className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Thanh toán
                  </TableCell>
                  <TableCell isHeader className="px-6 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Thao tác
                  </TableCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={9} className="px-6 py-6 text-center text-sm text-slate-500">
                      Đang tải danh sách buổi học...
                    </TableCell>
                  </TableRow>
                ) : isError ? (
                  <TableRow>
                    <TableCell colSpan={9} className="px-6 py-6 text-center text-sm text-error-500">
                      Không thể tải dữ liệu lịch học. Vui lòng thử lại sau.
                    </TableCell>
                  </TableRow>
                ) : sessions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="px-6 py-6 text-center text-sm text-slate-500">
                      Chưa có buổi học nào khớp với bộ lọc hiện tại.
                    </TableCell>
                  </TableRow>
                ) : (
                  sessions.map((session: SessionSummary) => (
                    <TableRow
                      key={session.id}
                      className="border-b border-gray-100 last:border-none hover:bg-slate-50 dark:border-white/10 dark:hover:bg-white/[0.04]"
                    >
                      <TableCell className="px-6 py-4 text-sm font-medium text-slate-700 dark:text-white">
                        <div className="flex flex-col">
                          <span>{session.name ?? "Buổi học"}</span>
                          <span className="text-xs text-slate-500 dark:text-slate-300">
                            {session.subjectName ?? "Chưa cập nhật"}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="px-6 py-4 text-sm text-slate-600 dark:text-slate-200">
                        <ParticipantCell participant={session.tutor} />
                      </TableCell>
                      <TableCell className="px-6 py-4 text-sm text-slate-600 dark:text-slate-200">
                        <ParticipantCell participant={session.student} />
                      </TableCell>
                      <TableCell className="px-6 py-4 text-sm text-slate-600 dark:text-slate-300">
                        <div className="flex flex-col">
                          <span>{formatDateTime(session.scheduledAt ?? session.date)}</span>
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            {session.durationMinutes ?? "—"} phút
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="px-6 py-4 text-right text-sm text-slate-600 dark:text-slate-300">
                        {formatCurrency(session.lessonFee ?? session.price)}
                      </TableCell>
                      {/* <TableCell className="px-6 py-4 text-right text-sm text-slate-600 dark:text-slate-300">
                        {formatCurrency(session.tutorFee)}
                      </TableCell> */}
                      <TableCell className="px-6 py-4">
                        <span
                          className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${getSessionStatusBadgeClass(
                            session.status,
                          )}`}
                        >
                          {getSessionStatusLabel(session.status)}
                        </span>
                      </TableCell>
                      <TableCell className="px-6 py-4">
                        {session.paymentStatus && PAYMENT_META[session.paymentStatus] ? (
                          <Badge variant="light" color={PAYMENT_META[session.paymentStatus].color}>
                            {PAYMENT_META[session.paymentStatus].label}
                          </Badge>
                        ) : (
                          <Badge variant="light" color="info">N/A</Badge>
                        )}
                      </TableCell>
                      <TableCell className="px-6 py-4 text-right">
                        <Button variant="outline" size="sm" onClick={() => onSelectSession(session.id)}>
                          Chi tiết
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
          <div className="flex flex-col gap-3 border-t border-gray-100 px-6 py-4 text-sm text-slate-500 dark:border-white/10 dark:text-slate-300 sm:flex-row sm:items-center sm:justify-between">
            <span>
              Hiển thị {sessions.length} / {totalElements} buổi học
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

const ParticipantCell = ({ participant }: { participant?: SessionParticipant }) => {
  if (!participant) {
    return <span className="text-xs text-slate-500 dark:text-slate-300">—</span>;
  }
  return (
    <div className="flex flex-col">
      <span>{participant.fullName}</span>
      <span className="text-xs text-slate-500 dark:text-slate-300">
        {participant.email ?? participant.phone ?? "—"}
      </span>
    </div>
  );
};

export default SessionTable;

type FilterBlockProps = {
  title: string;
  items: { value: string; label: string; checked: boolean }[];
  onToggle: (value: string) => void;
};

const FilterBlock = ({ title, items, onToggle }: FilterBlockProps) => (
  <div className="space-y-2">
    <p className="text-sm font-semibold text-slate-700 dark:text-white">{title}</p>
    <div className="max-h-36 space-y-2 overflow-y-auto rounded-lg border border-slate-100 bg-slate-50/60 p-3 shadow-inner dark:border-white/10 dark:bg-white/[0.02]">
      {items.length === 0 ? (
        <p className="text-xs text-slate-500">Không có lựa chọn.</p>
      ) : (
        items.map((item) => (
          <label key={item.value} className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
            <input
              type="checkbox"
              className="rounded border-slate-300 text-brand-500 focus:ring-brand-500"
              checked={item.checked}
              onChange={() => onToggle(item.value)}
            />
            {item.label}
          </label>
        ))
      )}
    </div>
  </div>
);

type ParticipantSelectorProps = {
  label: string;
  placeholder: string;
  entry: string;
  onEntryChange: (value: string) => void;
  onAdd: () => void;
  values: string[];
  onToggle: (value: string) => void;
  options: Array<{
    id: string;
    firstName?: string | null;
    lastName?: string | null;
    username?: string | null;
    email?: string | null;
  }>;
  loading?: boolean;
  emptyLabel?: string;
  buildLabel: (item: {
    id: string;
    firstName?: string | null;
    lastName?: string | null;
    username?: string | null;
    email?: string | null;
  }) => string;
};

const ParticipantSelector = ({
  label,
  placeholder,
  entry,
  onEntryChange,
  onAdd,
  values,
  onToggle,
  options,
  loading,
  emptyLabel = "Không có dữ liệu",
  buildLabel,
}: ParticipantSelectorProps) => (
  <div className="space-y-2">
    <p className="text-sm font-semibold text-slate-700 dark:text-white">{label}</p>
    <div className="flex gap-2">
      <input
        type="text"
        value={entry}
        onChange={(event) => onEntryChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            onAdd();
          }
        }}
        placeholder={placeholder}
        className="h-10 w-full rounded-lg border border-gray-200 px-3 text-sm text-slate-600 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200 dark:border-white/10 dark:bg-gray-900 dark:text-white"
      />
      <Button variant="outline" size="sm" onClick={onAdd} className="shrink-0 px-3">
        +
      </Button>
    </div>
    <div className="space-y-2">
      <div className="max-h-28 space-y-1 overflow-y-auto rounded-lg border border-slate-100 bg-slate-50/60 p-2 shadow-inner dark:border-white/10 dark:bg-white/[0.02]">
        {loading ? (
          <p className="text-xs text-slate-500">Đang tải...</p>
        ) : options.length === 0 ? (
          <p className="text-xs text-slate-500">{emptyLabel}</p>
        ) : (
          options.map((item) => (
            <label key={item.id} className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
              <input
                type="checkbox"
                className="rounded border-slate-300 text-brand-500 focus:ring-brand-500"
                checked={values.includes(item.id)}
                onChange={() => onToggle(item.id)}
              />
              {buildLabel(item)}
            </label>
          ))
        )}
      </div>
      {values.length > 0 && (
        <div className="flex flex-wrap gap-2 text-xs text-slate-600 dark:text-slate-300">
          {values.map((value) => (
            <span key={value} className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-1 text-brand-700 dark:bg-brand-500/10 dark:text-brand-200">
              {value}
              <button type="button" className="text-[11px] font-semibold" onClick={() => onToggle(value)}>
                ×
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  </div>
);
