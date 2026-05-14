"use client"

import { useEffect, useMemo, useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Loader2, RefreshCcw, Search, Shield } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/src/component/ui/Button"
import { Input } from "@/src/component/ui/Input"
import { Label } from "@/src/component/ui/Label"
import bankService from "@/src/service/bank"
import type { BankInfo, StudentBankAccount, UpsertBankAccountPayload } from "@/src/type/bank"

const normalizeBankQuery = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")

const formatBankLabel = (bank: BankInfo) => bank.shortName || bank.name

const ACCOUNT_NAME_PATTERN = /^[\p{L} .'-]+$/u

const studentBankSchema = z.object({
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

interface StudentBankAccountCardProps {
  disabled?: boolean
}

type StudentBankFormValues = z.infer<typeof studentBankSchema>

const defaultValues: StudentBankFormValues = {
  accountName: "",
  accountNumber: "",
}

const StudentBankAccountCard = ({ disabled = false }: StudentBankAccountCardProps) => {
  const [banks, setBanks] = useState<BankInfo[]>([])
  const [isBanksLoading, setBanksLoading] = useState(false)
  const [bankDirectoryError, setBankDirectoryError] = useState<string | null>(null)
  const [bankReloadKey, setBankReloadKey] = useState(0)

  const [bankAccount, setBankAccount] = useState<StudentBankAccount | null>(null)
  const [accountError, setAccountError] = useState<string | null>(null)
  const [isAccountLoading, setAccountLoading] = useState(false)
  const [accountReloadKey, setAccountReloadKey] = useState(0)

  const [selectedBank, setSelectedBank] = useState<BankInfo | null>(null)
  const [bankQuery, setBankQuery] = useState("")
  const [bankSelectionError, setBankSelectionError] = useState<string | null>(null)
  const [isSubmitting, setSubmitting] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<StudentBankFormValues>({
    defaultValues,
    resolver: zodResolver(studentBankSchema),
  })

  useEffect(() => {
    if (disabled) {
      setBanks([])
      setSelectedBank(null)
      setBankQuery("")
      return
    }
    let isMounted = true
    const fetchBanks = async () => {
      setBanksLoading(true)
      setBankDirectoryError(null)
      try {
        const response = await bankService.getBanks()
        if (isMounted) {
          setBanks(response)
        }
      } catch (error) {
        if (isMounted) {
          const message = error instanceof Error ? error.message : "Không thể tải danh sách ngân hàng."
          setBankDirectoryError(message)
        }
      } finally {
        if (isMounted) {
          setBanksLoading(false)
        }
      }
    }
    void fetchBanks()
    return () => {
      isMounted = false
    }
  }, [disabled, bankReloadKey])

  useEffect(() => {
    if (disabled) {
      reset(defaultValues)
      setBankAccount(null)
      setAccountError(null)
      setAccountLoading(false)
      return
    }
    let isMounted = true
    const fetchAccount = async () => {
      setAccountLoading(true)
      setAccountError(null)
      try {
        const result = await bankService.getStudentBankAccount()
        if (!isMounted) {
          return
        }
        setBankAccount(result)
        if (result) {
          reset({
            accountName: result.accountName,
            accountNumber: result.accountNumber,
          })
          if (result.bankName) {
            setBankQuery(result.shortName ?? result.bankName)
          }
        } else {
          reset(defaultValues)
          setBankQuery("")
          setSelectedBank(null)
        }
      } catch (error) {
        if (isMounted) {
          const message =
            error instanceof Error ? error.message : "Không thể tải thông tin tài khoản ngân hàng."
          setAccountError(message)
        }
      } finally {
        if (isMounted) {
          setAccountLoading(false)
        }
      }
    }
    void fetchAccount()
    return () => {
      isMounted = false
    }
  }, [disabled, reset, accountReloadKey])

  useEffect(() => {
    if (disabled || !bankAccount || !bankAccount.bankName) {
      return
    }
    const fallbackBank: BankInfo = {
      name: bankAccount.bankName,
      acqId: bankAccount.bankBin ?? bankAccount.bankName,
      shortName: bankAccount.shortName ?? null,
      logo: bankAccount.logo ?? null,
    }
    if (!banks.length || !bankAccount.bankBin) {
      setSelectedBank(fallbackBank)
      setBankQuery(bankAccount.shortName ?? bankAccount.bankName)
      return
    }
    const matched = banks.find((bank) => bank.acqId === bankAccount.bankBin)
    if (matched) {
      setSelectedBank(matched)
      setBankQuery(formatBankLabel(matched))
    } else {
      setSelectedBank(fallbackBank)
      setBankQuery(bankAccount.shortName ?? bankAccount.bankName)
    }
  }, [banks, bankAccount, disabled])

  const filteredBanks = useMemo(() => {
    if (!bankQuery.trim()) {
      return banks.slice(0, 12)
    }
    const normalized = normalizeBankQuery(bankQuery)
    return banks.filter((bank) => {
      const target = normalizeBankQuery(`${bank.name} ${bank.shortName ?? ""}`)
      return target.includes(normalized)
    })
  }, [bankQuery, banks])

  const handleReloadAccount = () => {
    setAccountReloadKey((prev) => prev + 1)
  }

  const handleReloadBanks = () => {
    setBankReloadKey((prev) => prev + 1)
  }

  const onSubmit = async (values: StudentBankFormValues) => {
    if (disabled) {
      return
    }
    if (!selectedBank) {
      const message = "Bạn cần chọn ngân hàng để lưu thông tin"
      setBankSelectionError(message)
      toast.error(message)
      return
    }
    setBankSelectionError(null)
    setSubmitting(true)
    const payload: UpsertBankAccountPayload = {
      bankName: selectedBank.name,
      accountName: values.accountName.trim(),
      accountNumber: values.accountNumber.trim(),
      bankBin: selectedBank.acqId,
      shortName: selectedBank.shortName ?? null,
      logo: selectedBank.logo ?? null,
    }
    try {
      await bankService.updateStudentBankAccount(payload)
      const normalizedAccount: StudentBankAccount = {
        bankName: payload.bankName,
        accountName: payload.accountName,
        accountNumber: payload.accountNumber,
        bankBin: payload.bankBin ?? null,
        shortName: payload.shortName ?? null,
        logo: payload.logo ?? null,
      }
      setBankAccount(normalizedAccount)
      toast.success("Đã lưu tài khoản ngân hàng của bạn.")
      reset({
        accountName: normalizedAccount.accountName,
        accountNumber: normalizedAccount.accountNumber,
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : "Không thể lưu tài khoản ngân hàng."
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="rounded-3xl border border-orange-100 bg-gradient-to-b from-white via-orange-50/30 to-white p-8 shadow-[0_32px_72px_-32px_rgba(255,176,31,0.4)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.35em] text-orange-500">
            Tài khoản ngân hàng
          </p>
          <h3 className="mt-2 text-2xl font-semibold text-slate-900">Nhận học phí nhanh chóng</h3>
          <p className="mt-1 text-sm text-slate-600">
            Cập nhật tài khoản của bạn để đội ngũ Edufy hoàn tiền hoặc hỗ trợ giao dịch chính xác.
          </p>
        </div>
        {!disabled ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleReloadAccount}
            className="gap-2 border-orange-200 text-orange-600 hover:border-orange-300 hover:bg-orange-50"
          >
            <RefreshCcw className="h-4 w-4" />
            Tải lại
          </Button>
        ) : null}
      </div>

      {disabled ? (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-5 text-sm text-slate-600">
          Bạn cần đăng nhập để quản lý thông tin ngân hàng cá nhân.
        </div>
      ) : isAccountLoading ? (
        <div className="mt-6 flex items-center gap-3 rounded-2xl border border-white/60 bg-white/70 px-4 py-5 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin text-orange-500" />
          Đang tải thông tin tài khoản ngân hàng...
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-5">
          {accountError ? (
            <div className="rounded-2xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-600">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span>{accountError}</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleReloadAccount}
                  className="gap-2 text-rose-600 hover:bg-rose-100"
                >
                  <RefreshCcw className="h-4 w-4" />
                  Thử lại
                </Button>
              </div>
            </div>
          ) : null}

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label htmlFor="student-bank-account-name">Chủ tài khoản</Label>
              <Input
                id="student-bank-account-name"
                placeholder="Ví dụ: Nguyen Van A"
                {...register("accountName")}
                aria-invalid={Boolean(errors.accountName)}
              />
              {errors.accountName ? (
                <p className="mt-1 text-xs text-rose-500">{errors.accountName.message}</p>
              ) : null}
            </div>
            <div>
              <Label htmlFor="student-bank-account-number">Số tài khoản</Label>
              <Input
                id="student-bank-account-number"
                placeholder="Nhập số tài khoản ngân hàng"
                {...register("accountNumber")}
                aria-invalid={Boolean(errors.accountNumber)}
              />
              {errors.accountNumber ? (
                <p className="mt-1 text-xs text-rose-500">{errors.accountNumber.message}</p>
              ) : null}
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white/80 p-4">
            <div className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/80 px-3 py-2">
              <Search className="h-4 w-4 text-slate-500" />
              <Input
                value={bankQuery}
                onChange={(event) => {
                  setBankQuery(event.target.value)
                }}
                placeholder="Tìm ngân hàng theo tên hoặc viết tắt"
                className="border-0 bg-transparent px-0 focus-visible:ring-0"
              />
            </div>
            {bankDirectoryError ? (
              <div className="mt-4 rounded-2xl border border-rose-100 bg-rose-50 p-3 text-sm text-rose-600">
                <p>{bankDirectoryError}</p>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleReloadBanks}
                  className="mt-2 gap-2 text-rose-600 hover:bg-rose-100"
                >
                  <RefreshCcw className="h-4 w-4" />
                  Tải lại danh sách ngân hàng
                </Button>
              </div>
            ) : (
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {isBanksLoading
                  ? Array.from({ length: 4 }).map((_, index) => (
                      <div key={`bank-skeleton-${index}`} className="h-16 rounded-2xl border border-slate-200 bg-slate-50" />
                    ))
                  : filteredBanks.length === 0 ? (
                      <div className="col-span-2 rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
                        Không tìm thấy ngân hàng phù hợp với từ khóa.
                      </div>
                    ) : (
                      filteredBanks.map((bank) => {
                        const isSelected = selectedBank?.acqId === bank.acqId
                        return (
                          <button
                            type="button"
                            key={bank.acqId}
                            onClick={() => {
                              setSelectedBank(bank)
                              setBankSelectionError(null)
                              setBankQuery(formatBankLabel(bank))
                            }}
                            className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-left transition ${
                              isSelected
                                ? "border-orange-500 bg-orange-50 text-orange-700"
                                : "border-slate-200 bg-white text-slate-700"
                            }`}
                          >
                            {bank.logo ? (
                              <img
                                src={bank.logo}
                                alt={bank.shortName ?? bank.name}
                                className="h-10 w-10 rounded-full border border-white object-cover"
                              />
                            ) : (
                              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                                {(bank.shortName ?? bank.name).slice(0, 2).toUpperCase()}
                              </div>
                            )}
                            <div>
                              <p className="text-sm font-semibold">{formatBankLabel(bank)}</p>
                              <p className="text-xs text-slate-500">{bank.name}</p>
                            </div>
                          </button>
                        )
                      })
                    )}
              </div>
            )}
            {selectedBank ? (
              <p className="mt-3 text-xs text-emerald-600">Đang chọn: {selectedBank.name}</p>
            ) : bankSelectionError ? (
              <p className="mt-3 text-xs text-rose-500">{bankSelectionError}</p>
            ) : null}
          </div>

          <Button
            type="submit"
            disabled={isSubmitting}
            className="w-full gap-2 rounded-2xl bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
          >
            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Shield className="h-4 w-4" />}
            {isSubmitting ? "Đang lưu..." : "Lưu thông tin ngân hàng"}
          </Button>
        </form>
      )}
    </section>
  )
}

export default StudentBankAccountCard
