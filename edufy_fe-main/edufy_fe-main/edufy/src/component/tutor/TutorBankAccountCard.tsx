"use client"

import { useEffect, useMemo, useState } from "react"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2, RefreshCcw, Search, Shield } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/src/component/ui/Button"
import { Input } from "@/src/component/ui/Input"
import { Label } from "@/src/component/ui/Label"
import bankService from "@/src/service/bank"
import type { BankInfo, TutorBankAccount, UpsertBankAccountPayload } from "@/src/type/bank"

const normalizeBankQuery = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")

const formatBankLabel = (bank: BankInfo) => bank.shortName || bank.name

const ACCOUNT_NAME_PATTERN = /^[\p{L} .'-]+$/u

const tutorBankSchema = z.object({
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

type TutorBankFormValues = z.infer<typeof tutorBankSchema>

const defaultValues: TutorBankFormValues = {
  accountName: "",
  accountNumber: "",
}

const TutorBankAccountCard = () => {
  const [banks, setBanks] = useState<BankInfo[]>([])
  const [isBanksLoading, setBanksLoading] = useState(false)
  const [bankDirectoryError, setBankDirectoryError] = useState<string | null>(null)
  const [bankDirectoryReloadKey, setBankDirectoryReloadKey] = useState(0)

  const [tutorBankAccount, setTutorBankAccount] = useState<TutorBankAccount | null>(null)
  const [isAccountLoading, setAccountLoading] = useState(false)
  const [accountError, setAccountError] = useState<string | null>(null)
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
  } = useForm<TutorBankFormValues>({
    resolver: zodResolver(tutorBankSchema),
    defaultValues,
  })

  useEffect(() => {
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
  }, [bankDirectoryReloadKey])

  useEffect(() => {
    let isMounted = true
    const fetchTutorBankAccount = async () => {
      setAccountLoading(true)
      setAccountError(null)
      try {
        const response = await bankService.getTutorBankAccount()
        if (!isMounted) {
          return
        }
        setTutorBankAccount(response)
        if (response) {
          reset({
            accountName: response.accountName,
            accountNumber: response.accountNumber,
          })
          setBankQuery(response.shortName ?? response.bankName)
        } else {
          reset(defaultValues)
          setBankQuery("")
          setSelectedBank(null)
        }
      } catch (error) {
        if (isMounted) {
          const message = error instanceof Error ? error.message : "Không thể tải thông tin tài khoản ngân hàng."
          setAccountError(message)
        }
      } finally {
        if (isMounted) {
          setAccountLoading(false)
        }
      }
    }
    void fetchTutorBankAccount()
    return () => {
      isMounted = false
    }
  }, [reset, accountReloadKey])

  useEffect(() => {
    if (!tutorBankAccount || !tutorBankAccount.bankName) {
      return
    }
    const fallbackBank: BankInfo = {
      name: tutorBankAccount.bankName,
      acqId: tutorBankAccount.bankBin ?? tutorBankAccount.bankName,
      shortName: tutorBankAccount.shortName ?? null,
      logo: tutorBankAccount.logo ?? null,
    }
    if (!banks.length || !tutorBankAccount.bankBin) {
      setSelectedBank(fallbackBank)
      setBankQuery(tutorBankAccount.shortName ?? tutorBankAccount.bankName)
      return
    }
    const matched = banks.find((bank) => bank.acqId === tutorBankAccount.bankBin)
    if (matched) {
      setSelectedBank(matched)
      setBankQuery(formatBankLabel(matched))
    } else {
      setSelectedBank(fallbackBank)
      setBankQuery(tutorBankAccount.shortName ?? tutorBankAccount.bankName)
    }
  }, [banks, tutorBankAccount])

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

  const handleReloadBanks = () => {
    setBankDirectoryReloadKey((prev) => prev + 1)
  }

  const handleReloadAccount = () => {
    setAccountReloadKey((prev) => prev + 1)
  }

  const onSubmit = async (values: TutorBankFormValues) => {
    if (!selectedBank) {
      const message = "Vui lòng chọn ngân hàng VietQR trước khi lưu."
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
      await bankService.updateTutorBankAccount(payload)
      setTutorBankAccount({
        bankName: payload.bankName,
        accountName: payload.accountName,
        accountNumber: payload.accountNumber,
        bankBin: payload.bankBin,
        shortName: payload.shortName,
        logo: payload.logo,
      })
      toast.success("Đã lưu thông tin ngân hàng của bạn.")
    } catch (error) {
      const message = error instanceof Error ? error.message : "Không thể lưu tài khoản ngân hàng."
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="rounded-[28px] border border-orange-100 bg-white p-6 shadow-[0_30px_70px_-40px_rgba(249,115,22,0.45)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.35em] text-orange-500">Phương thức nhận lương</p>
          <h3 className="mt-1 text-2xl font-semibold text-slate-900">Tài khoản chuyển khoản</h3>
          <p className="mt-1 text-sm text-slate-600">
            Cập nhật thông tin tài khoản để Edufy chuyển lương và hỗ trợ thanh toán học viên nhanh chóng.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-2 border-orange-200 text-orange-600 hover:border-orange-300 hover:bg-orange-50"
            onClick={handleReloadAccount}
            disabled={isSubmitting}
          >
            <RefreshCcw className="h-4 w-4" />
            Tải lại
          </Button>
        </div>
      </div>

      {isAccountLoading ? (
        <div className="mt-6 flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/80 px-4 py-3 text-sm text-slate-600">
          <Loader2 className="h-4 w-4 animate-spin text-orange-500" />
          Đang tải thông tin tài khoản...
        </div>
      ) : accountError ? (
        <div className="mt-6 rounded-2xl border border-rose-100 bg-rose-50/70 px-4 py-3 text-sm text-rose-600">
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
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label htmlFor="tutor-bank-account-name">Chủ tài khoản</Label>
              <Input
                id="tutor-bank-account-name"
                placeholder="Ví dụ: Nguyen Van A"
                {...register("accountName")}
                aria-invalid={Boolean(errors.accountName)}
              />
              {errors.accountName ? (
                <p className="mt-1 text-xs text-rose-500">{errors.accountName.message}</p>
              ) : null}
            </div>
            <div>
              <Label htmlFor="tutor-bank-account-number">Số tài khoản</Label>
              <Input
                id="tutor-bank-account-number"
                placeholder="Nhập số tài khoản ngân hàng"
                {...register("accountNumber")}
                aria-invalid={Boolean(errors.accountNumber)}
              />
              {errors.accountNumber ? (
                <p className="mt-1 text-xs text-rose-500">{errors.accountNumber.message}</p>
              ) : null}
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-slate-50/80 p-4">
            <div className="flex items-center gap-3 rounded-2xl border border-white/80 bg-white px-3 py-2">
              <Search className="h-4 w-4 text-slate-500" />
              <Input
                value={bankQuery}
                onChange={(event) => setBankQuery(event.target.value)}
                placeholder="Tìm ngân hàng theo tên hoặc viết tắt"
                className="border-0 bg-transparent px-0 focus-visible:ring-0"
              />
            </div>
            {bankDirectoryError ? (
              <div className="mt-4 rounded-2xl border border-rose-100 bg-rose-50/80 px-3 py-2 text-sm text-rose-600">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span>{bankDirectoryError}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleReloadBanks}
                    className="gap-2 text-rose-600 hover:bg-rose-100"
                  >
                    <RefreshCcw className="h-4 w-4" />
                    Thử lại
                  </Button>
                </div>
              </div>
            ) : (
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                {isBanksLoading
                  ? Array.from({ length: 4 }).map((_, index) => (
                      <div key={`bank-skeleton-${index}`} className="h-16 rounded-2xl border border-slate-200 bg-white/70" />
                    ))
                  : filteredBanks.length === 0 ? (
                      <div className="col-span-2 rounded-2xl border border-dashed border-slate-200 bg-white/60 px-4 py-6 text-center text-sm text-slate-500">
                        Không tìm thấy ngân hàng phù hợp.
                      </div>
                    ) : (
                      filteredBanks.map((bank) => {
                        const isActive = selectedBank?.acqId === bank.acqId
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
                              isActive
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
              <p className="mt-3 text-xs text-emerald-600">Ngân hàng đang chọn: {selectedBank.name}</p>
            ) : bankSelectionError ? (
              <p className="mt-3 text-xs text-rose-500">{bankSelectionError}</p>
            ) : null}
          </div>

          <Button
            type="submit"
            disabled={isSubmitting}
            className="w-full gap-2 rounded-2xl bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-70"
          >
            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Shield className="h-4 w-4" />}
            {isSubmitting ? "Đang lưu..." : "Lưu thông tin ngân hàng"}
          </Button>
        </form>
      )}
    </section>
  )
}

export default TutorBankAccountCard
