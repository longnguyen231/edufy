"use client";

import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { useSelector } from "react-redux";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import Button from "@/src/component/admin/ui/button/Button";
import { Modal } from "@/src/component/admin/ui/modal";
import BaseDatePicker from "@/src/component/common/BaseDatePicker";
import { ChevronDown, Filter } from "lucide-react";
import { useContractDetail } from "@/src/hook/admin/useContracts";
import adminContractService from "@/src/service/admin/contract";
import tutorAdminService from "@/src/service/admin/tutor";
import useDebounce from "@/src/hook/useDebounce";
import dayjs from "dayjs";
import type { RootState } from "@/src/redux/store";
import type {
  AdminContractCreatePayload,
  AdminContractDetail,
  AdminContractRenewPayload,
  AdminContractUpdatePayload,
  ContractTemplateOption,
} from "@/src/type/admin/contract";
import type { AdminTutorSummary, TutorPageResult } from "@/src/type/admin/tutor";

const CONTRACT_TYPES = [
  { value: "TUTOR", label: "Gia sư" },
  { value: "SERVICE", label: "Dịch vụ" },
  { value: "OTHER", label: "Khác" },
];

const INITIAL_FORM_STATE = {
  title: "",
  contractTemplateId: "",
  contractType: CONTRACT_TYPES[0].value,
  tutorId: "",
  counterpartyId: "",
  startDate: "",
  endDate: "",
  effectiveDate: "",
  expiresAt: "",
  contractRate: "",
  paymentTerm: "",
  paymentAccount: "",
  adminNotes: "",
};

type FormState = typeof INITIAL_FORM_STATE;

type Mode = "create" | "renew" | "edit";

type Option = { value: string; label: string };

const FIELD_BASE =
  "w-full h-12 rounded-2xl border border-gray-200 bg-white px-4 text-sm text-slate-700 shadow-sm transition focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200 dark:border-white/10 dark:bg-gray-900 dark:text-white";
const INPUT_CLASSES = FIELD_BASE;
const SELECT_CLASSES = `${FIELD_BASE} appearance-none pr-10`;

interface ContractCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: Mode;
  baseContractId?: string | null;
  onCompleted?: (detail: AdminContractDetail) => void;
}

