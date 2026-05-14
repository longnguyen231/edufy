"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { Check, ChevronDown, Loader2 } from "lucide-react"

export type FilterSelectOption = {
  value: string
  label: string
  disabled?: boolean
  description?: string
  iconUrl?: string | null
  iconAlt?: string | null
  iconText?: string | null
}

export type FilterSelectProps = {
  id: string
  value: string
  onChange: (value: string) => void
  options: FilterSelectOption[]
  placeholder?: string
  disabled?: boolean
  isLoading?: boolean
  emptyText?: string
  errorText?: string
  icon?: ReactNode
}

const FilterSelect = ({
  id,
  value,
  onChange,
  options,
  placeholder,
  disabled = false,
  isLoading = false,
  emptyText = "Không có dữ liệu phù hợp.",
  errorText,
  icon,
}: FilterSelectProps) => {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const listboxId = `${id}-listbox`

  const selectedOption = options.find((option) => option.value === value)

  const renderOptionIcon = (option?: FilterSelectOption, size: "sm" | "md" = "md") => {
    if (!option) {
      return null
    }
    const baseClass = size === "sm" ? "h-8 w-8" : "h-9 w-9"
    if (option.iconUrl) {
      return (
        <span
          className={`${baseClass} flex shrink-0 items-center justify-center rounded-full bg-white text-slate-500 shadow-inner`}
        >
          <img
            src={option.iconUrl}
            alt={option.iconAlt ?? option.label}
            className="h-6 w-6 rounded-full object-contain"
          />
        </span>
      )
    }
    if (option.iconText) {
      return (
        <span
          className={`${baseClass} flex shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold uppercase text-slate-500`}
        >
          {option.iconText}
        </span>
      )
    }
    return null
  }

  useEffect(() => {
    if (!isOpen) return

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    document.addEventListener("keydown", handleEscape)

    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
      document.removeEventListener("keydown", handleEscape)
    }
  }, [isOpen])

  useEffect(() => {
    if (disabled) {
      setIsOpen(false)
    }
  }, [disabled])

  const handleToggle = () => {
    if (disabled) return
    setIsOpen((previous) => !previous)
  }

  const handleSelect = (optionValue: string) => {
    if (disabled) return
    onChange(optionValue)
    setIsOpen(false)
  }

  return (
    <div ref={containerRef} className="relative">
      {icon ? (
        <span
          className="pointer-events-none absolute left-4 top-1/2 z-[1] -translate-y-1/2"
          aria-hidden="true"
        >
          {icon}
        </span>
      ) : null}

      <button
        id={id}
        type="button"
        onClick={handleToggle}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        className={`relative flex w-full cursor-pointer items-center gap-3 rounded-2xl border bg-white/95 py-3 text-sm font-medium text-slate-700 shadow-sm outline-none transition focus:border-orange-300 focus:ring-4 focus:ring-orange-100 disabled:cursor-not-allowed disabled:bg-slate-50 ${
          icon ? "pl-11" : "pl-4"
        } pr-12 ${disabled ? "border-slate-200" : "border-slate-200 hover:border-orange-200"}`}
      >
        <span className="flex min-w-0 items-center gap-3 text-left">
          {renderOptionIcon(selectedOption)}
          <span className="truncate">
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>
        <ChevronDown
          className={`pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 transition-transform ${
            isOpen ? "rotate-180 text-orange-500" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {isOpen ? (
        <div
          id={listboxId}
          className="absolute left-0 top-full z-30 mt-2 w-full overflow-hidden rounded-2xl border border-orange-200/70 bg-white/95 shadow-[0_32px_64px_-24px_rgba(15,23,42,0.25)] backdrop-blur"
          role="listbox"
          aria-labelledby={id}
        >
          <div className="max-h-64 overflow-y-auto p-2">
            {isLoading ? (
              <div className="flex items-center justify-center gap-2 py-4 text-xs text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-orange-400" />
                <span>Đang tải dữ liệu…</span>
              </div>
            ) : (
              <>
                {errorText ? (
                  <p className="px-3 py-2 text-center text-xs text-rose-500">{errorText}</p>
                ) : null}
                {options.length === 0 ? (
                  <p className="px-3 py-2 text-center text-xs text-slate-500">{emptyText}</p>
                ) : (
                  options.map((option) => {
                    const isActive = option.value === value
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => handleSelect(option.value)}
                        className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm transition ${
                          isActive ? "bg-primary/10 text-primary" : "hover:bg-primary/5"
                        } ${option.disabled ? "cursor-not-allowed text-slate-400" : ""}`}
                        role="option"
                        aria-selected={isActive}
                        disabled={option.disabled}
                      >
                        <span className="flex min-w-0 items-center gap-3">
                          {renderOptionIcon(option, "sm")}
                          <span className="flex min-w-0 flex-col">
                            <span className="truncate">{option.label}</span>
                            {option.description ? (
                              <span className="text-xs text-slate-500">
                                {option.description}
                              </span>
                            ) : null}
                          </span>
                        </span>
                        {isActive ? <Check className="h-4 w-4" aria-hidden="true" /> : null}
                      </button>
                    )
                  })
                )}
              </>
            )}
          </div>
        </div>
      ) : null}
    </div>
  )
}

export default FilterSelect
