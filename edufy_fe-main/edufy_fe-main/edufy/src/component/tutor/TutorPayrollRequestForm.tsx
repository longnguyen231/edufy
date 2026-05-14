"use client"

import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Loader2, Search } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/src/component/ui/Button"
import { Input } from "@/src/component/ui/Input"
import { Label } from "@/src/component/ui/Label"
import Textarea from "@/src/component/ui/Textarea"
import TutorMonthlyStatisticCard from "@/src/component/tutor/TutorMonthlyStatisticCard"
import bankService from "@/src/service/bank"
import payrollService from "@/src/service/payroll"
import type { BankInfo, TutorBankAccount } from "@/src/type/bank"

const currentDate = new Date()

const normalizeBankQuery = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")

const formatBankLabel = (bank: BankInfo) => `${bank.shortName || bank.name}`

const ACCOUNT_NAME_PATTERN = /^[\p{L} .'-]+$/u

const payrollRequestSchema = z.object({
  month: z.coerce
    .number({ invalid_type_error: "Tháng phải là số hợp lệ" })
    .int("Tháng phải là số nguyên")
    .min(1, "Tháng phải lớn hơn hoặc bằng 1")
    .max(12, "Tháng không được lớn hơn 12"),
  year: z.coerce
    .number({ invalid_type_error: "Năm phải là số hợp lệ" })
    .int("Năm phải là số nguyên")
    .min(2000, "Năm phải lớn hơn hoặc bằng 2000")
    .max(2100, "Năm không được vượt quá 2100"),
  tutorReason: z
    .string()
    .trim()
    .max(500, "Lý do nhận lương tối đa 500 ký tự")
    .optional(),
  accountName: z
    .string()
    .trim()
    .min(1, "Tên chủ tài khoản không được để trống")
    .min(2, "Tên chủ tài khoản phải từ 2 đến 100 ký tự")
    .max(100, "Tên chủ tài khoản phải từ 2 đến 100 ký tự")
    .regex(ACCOUNT_NAME_PATTERN, "Tên chủ tài khoản chỉ được chứa chữ, khoảng trắng và các ký tự . ' -"),
  accountNumber: z
    .string()
    .trim()
    .min(1, "Số tài khoản không được để trống")
    .regex(/^[0-9]{6,20}$/u, "Số tài khoản chỉ được chứa số và dài từ 6 đến 20 ký tự"),
})

type PayrollFormValues = z.infer<typeof payrollRequestSchema>

const defaultValues: PayrollFormValues = {
  month: currentDate.getMonth() + 1,
  year: currentDate.getFullYear(),
  tutorReason: "",
  accountName: "",
  accountNumber: "",
}

const payoutChecklist = [
  "Đã hoàn thành và xác nhận toàn bộ buổi dạy trong kỳ lương.",
  "Không có khiếu nại hoặc yêu cầu hoàn tiền đang chờ xử lý.",
  "Thông tin ngân hàng trùng khớp với giấy tờ đã cung cấp cho Edufy.",
]

const payoutTimeline = [
  { label: "Trước 17:00 Thứ 6", description: "Ưu tiên chuyển khoản trong vòng 1-2 ngày làm việc." },
  { label: "Sau 17:00 hoặc cuối tuần", description: "Được xử lý vào đầu tuần kế tiếp theo thứ tự yêu cầu." },
]

const TutorPayrollRequestForm = () => {
  const [banks, setBanks] = useState<BankInfo[]>([])
  const [isBanksLoading, setBanksLoading] = useState(false)
  const [bankError, setBankError] = useState<string | null>(null)
  const [selectedBank, setSelectedBank] = useState<BankInfo | null>(null)
  const [bankQuery, setBankQuery] = useState("")
  const [isSubmitting, setSubmitting] = useState(false)
  const [tutorBankAccount, setTutorBankAccount] = useState<TutorBankAccount | null>(null)
  const [hasPrefilledAccountFields, setHasPrefilledAccountFields] = useState(false)
  const [hasInitializedBankSelection, setHasInitializedBankSelection] = useState(false)

  const [bankSelectionError, setBankSelectionError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<PayrollFormValues>({
    defaultValues,
    resolver: zodResolver(payrollRequestSchema),
  })

  const watchedMonth = watch("month")
  const watchedYear = watch("year")
  const statisticMonth = typeof watchedMonth === "number" && Number.isFinite(watchedMonth) ? watchedMonth : undefined
  const statisticYear = typeof watchedYear === "number" && Number.isFinite(watchedYear) ? watchedYear : undefined

  useEffect(() => {
    const fetchBanks = async () => {
      setBanksLoading(true)
      setBankError(null)
      try {
        const response = await bankService.getBanks()
        setBanks(response)
      } catch (error) {
        const message = error instanceof Error ? error.message : "Không thể tải danh sách ngân hàng."
        setBankError(message)
      } finally {
        setBanksLoading(false)
      }
    }
    void fetchBanks()
  }, [])

  useEffect(() => {
    const fetchTutorBankAccount = async () => {
      try {
        const response = await bankService.getTutorPayrollBankAccount()
        setTutorBankAccount(response)
      } catch (error) {
        const message = error instanceof Error ? error.message : "Không thể tải thông tin tài khoản ngân hàng."
        toast.error(message)
      }
    }
    void fetchTutorBankAccount()
  }, [])

  useEffect(() => {
    if (!tutorBankAccount || hasPrefilledAccountFields) {
      return
    }
    setValue("accountName", tutorBankAccount.accountName.trim())
    setValue("accountNumber", tutorBankAccount.accountNumber.trim())
    setHasPrefilledAccountFields(true)
  }, [tutorBankAccount, hasPrefilledAccountFields, setValue])

  useEffect(() => {
    if (!tutorBankAccount || hasInitializedBankSelection || banks.length === 0) {
      return
    }
    const matchedBank = tutorBankAccount.bankBin
      ? banks.find((bank) => bank.acqId === tutorBankAccount.bankBin)
      : null
    if (matchedBank) {
      setSelectedBank(matchedBank)
      setBankQuery(formatBankLabel(matchedBank))
      setHasInitializedBankSelection(true)
      return
    }
    if (tutorBankAccount.bankName) {
      const fallbackBank: BankInfo = {
        name: tutorBankAccount.bankName,
        acqId: tutorBankAccount.bankBin ?? tutorBankAccount.bankName,
        shortName: tutorBankAccount.shortName ?? tutorBankAccount.bankName,
        logo: tutorBankAccount.logo ?? null,
      }
      setSelectedBank(fallbackBank)
      setBankQuery(tutorBankAccount.shortName ?? tutorBankAccount.bankName)
      setHasInitializedBankSelection(true)
    }
  }, [banks, tutorBankAccount, hasInitializedBankSelection])

  const filteredBanks = useMemo(() => {
    if (!bankQuery.trim()) {
      return banks.slice(0, 12)
    }
    const normalized = normalizeBankQuery(bankQuery)
    return banks.filter((bank) => {
      const target = normalizeBankQuery(`${bank.name} ${bank.shortName}`)
      return target.includes(normalized)
    })
  }, [bankQuery, banks])

  const onSubmit = async (values: PayrollFormValues) => {
    if (!selectedBank) {
      const message = "Tên ngân hàng không được để trống"
      setBankSelectionError(message)
      toast.error(message)
      return
    }
    setBankSelectionError(null)
    setSubmitting(true)
    try {
      const trimmedTutorReason = values.tutorReason?.trim() ?? ""
      await payrollService.createTutorPayrollRequest({
        month: Number(values.month),
        year: Number(values.year),
        tutorReason: trimmedTutorReason.length > 0 ? trimmedTutorReason : null,
        bankName: selectedBank.name,
        accountName: values.accountName.trim(),
        accountNumber: values.accountNumber.trim(),
        acqId: selectedBank.acqId,
        shortName: selectedBank.shortName ?? null,
        logo: selectedBank.logo ?? null,
      })
      toast.success("Đã gửi yêu cầu nhận lương.")
      reset(defaultValues)
      setSelectedBank(null)
      setBankQuery("")
      setBankSelectionError(null)
      setHasPrefilledAccountFields(false)
      setHasInitializedBankSelection(false)
    } catch (error) {
      const message = error instanceof Error ? error.message : "Không thể tạo đơn nhận lương."
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section
      id="payroll-request"
      className="container mx-auto max-w-6xl space-y-8 rounded-[32px] border border-orange-100 bg-white/95 p-8 shadow-[0_24px_64px_-32px_rgba(249,115,22,0.5)]"
    >
      <div className="space-y-2 text-center">
        <p className="text-xs uppercase tracking-[0.4em] text-orange-500">Đơn nhận lương</p>
        <h1 className="text-3xl font-black text-slate-900">Yêu cầu chuyển khoản kỳ lương</h1>
        <p className="text-sm text-slate-500">
          Điền đầy đủ thông tin tài khoản và lý do để đội ngũ kế toán xử lý nhanh chóng.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(320px,2fr)]">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label htmlFor="payroll-month">Tháng</Label>
              <Input id="payroll-month" type="number" min={1} max={12} {...register("month", { valueAsNumber: true })} />
              {errors.month ? <p className="text-xs text-rose-500">{errors.month.message}</p> : null}
          </div>
          <div>
            <Label htmlFor="payroll-year">Năm</Label>
            <Input id="payroll-year" type="number" min={2000} max={2100} {...register("year", { valueAsNumber: true })} />
            {errors.year ? <p className="text-xs text-rose-500">{errors.year.message}</p> : null}
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="payroll-reason">Lý do (không bắt buộc)</Label>
          <Textarea
            id="payroll-reason"
            rows={3}
            placeholder="Ví dụ: Tôi yêu cầu duyệt lương tháng 11."
            {...register("tutorReason")}
          />
          {errors.tutorReason ? <p className="text-xs text-rose-500">{errors.tutorReason.message}</p> : null}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="payroll-account-name">Chủ tài khoản</Label>
            <Input id="payroll-account-name" placeholder="Nguyen Van A" {...register("accountName")} />
            {errors.accountName ? <p className="text-xs text-rose-500">{errors.accountName.message}</p> : null}
          </div>
          <div>
            <Label htmlFor="payroll-account-number">Số tài khoản</Label>
            <Input id="payroll-account-number" placeholder="0123456789" {...register("accountNumber")} />
            {errors.accountNumber ? <p className="text-xs text-rose-500">{errors.accountNumber.message}</p> : null}
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-slate-50/60 p-4">
          <div className="flex items-center gap-3">
            <Search className="h-4 w-4 text-slate-500" />
            <Input
              value={bankQuery}
              onChange={(event) => setBankQuery(event.target.value)}
              placeholder="Tìm kiếm ngân hàng theo tên hoặc viết tắt"
              className="flex-1 border-0 bg-transparent focus-visible:ring-0"
            />
          </div>
          {bankError ? (
            <p className="mt-2 text-xs text-rose-500">{bankError}</p>
          ) : (
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {isBanksLoading
                ? Array.from({ length: 4 }).map((_, index) => (
                    <div key={index} className="h-16 rounded-2xl border border-slate-200 bg-white/80" />
                  ))
                : filteredBanks.map((bank) => {
                    const isSelected = selectedBank?.acqId === bank.acqId
                    return (
                      <button
                        type="button"
                        key={bank.acqId}
                        onClick={() => {
                          setSelectedBank(bank)
                          setBankSelectionError(null)
                        }}
                        className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-left transition ${isSelected ? "border-primary bg-primary/5 text-primary" : "border-slate-200 bg-white text-slate-700"}`}
                      >
                        {bank.logo ? (
                          <img src={bank.logo} alt={bank.shortName ?? bank.name} className="h-10 w-10 rounded-full border border-white object-cover" />
                        ) : (
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                            {bank.shortName?.[0] ?? bank.name[0]}
                          </div>
                        )}
                        <div>
                          <p className="text-sm font-semibold">{formatBankLabel(bank)}</p>
                          <p className="text-xs text-slate-500">{bank.name}</p>
                        </div>
                      </button>
                    )
                  })}
            </div>
          )}
          {selectedBank ? (
            <p className="mt-3 text-xs text-emerald-600">Ngân hàng đã chọn: {selectedBank.name}</p>
          ) : bankSelectionError ? (
            <p className="mt-3 text-xs text-rose-500">{bankSelectionError}</p>
          ) : null}
        </div>

        <Button type="submit" disabled={isSubmitting} className="w-full rounded-2xl bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer">
          {isSubmitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Đang gửi yêu cầu...
            </>
          ) : (
            <>Tạo đơn nhận lương</>
          )}
        </Button>
        </form>

        <TutorMonthlyStatisticCard month={statisticMonth} year={statisticYear} />
      </div>

      <section
        id="payroll-eligibility"
        className="rounded-[32px] border border-slate-100 bg-slate-50/70 p-6"
      >
        <div className="space-y-2 text-center">
          <p className="text-xs uppercase tracking-[0.35em] text-orange-500">Điều kiện thanh toán</p>
          <h2 className="text-2xl font-bold text-slate-900">Đảm bảo yêu cầu của bạn được duyệt nhanh</h2>
          <p className="text-sm text-slate-600">
            Hãy hoàn thiện các tiêu chí bên dưới trước khi gửi biểu mẫu để tránh bị từ chối hoặc kéo dài thời gian xử lý.
          </p>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="rounded-3xl border border-white bg-white/90 p-5">
            <h3 className="text-sm font-semibold text-slate-900">Danh sách cần kiểm tra</h3>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-600">
              {payoutChecklist.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-3xl border border-white bg-white/90 p-5">
            <h3 className="text-sm font-semibold text-slate-900">Dự kiến thời gian chuyển khoản</h3>
            <div className="mt-3 space-y-3">
              {payoutTimeline.map((stage) => (
                <div key={stage.label} className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
                  <p className="text-sm font-semibold text-slate-900">{stage.label}</p>
                  <p className="text-xs text-slate-600">{stage.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <p className="mt-4 text-sm text-slate-600">
          Bạn có thể theo dõi tiến độ chi tiết tại phần lịch sử lương trong <Link href="/tutor/payroll/list#payroll-history" className="font-semibold text-primary">Trung tâm lương</Link>.
        </p>
      </section>
    </section>
  )
}

export default TutorPayrollRequestForm