const ContractCreateModal = ({ isOpen, onClose, mode, baseContractId, onCompleted }: ContractCreateModalProps) => {
  const auth = useSelector((state: RootState) => state.auth);
  const currentAdminId = auth.user?.id ?? "";
  const [formState, setFormState] = useState<FormState>(INITIAL_FORM_STATE);
  const [signatureFile, setSignatureFile] = useState<File | null>(null);
  const queryClient = useQueryClient();
  const isRenewMode = mode === "renew";
  const isEditMode = mode === "edit";
  const [tutorSearch, setTutorSearch] = useState("");
  const debouncedTutorSearch = useDebounce(tutorSearch, 400);
type PickerDropdownProps = {
  label: string;
  options: Option[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  placeholder?: string;
  searchable?: boolean;
};

const PickerDropdown = ({
  label,
  options,
  value,
  onChange,
  disabled,
  placeholder,
  searchable = true,
}: PickerDropdownProps) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [search, setSearch] = useState("");
  const selectedLabel = options.find((option) => option.value === value)?.label ?? placeholder ?? label;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => !disabled && setOpen((prev) => !prev)}
        disabled={disabled}
        className="flex h-12 w-full items-center gap-2 rounded-2xl border border-slate-200 px-4 text-sm font-medium text-slate-600 shadow-sm transition hover:border-primary/60 hover:text-primary disabled:cursor-not-allowed disabled:opacity-60 bg-white"
      >
        <Filter className="h-4 w-4 text-slate-400" />
        <span className="truncate">{label}</span>
        <span className="flex-1 truncate text-sm font-semibold text-slate-900 text-right">{selectedLabel}</span>
        <ChevronDown className={`h-4 w-4 text-slate-400 transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="absolute z-[100001] mt-2 w-full min-w-[240px] rounded-2xl border border-slate-100 bg-white/95 p-2 text-left shadow-xl backdrop-blur">
          {searchable && (
            <div className="mb-2">
              <input
                autoFocus
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700 focus:border-primary focus:outline-none"
                placeholder="Tìm kiếm..."
              />
            </div>
          )}
          <div className="max-h-64 overflow-y-auto pr-1 space-y-1">
            {options
              .filter((option) => option.label.toLowerCase().includes(search.toLowerCase()))
              .map((option) => {
                const active = option.value === value;
                return (
                  <button
                    type="button"
                    key={option.value}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm transition ${
                      active ? "bg-primary/10 text-primary" : "text-slate-700 hover:bg-slate-50"
                    }`}
                    onClick={() => {
                      onChange(option.value);
                      setOpen(false);
                      setSearch("");
                    }}
                  >
                    <span className="truncate">{option.label}</span>
                    {active && <span className="text-xs font-semibold text-primary">Đang dùng</span>}
                  </button>
                );
              })}
            {options.filter((option) => option.label.toLowerCase().includes(search.toLowerCase())).length === 0 && (
              <div className="px-3 py-2 text-sm text-slate-500">Không có lựa chọn.</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const datePickerProps = {
  format: "DD/MM/YYYY",
  inputReadOnly: false,
  allowClear: false,
  getPopupContainer: (trigger: HTMLElement | null) =>
    (trigger?.closest(".modal") as HTMLElement) ?? document.body,
  popupStyle: { zIndex: 100000 },
};

  const templateQuery = useQuery<ContractTemplateOption[]>({
    queryKey: ["admin-contracts", "templates"],
    queryFn: () => adminContractService.listTemplates(),
    enabled: isOpen,
    staleTime: 300_000,
  });

  const tutorOptionsQuery = useQuery<TutorPageResult<AdminTutorSummary>>({
    queryKey: ["admin-contracts", "tutor-options", debouncedTutorSearch],
    queryFn: () =>
      tutorAdminService.searchTutors({
        search: debouncedTutorSearch || undefined,
        size: 20,
      }),
    enabled: isOpen,
    staleTime: 60_000,
  });

  const templateOptions: Option[] = useMemo(() => {
    const options = (templateQuery.data ?? []).map((template) => ({
      value: template.id,
      label: template.title,
    }));
    if (formState.contractTemplateId && !options.some((option) => option.value === formState.contractTemplateId)) {
      options.push({
        value: formState.contractTemplateId,
        label: `Mẫu #${formState.contractTemplateId}`,
      });
    }
    return options;
  }, [formState.contractTemplateId, templateQuery.data]);

  const tutorOptions: Option[] = useMemo(() => {
    const options =
      tutorOptionsQuery.data?.content.map((tutor) => {
        const fullName = [tutor.lastName, tutor.firstName].filter(Boolean).join(" ").trim();
        const emailPart = tutor.email ? ` · ${tutor.email}` : "";
        const usernamePart = tutor.username ? ` (${tutor.username})` : "";
        const label = `${fullName || tutor.id}${usernamePart}${emailPart}`;
        return { value: tutor.id, label };
      }) ?? [];
    if (formState.tutorId && !options.some((option) => option.value === formState.tutorId)) {
      options.push({ value: formState.tutorId, label: `Gia sư #${formState.tutorId}` });
    }
    return options;
  }, [formState.tutorId, tutorOptionsQuery.data?.content]);

  const counterpartyOptions: Option[] = useMemo(() => [], []);

  const baseContractQuery = useContractDetail(
    (isRenewMode || isEditMode) && baseContractId ? baseContractId : undefined,
  );
  const baseContract = baseContractQuery.data ?? null;
  const isLoadingBase = (isRenewMode || isEditMode) && baseContractId ? baseContractQuery.isLoading : false;

  const createMutation = useMutation({
    mutationFn: (payload: AdminContractCreatePayload) => adminContractService.createContract(payload),
    onSuccess: async (detail) => {
      toast.success("Tạo hợp đồng mới thành công");
      if (signatureFile) {
        try {
          await adminContractService.signWithSignature(detail.id, signatureFile, "PARTY_B_TUTOR");
          toast.success("Đã ghép chữ ký vào hợp đồng.");
        } catch (error) {
          toast.error(resolveErrorMessage(error));
        }
      }
      await invalidateContractCaches(detail.id);
      onCompleted?.(detail);
      handleClose(true);
    },
    onError: handleError,
  });

  const renewMutation = useMutation({
    mutationFn: ({ contractId, payload }: { contractId: string; payload: AdminContractRenewPayload }) =>
      adminContractService.renewContract(contractId, payload),
    onSuccess: async (detail) => {
      toast.success("Đã tạo hợp đồng tái ký");
      await invalidateContractCaches();
      onCompleted?.(detail);
      handleClose(true);
    },
    onError: handleError,
  });

  const updateMutation = useMutation({
    mutationFn: ({ contractId, payload }: { contractId: string; payload: AdminContractUpdatePayload }) =>
      adminContractService.updateContract(contractId, payload),
    onSuccess: async (detail) => {
      toast.success("Đã cập nhật hợp đồng");
      await invalidateContractCaches(detail.id);
      onCompleted?.(detail);
      handleClose(true);
    },
    onError: handleError,
  });

  const invalidateContractCaches = async (contractId?: string) => {
    const tasks: Array<Promise<unknown>> = [];
    tasks.push(queryClient.invalidateQueries({ queryKey: ["admin-contracts"] }));
    if (contractId) {
      tasks.push(
        queryClient.invalidateQueries({ queryKey: ["admin-contracts", "detail", contractId] }),
        queryClient.invalidateQueries({ queryKey: ["admin-contracts", "versions", contractId] }),
        queryClient.invalidateQueries({ queryKey: ["admin-contracts", "timeline", contractId] }),
        queryClient.invalidateQueries({ queryKey: ["admin-contracts", "history", contractId] }),
      );
    }
    await Promise.all(tasks);
  };

  function handleError(error: unknown) {
    const message = resolveErrorMessage(error);
    const messages = splitValidationMessages(message);
    messages.forEach((msg) => toast.error(msg));
  }

  const isSubmitting = createMutation.isPending || renewMutation.isPending || updateMutation.isPending;

  const handleClose = (force = false) => {
    if (isSubmitting && !force) {
      return;
    }
    setFormState(INITIAL_FORM_STATE);
    setSignatureFile(null);
    createMutation.reset();
    renewMutation.reset();
    updateMutation.reset();
    onClose();
  };

  useEffect(() => {
    if (!isOpen) {
      setFormState(INITIAL_FORM_STATE);
      setSignatureFile(null);
      createMutation.reset();
      renewMutation.reset();
      updateMutation.reset();
      setTutorSearch("");
    }
    // only depend on isOpen to avoid re-running every render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !baseContract || (!isRenewMode && !isEditMode)) {
      return;
    }
    if (isRenewMode) {
      setFormState((prev) => ({
        ...prev,
        title: `${baseContract.title ?? ""} - Tái ký`,
        contractTemplateId: baseContract.contractTemplateId ?? "",
        contractType: baseContract.contractType ?? CONTRACT_TYPES[0].value,
        tutorId: baseContract.tutorId ?? "",
        counterpartyId: baseContract.counterpartyId ?? "",
        contractRate: formatNumberInput(baseContract.contractRate),
        paymentTerm: baseContract.paymentTerm ?? "",
        paymentAccount: baseContract.paymentAccount ?? "",
        adminNotes: "",
        ...buildRenewWindow(baseContract),
      }));
      return;
    }

    setFormState({
      title: baseContract.title ?? "",
      contractTemplateId: baseContract.contractTemplateId ?? "",
      contractType: baseContract.contractType ?? CONTRACT_TYPES[0].value,
      tutorId: baseContract.tutorId ?? "",
      counterpartyId: currentAdminId,
      startDate: formatInputDate(baseContract.startDate ? new Date(baseContract.startDate) : null),
      endDate: formatInputDate(baseContract.endDate ? new Date(baseContract.endDate) : null),
      effectiveDate: formatInputDate(baseContract.effectiveDate ? new Date(baseContract.effectiveDate) : null),
      expiresAt: formatInputDate(baseContract.expiresAt ? new Date(baseContract.expiresAt) : null),
      contractRate: formatNumberInput(baseContract.contractRate),
      paymentTerm: baseContract.paymentTerm ?? "",
      paymentAccount: baseContract.paymentAccount ?? "",
      adminNotes: baseContract.adminNotes ?? "",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, isRenewMode, isEditMode, baseContract?.id]);

  useEffect(() => {
    if (currentAdminId) {
      setFormState((prev) => ({ ...prev, counterpartyId: currentAdminId }));
    }
  }, [currentAdminId]);

  const handleChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = event.target;
    setFormState((prev) => ({ ...prev, [name]: value }));
  };

  const handleDateChange = (name: keyof FormState, value: string) => {
    const normalized = formatDateInput(value);
    setFormState((prev) => ({ ...prev, [name]: normalized }));
  };

  const handleRateChange = (value: string) => {
    const digits = value.replace(/[^\d]/g, "");
    const formatted = digits ? new Intl.NumberFormat("vi-VN").format(Number(digits)) : "";
    setFormState((prev) => ({ ...prev, contractRate: formatted }));
  };

const disabledForRenew = (field: keyof FormState) =>
  (isRenewMode && ["contractTemplateId", "contractType", "tutorId"].includes(field)) ||
  (isEditMode && ["contractTemplateId", "tutorId"].includes(field));

  const readyForSubmit = (!isRenewMode && !isEditMode) || Boolean(baseContractId);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!readyForSubmit) {
      toast.error("Vui lòng chọn hợp đồng cần xử lý trước.");
      return;
    }

    const validationResult = validateForm(formState);
    if (!validationResult.valid) {
      toast.error(validationResult.message);
      return;
    }

    const payloadDates = {
      startDate: toIsoString(formState.startDate),
      endDate: toIsoString(formState.endDate),
      effectiveDate: toIsoString(formState.effectiveDate),
      expiresAt: toIsoString(formState.expiresAt),
    };

    if (!payloadDates.startDate || !payloadDates.endDate || !payloadDates.effectiveDate || !payloadDates.expiresAt) {
      toast.error("Vui lòng nhập đầy đủ thời gian hiệu lực và hết hạn.");
      return;
    }

    if (new Date(payloadDates.endDate) < new Date(payloadDates.startDate)) {
      toast.error("Ngày kết thúc phải sau ngày bắt đầu.");
      return;
    }

    if (new Date(payloadDates.expiresAt) < new Date(payloadDates.effectiveDate)) {
      toast.error("Ngày hết hạn phải sau ngày hiệu lực.");
      return;
    }

    const numericRate = parseCurrency(formState.contractRate);
    if (Number.isNaN(numericRate) || numericRate < 0) {
      toast.error("Đơn giá không hợp lệ.");
      return;
    }

    if (isRenewMode && baseContractId) {
      const renewPayload: AdminContractRenewPayload = {
        ...payloadDates,
        contractRate: formState.contractRate.trim() ? numericRate : undefined,
        paymentTerm: formState.paymentTerm.trim() || undefined,
        paymentAccount: formState.paymentAccount.trim() || undefined,
        titleOverride: formState.title.trim() || undefined,
        contractTypeOverride: formState.contractType,
        counterpartyOverride: currentAdminId ?? null,
        contractTemplateOverride: formState.contractTemplateId.trim() || null,
        adminNotes: formState.adminNotes.trim() || undefined,
      };
      renewMutation.mutate({ contractId: baseContractId, payload: renewPayload });
      return;
    }

    if (isEditMode && baseContractId) {
      const updatePayload: AdminContractUpdatePayload = {
        title: formState.title.trim(),
        counterpartyId: currentAdminId ?? "",
        contractRate: numericRate,
        paymentTerm: formState.paymentTerm.trim(),
        paymentAccount: formState.paymentAccount.trim(),
        startDate: payloadDates.startDate,
        endDate: payloadDates.endDate,
        effectiveDate: payloadDates.effectiveDate,
        expiresAt: payloadDates.expiresAt || null,
        adminNotes: formState.adminNotes.trim() || undefined,
      };
      updateMutation.mutate({ contractId: baseContractId, payload: updatePayload });
      return;
    }

    const createPayload: AdminContractCreatePayload = {
      title: formState.title.trim(),
      contractTemplateId: formState.contractTemplateId.trim() || undefined,
      tutorId: formState.tutorId.trim(),
      contractType: formState.contractType,
      counterpartyId: currentAdminId ?? "",
      startDate: payloadDates.startDate,
      endDate: payloadDates.endDate,
      effectiveDate: payloadDates.effectiveDate,
      expiresAt: payloadDates.expiresAt,
      contractRate: numericRate,
      paymentTerm: formState.paymentTerm.trim(),
      paymentAccount: formState.paymentAccount.trim(),
      adminNotes: formState.adminNotes.trim() || undefined,
    };
    createMutation.mutate(createPayload);
  };

  const titleText = isRenewMode ? "Tái ký hợp đồng" : isEditMode ? "Chỉnh sửa hợp đồng" : "Tạo hợp đồng mới";
  const subtitle = isRenewMode
    ? baseContract && baseContract.code
      ? `Gia hạn từ hợp đồng #${baseContract.code}.`
      : "Chọn hợp đồng gần hết hạn để tái ký."
    : isEditMode
      ? "Cập nhật thông tin cơ bản của hợp đồng."
      : "Hợp đồng mới sẽ ở trạng thái nháp để bạn bổ sung nội dung và gửi duyệt.";

  const actionLabel = isRenewMode
    ? isSubmitting
      ? "Đang tái ký..."
      : "Tái ký"
    : isEditMode
      ? isSubmitting
        ? "Đang lưu..."
        : "Lưu thay đổi"
      : isSubmitting
        ? "Đang tạo..."
        : "Tạo hợp đồng";

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      className="mx-auto w-full max-w-4xl overflow-hidden rounded-3xl bg-white shadow-2xl dark:bg-gray-900"
    >
      <form onSubmit={handleSubmit} className="flex flex-col">
        <div className="space-y-3 border-b border-gray-100 px-6 py-6 dark:border-white/10 sm:px-10 sm:py-8">
          <p className="text-sm font-semibold uppercase tracking-wide text-brand-500">Hợp đồng</p>
          <h2 className="text-2xl font-semibold text-slate-900 dark:text-white">{titleText}</h2>
          <p className="text-sm text-slate-500 dark:text-slate-300">{subtitle}</p>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6 dark:bg-gray-900 sm:px-10">
          <div className="space-y-6">
            {isRenewMode && !baseContractId && (
              <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-700">
                Chọn hợp đồng cần tái ký trong danh sách trước khi mở biểu mẫu.
              </p>
            )}

            <section className="grid gap-5 md:grid-cols-2">
              <Field label="Tiêu đề *">
                <input
                  name="title"
                  value={formState.title}
                  onChange={handleChange}
                  className={INPUT_CLASSES}
                  placeholder="Ví dụ: Hợp đồng gia sư Toán 12"
                />
              </Field>
              <Field label="Loại hợp đồng">
                <select
                  name="contractType"
                  value={formState.contractType}
                  onChange={handleChange}
                  disabled={disabledForRenew("contractType")}
                  className={SELECT_CLASSES}
                >
                  {CONTRACT_TYPES.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Mẫu hợp đồng (tuỳ chọn)">
                <PickerDropdown
                  label=""
                  placeholder="Chọn mẫu hợp đồng"
                  value={formState.contractTemplateId}
                  onChange={(value) => setFormState((prev) => ({ ...prev, contractTemplateId: value }))}
                  options={templateOptions}
                  disabled={disabledForRenew("contractTemplateId") || templateQuery.isLoading}
                  searchable
                />
                <p className="mt-2 text-xs text-slate-500">
                  {templateQuery.isLoading
                    ? "Đang tải danh sách mẫu..."
                    : templateQuery.isError
                      ? "Không thể tải danh sách mẫu. Vui lòng thử lại."
                      : `Có ${templateOptions.length} mẫu khả dụng.`}
                </p>
              </Field>
              <Field label="Gia sư *">
                <div className="space-y-2">
                  <PickerDropdown
                    label=""
                    placeholder="Chọn gia sư"
                    value={formState.tutorId}
                    onChange={(value) => setFormState((prev) => ({ ...prev, tutorId: value }))}
                    options={tutorOptions}
                    disabled={disabledForRenew("tutorId")}
                    searchable
                  />
                  <p className="text-xs text-slate-500">
                    {tutorOptionsQuery.isFetching
                      ? "Đang tìm gia sư..."
                      : tutorOptionsQuery.isError
                        ? "Không thể tải danh sách gia sư."
                        : `Có ${tutorOptions.length} lựa chọn hiển thị.`}
                  </p>
                </div>
              </Field>
              <Field label="Đối tác">
                <div className="rounded-2xl border border-gray-100 bg-gray-50 p-4 text-sm text-slate-600 dark:border-white/10 dark:bg-white/[0.02] dark:text-slate-200">
                  Edufy (cố định)
                </div>
              </Field>
              <Field label="Đơn giá *">
                <input
                  name="contractRate"
                  value={formState.contractRate}
                  onChange={(event) => handleRateChange(event.target.value)}
                  className={INPUT_CLASSES}
                  placeholder="1.000.000"
                />
              </Field>
              <Field label="Điều khoản thanh toán *">
                <input
                  name="paymentTerm"
                  value={formState.paymentTerm}
                  onChange={handleChange}
                  className={INPUT_CLASSES}
                  placeholder="Ngày thanh toán, chu kỳ..."
                />
              </Field>
              <Field label="Tài khoản nhận tiền *">
                <input
                  name="paymentAccount"
                  value={formState.paymentAccount}
                  onChange={handleChange}
                  className={INPUT_CLASSES}
                  placeholder="Số tài khoản / phương thức"
                />
              </Field>
            </section>

            <section className="grid gap-5 md:grid-cols-2">
              <Field label="Ngày bắt đầu *">
                <BaseDatePicker
                  value={formState.startDate ? dayjs(formState.startDate, "DD/MM/YYYY") : null}
                  onChange={(value) => handleDateChange("startDate", value?.format("DD/MM/YYYY") ?? "")}
                  className="w-full [&_.ant-picker]:w-full [&_.ant-picker]:h-12 [&_.ant-picker]:rounded-2xl [&_.ant-picker]:border-gray-200 [&_.ant-picker]:px-3 [&_.ant-picker-input>input]:text-sm"
                  {...datePickerProps}
                />
              </Field>
              <Field label="Ngày kết thúc *">
                <BaseDatePicker
                  value={formState.endDate ? dayjs(formState.endDate, "DD/MM/YYYY") : null}
                  onChange={(value) => handleDateChange("endDate", value?.format("DD/MM/YYYY") ?? "")}
                  className="w-full [&_.ant-picker]:w-full [&_.ant-picker]:h-12 [&_.ant-picker]:rounded-2xl [&_.ant-picker]:border-gray-200 [&_.ant-picker]:px-3 [&_.ant-picker-input>input]:text-sm"
                  {...datePickerProps}
                />
              </Field>
              <Field label="Ngày hiệu lực *">
                <BaseDatePicker
                  value={formState.effectiveDate ? dayjs(formState.effectiveDate, "DD/MM/YYYY") : null}
                  onChange={(value) => handleDateChange("effectiveDate", value?.format("DD/MM/YYYY") ?? "")}
                  className="w-full [&_.ant-picker]:w-full [&_.ant-picker]:h-12 [&_.ant-picker]:rounded-2xl [&_.ant-picker]:border-gray-200 [&_.ant-picker]:px-3 [&_.ant-picker-input>input]:text-sm"
                  {...datePickerProps}
                />
              </Field>
              <Field label="Ngày hết hạn *">
                <BaseDatePicker
                  value={formState.expiresAt ? dayjs(formState.expiresAt, "DD/MM/YYYY") : null}
                  onChange={(value) => handleDateChange("expiresAt", value?.format("DD/MM/YYYY") ?? "")}
                  className="w-full [&_.ant-picker]:w-full [&_.ant-picker]:h-12 [&_.ant-picker]:rounded-2xl [&_.ant-picker]:border-gray-200 [&_.ant-picker]:px-3 [&_.ant-picker-input>input]:text-sm"
                  {...datePickerProps}
                />
              </Field>
            </section>

          <section className="space-y-2">
            <label className="text-sm font-medium text-slate-600 dark:text-slate-200">Ghi chú cho admin</label>
            <textarea
              name="adminNotes"
              value={formState.adminNotes}
              onChange={handleChange}
              className={`${INPUT_CLASSES} min-h-[120px] resize-none`}
              placeholder="Nhập nội dung cần lưu ý khi xử lý hợp đồng này..."
            />
          </section>

          {!isRenewMode && !isEditMode && (
            <section className="space-y-2">
              <label className="text-sm font-medium text-slate-600 dark:text-slate-200">
                Chữ ký ứng viên (tuỳ chọn, ảnh)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(event) => setSignatureFile(event.target.files?.[0] ?? null)}
                className="text-sm text-slate-600 file:mr-3 file:rounded-xl file:border-0 file:bg-brand-50 file:px-4 file:py-2 file:text-brand-600 hover:file:bg-brand-100"
              />
              <p className="text-xs text-slate-500">
                Nếu tải lên, hợp đồng sẽ tự ghép chữ ký ứng viên sau khi tạo.
              </p>
            </section>
          )}
        </div>
      </div>

        <div className="flex flex-col gap-3 border-t border-gray-100 px-6 py-5 dark:border-white/10 sm:flex-row sm:justify-end sm:space-x-3 sm:px-10">
          <Button variant="outline" type="button" onClick={() => handleClose()} disabled={isSubmitting}>
            Huỷ
          </Button>
          <Button
            type="submit"
            disabled={
              isSubmitting || ((isRenewMode || isEditMode) && (!baseContractId || isLoadingBase))
            }
          >
            {isLoadingBase ? "Đang tải..." : actionLabel}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

