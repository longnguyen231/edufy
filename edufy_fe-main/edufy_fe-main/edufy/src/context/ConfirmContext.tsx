"use client"

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react"

import ConfirmModal, { type ConfirmIntent } from "@/src/component/common/ConfirmModal"

type ConfirmRequest = {
  title?: string
  message?: ReactNode
  type?: ConfirmIntent
  confirmText?: string
  cancelText?: string
  showCancel?: boolean
  requireReason?: boolean
  reasonLabel?: string
  reasonPlaceholder?: string
  defaultValue?: string
  disableConfirm?: boolean
  onConfirm?: (data: { reason?: string }) => Promise<void> | void
}

export type ConfirmResult = {
  confirmed: boolean
  reason?: string
  error?: unknown
}

type ConfirmState = ConfirmRequest & {
  resolve: (result: ConfirmResult) => void
}

type ConfirmContextValue = {
  confirm: (request: ConfirmRequest) => Promise<ConfirmResult>
}

const ConfirmContext = createContext<ConfirmContextValue | undefined>(undefined)

export const ConfirmProvider = ({ children }: { children: React.ReactNode }) => {
  const [state, setState] = useState<ConfirmState | null>(null)
  const [reason, setReason] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [errorText, setErrorText] = useState<string | null>(null)

  const confirm = useCallback((request: ConfirmRequest) => {
    return new Promise<ConfirmResult>((resolve) => {
      setState({ ...request, resolve })
      setReason(request.defaultValue ?? "")
      setErrorText(null)
    })
  }, [])

  const handleClose = useCallback(() => {
    if (state) {
      state.resolve({ confirmed: false })
    }
    setState(null)
    setIsLoading(false)
    setErrorText(null)
  }, [state])

  const handleConfirm = useCallback(async () => {
    if (!state) return

    const trimmedReason = reason.trim()

    if (state.requireReason && !trimmedReason) {
      setErrorText("Vui lòng nhập lý do")
      return
    }

    setIsLoading(true)
    try {
      if (state.onConfirm) {
        await state.onConfirm({ reason: trimmedReason || undefined })
      }
      state.resolve({ confirmed: true, reason: state.requireReason ? trimmedReason : trimmedReason || undefined })
    } catch (error) {
      state.resolve({
        confirmed: false,
        reason: state.requireReason ? trimmedReason : trimmedReason || undefined,
        error,
      })
    } finally {
      setIsLoading(false)
      setState(null)
    }
  }, [reason, state])

  const value = useMemo(() => ({ confirm }), [confirm])

  return (
    <ConfirmContext.Provider value={value}>
      {children}
      <ConfirmModal
        open={Boolean(state)}
        title={state?.title}
        message={state?.message}
        type={state?.type}
        confirmText={state?.confirmText}
        cancelText={state?.cancelText}
        showCancel={state?.showCancel ?? true}
        loading={isLoading}
        disableConfirm={state?.disableConfirm}
        requireReason={state?.requireReason}
        reasonLabel={state?.reasonLabel}
        reasonPlaceholder={state?.reasonPlaceholder}
        value={reason}
        errorText={errorText}
        onValueChange={setReason}
        onConfirm={handleConfirm}
        onCancel={handleClose}
      />
    </ConfirmContext.Provider>
  )
}

export const useConfirm = () => {
  const ctx = useContext(ConfirmContext)
  if (!ctx) {
    throw new Error("useConfirm must be used within ConfirmProvider")
  }
  return ctx.confirm
}
