"use client"

import {
  forwardRef,
  useImperativeHandle,
  useMemo,
  useRef,
} from "react"

import { cn } from "../../lib/utils"

export type OtpInputHandle = {
  focus: (index?: number) => void
  clear: () => void
}

type OtpInputProps = {
  value: string[]
  onChange: (next: string[]) => void
  length?: number
  isDisabled?: boolean
  className?: string
}

const OtpInput = forwardRef<OtpInputHandle, OtpInputProps>(
  ({ value, onChange, length = 6, isDisabled = false, className }, ref) => {
    const inputRefs = useRef<Array<HTMLInputElement | null>>([])

    useImperativeHandle(
      ref,
      () => ({
        focus: (index = 0) => {
          const clamped = Math.max(0, Math.min(index, length - 1))
          inputRefs.current[clamped]?.focus()
        },
        clear: () => {
          const next = Array.from({ length }, () => "")
          onChange(next)
          inputRefs.current[0]?.focus()
        },
      }),
      [length, onChange],
    )

    const digits = useMemo(() => {
      if (value.length === length) {
        return value
      }
      const normalized = Array.from({ length }, (_, index) => value[index] ?? "")
      return normalized
    }, [value, length])

    const updateDigit = (index: number, nextValue: string) => {
      const next = [...digits]
      next[index] = nextValue
      onChange(next)
    }

    const handleChange = (index: number) => (event: React.ChangeEvent<HTMLInputElement>) => {
      if (isDisabled) {
        return
      }
      const raw = event.target.value.replace(/\D/g, "")
      if (!raw) {
        updateDigit(index, "")
        return
      }
      const firstDigit = raw.charAt(0)
      updateDigit(index, firstDigit)
      if (index < length - 1) {
        inputRefs.current[index + 1]?.focus()
      }
    }

    const handleKeyDown = (index: number) => (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (isDisabled) {
        return
      }
      if (event.key === "Backspace") {
        if (digits[index]) {
          updateDigit(index, "")
          return
        }
        if (index > 0) {
          inputRefs.current[index - 1]?.focus()
        }
      }
      if (event.key === "ArrowLeft" && index > 0) {
        event.preventDefault()
        inputRefs.current[index - 1]?.focus()
      }
      if (event.key === "ArrowRight" && index < length - 1) {
        event.preventDefault()
        inputRefs.current[index + 1]?.focus()
      }
    }

    const handlePaste = (index: number) => (event: React.ClipboardEvent<HTMLInputElement>) => {
      if (isDisabled) {
        return
      }
      event.preventDefault()
      const pasted = event.clipboardData.getData("text").replace(/\D/g, "")
      if (!pasted) {
        return
      }
      const next = [...digits]
      pasted
        .slice(0, length - index)
        .split("")
        .forEach((digit, offset) => {
          next[index + offset] = digit
        })
      onChange(next)
      const targetIndex = Math.min(index + pasted.length, length - 1)
      inputRefs.current[targetIndex]?.focus()
    }

    return (
      <div className={cn("flex items-center justify-center gap-3", className)}>
        {Array.from({ length }).map((_, index) => (
          <input
            key={`otp-${index}`}
            id={`otp-digit-${index}`}
            ref={(element) => {
              inputRefs.current[index] = element
            }}
            inputMode="numeric"
            pattern="\d*"
            maxLength={1}
            className="h-12 w-12 rounded-xl border border-input bg-white text-center text-lg font-semibold shadow-sm focus:border-orange-300 focus:outline-none focus:ring-2 focus:ring-orange-200 disabled:cursor-not-allowed disabled:opacity-50"
            value={digits[index] ?? ""}
            onChange={handleChange(index)}
            onKeyDown={handleKeyDown(index)}
            onPaste={handlePaste(index)}
            disabled={isDisabled}
            aria-label={`Ký tự OTP thứ ${index + 1}`}
          />
        ))}
      </div>
    )
  },
)

OtpInput.displayName = "OtpInput"

export default OtpInput