const Field = ({ label, children }: { label: string; children: ReactNode }) => {
  const required = label.trim().endsWith("*");
  const cleanLabel = required ? label.replace("*", "").trim() : label;
  return (
    <div className="space-y-2">
      <label className="flex items-center gap-1 text-sm font-semibold text-slate-600 dark:text-slate-200">
        <span>{cleanLabel}</span>
        {required && <span className="text-error-500">*</span>}
      </label>
      {children}
    </div>
  );
};

const formatNumberInput = (value: string | number | null | undefined) => {
  if (value === null || value === undefined) {
    return "";
  }
  const numeric = typeof value === "number" ? value : Number(String(value).replace(/[^\d]/g, ""));
  if (Number.isNaN(numeric)) return "";
  return new Intl.NumberFormat("vi-VN").format(numeric);
};

const parseCurrency = (value: string) => {
  if (!value) return NaN;
  const digits = value.replace(/[^\d]/g, "");
  return digits ? Number(digits) : NaN;
};

const formatDateInput = (raw: string) => {
  const cleaned = raw.replace(/[^\d/]/g, "");
  const parts = cleaned.split("/").filter(Boolean);
  const pad = (v: string) => v.padStart(2, "0");
  if (parts.length === 0) return cleaned;
  const [d = "", m = "", y = ""] = parts;
  const day = d ? pad(d.slice(0, 2)) : "";
  const month = m ? pad(m.slice(0, 2)) : "";
  const year = y ? y.slice(0, 4) : "";
  return [day, month, year].filter(Boolean).join("/");
};

