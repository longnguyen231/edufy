"use client"

import { ChangeEvent, DragEvent, useCallback, useRef, useState } from "react"

import { cn } from "@/src/lib/utils"

import { Button } from "./Button"

export type FileUploadZoneProps = {
  value: File[]
  onChange: (files: File[]) => void
  onBlur?: () => void
  accept?: string
  maxFiles?: number
  error?: string
  helperText?: string
  className?: string
  emptyText?: string
}

const FileUploadZone = ({
  value,
  onChange,
  onBlur,
  accept = "image/jpeg,image/png,application/pdf",
  maxFiles = 10,
  error,
  helperText,
  className,
  emptyText,
}: FileUploadZoneProps) => {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [isDragging, setIsDragging] = useState(false)

  const openFileDialog = useCallback(() => {
    inputRef.current?.click()
  }, [])

  const handleFiles = useCallback(
    (files: FileList | null) => {
      if (!files) return
      const next = [...value]
      Array.from(files).forEach((file) => {
        if (next.length >= maxFiles) {
          return
        }
        next.push(file)
      })
      onChange(next)
    },
    [maxFiles, onChange, value],
  )

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    handleFiles(event.target.files)
    onBlur?.()
    event.target.value = ""
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setIsDragging(false)
    handleFiles(event.dataTransfer.files)
    onBlur?.()
  }

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setIsDragging(false)
  }

  const remaining = Math.max(maxFiles - value.length, 0)

  return (
    <div className={cn("space-y-3", className)}>
      <div
        className={cn(
          "flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-6 text-center transition-colors",
          isDragging ? "border-orange-400 bg-orange-50" : "border-orange-200 bg-white",
          error && "border-red-400 bg-red-50",
        )}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        role="presentation"
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={maxFiles > 1}
          className="hidden"
          onChange={handleInputChange}
        />
        <p className="text-sm font-medium text-slate-800">Kéo thả tệp vào đây</p>
        <p className="text-xs text-muted-foreground">
          hoặc
        </p>
        <Button type="button" variant="secondary" onClick={openFileDialog}>
          Chọn tệp
        </Button>
        <p className="text-xs text-slate-500">
          Cho phép tối đa {maxFiles} tệp. Còn lại {remaining}.
        </p>
      </div>

      {helperText ? <p className="text-xs text-slate-500">{helperText}</p> : null}
      {error ? <p className="text-xs text-red-500">{error}</p> : null}

      {value.length > 0 ? (
        <ul className="space-y-2">
          {value.map((file, index) => (
            <li
              key={`${file.name}-${file.size}-${index}`}
              className="flex items-center justify-between rounded-lg border border-orange-100 bg-orange-50 px-1 py-2 text-sm text-slate-700"
            >
              <span className="truncate font-medium text-slate-800">{file.name}</span>
              <div className="flex items-center gap-3 text-xs text-slate-500">
                <span>{(file.size / (1024 * 1024)).toFixed(1)} MB</span>
                <button
                  type="button"
                  className="text-orange-500 cursor-pointer"
                  onClick={() => {
                    const next = value.filter((_, fileIndex) => fileIndex !== index)
                    onChange(next)
                    onBlur?.()
                  }}
                >
                  Gỡ bỏ
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : emptyText ? (
        <p className="text-xs text-slate-500">{emptyText}</p>
      ) : null}
    </div>
  )
}

export default FileUploadZone