const toIsoString = (value: string) => {
  if (!value) {
    return "";
  }
  const parts = value.split("/");
  if (parts.length !== 3) return "";
  const [day, month, year] = parts.map((part) => Number(part));
  if (!day || !month || !year) return "";
  const date = new Date(Date.UTC(year, month - 1, day, 0, 0, 0));
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return date.toISOString();
};

const buildRenewWindow = (contract: AdminContractDetail) => {
  const baseEnd = contract.endDate ? new Date(contract.endDate) : null;
  const baseStart = contract.startDate ? new Date(contract.startDate) : null;
  const duration = baseStart && baseEnd ? baseEnd.getTime() - baseStart.getTime() : 0;
  const nextStartSource = contract.expiresAt ?? contract.endDate ?? contract.effectiveDate;
  const nextStart = nextStartSource ? addDays(new Date(nextStartSource), 1) : null;
  const nextEnd = nextStart ? new Date(nextStart.getTime() + Math.max(duration, 0)) : nextStart;
  return {
    startDate: formatInputDate(nextStart),
    endDate: formatInputDate(nextEnd),
    effectiveDate: formatInputDate(nextStart),
    expiresAt: formatInputDate(nextEnd),
  } satisfies Partial<FormState>;
};

const addDays = (date: Date, days: number) => {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
};

const formatInputDate = (date: Date | null) => {
  if (!date || Number.isNaN(date.getTime())) {
    return "";
  }
  const pad = (num: number) => num.toString().padStart(2, "0");
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
};

const validateForm = (state: FormState) => {
  if (!state.title.trim()) {
    return { valid: false, message: "Tiêu đề không được bỏ trống." };
  }
  // counterpartyId được gán từ admin hiện tại; không chặn nếu chưa kịp set để tránh toast thừa
  const required = [
    state.tutorId.trim(),
    state.paymentTerm.trim(),
    state.paymentAccount.trim(),
    state.startDate.trim(),
    state.endDate.trim(),
    state.effectiveDate.trim(),
    state.expiresAt.trim(),
  ];
  if (required.some((value) => !value)) {
    return { valid: false, message: "Vui lòng điền đầy đủ các trường bắt buộc." };
  }
  return { valid: true, message: "" };
};

const resolveErrorMessage = (error: unknown): string => {
  const responsePayload = (error as any)?.response?.data;
  if (responsePayload?.message && typeof responsePayload.message === "string") {
    return responsePayload.message;
  }
  if (typeof (error as any)?.message === "string") {
    return (error as any).message;
  }
  return "Không thể lưu hợp đồng. Vui lòng thử lại.";
};

const splitValidationMessages = (message: string): string[] => {
  if (!message) return ["Không thể lưu hợp đồng. Vui lòng thử lại."];
  // Nếu message chứa nhiều lỗi ngăn cách bởi dấu phẩy, tách ra thành nhiều toast
  const parts = message.split(",").map((item) => item.trim()).filter(Boolean);
  return parts.length > 1 ? parts : [message];
};

export default ContractCreateModal;
