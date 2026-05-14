"use client"

import { useEffect, useMemo, useState } from "react"
import { ArrowLeft, ArrowRight, Download, FileText, ImageOff, X } from "lucide-react"

import { Modal } from "@/src/component/admin/ui/modal"
import Button from "@/src/component/admin/ui/button/Button"
import type { TutorApplicationListItem } from "@/src/type/tutor-appilcation"

interface ViewApplicantModalProps {
  isOpen: boolean
  onClose: () => void
  applicant: TutorApplicationListItem | null
}

const InfoCard = ({ label, value }: { label: string; value?: string | null }) => (
  <div className="rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3 text-sm">
    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
    <p className="mt-1 text-base font-medium text-slate-900">{value?.trim() || "—"}</p>
  </div>
)

const statusLabel: Record<TutorApplicationListItem["status"], string> = {
  PENDING: "Đang chờ duyệt",
  APPROVED: "Đã duyệt",
  REJECTED: "Đã từ chối",
}

const isImageUrl = (value: string) => {
  const normalized = value.trim().toLowerCase()
  if (normalized.startsWith("data:image")) return true
  const [cleanUrl] = normalized.split(/[?#]/)
  return /\.(jpe?g|png|gif|bmp|webp)$/i.test(cleanUrl)
}

const isValidAssetUrl = (value: string) => {
  const trimmed = value.trim()
  if (!trimmed) return false
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) return true
  if (trimmed.startsWith("data:image")) return true
  return false
}

const resolveFileName = (url: string) => {
  try {
    const parts = url.split("/")
    const decoded = decodeURIComponent(parts[parts.length - 1] || url)
    return decoded.split("?")[0] || url
  } catch {
    return url
  }
}

export default function ViewApplicantModal({ isOpen, onClose, applicant }: ViewApplicantModalProps) {
  const [brokenImages, setBrokenImages] = useState<Set<string>>(new Set())
  const [activeIndex, setActiveIndex] = useState(0)
  const [isViewerOpen, setViewerOpen] = useState(false)
  const legacyCertificate = (applicant as { certificate?: string } | null)?.certificate

  useEffect(() => {
    setBrokenImages(new Set())
    setActiveIndex(0)
    setViewerOpen(false)
  }, [applicant?.id, applicant?.certificates, legacyCertificate])

  const certificateSources = useMemo(() => {
    if (!applicant) return []

    if (Array.isArray(applicant.certificates)) {
      const normalized = applicant.certificates
        .map((item) => (typeof item === "string" ? item.trim() : ""))
        .filter((item) => item.length > 0)
      if (normalized.length > 0) {
        return normalized
      }
    }

    const raw = legacyCertificate?.trim()
    if (!raw) {
      return []
    }
    if (raw.startsWith("[")) {
      try {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed)) {
          return parsed.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
        }
      } catch {
        return []
      }
    }
    if (raw.includes(",")) {
      return raw
        .split(",")
        .map((item) => item.trim())
        .filter((item) => item.length > 0)
    }
    return [raw]
  }, [applicant, legacyCertificate])

  const normalizedSources = useMemo(() => certificateSources.filter(isValidAssetUrl), [certificateSources])

  const imageSources = useMemo(
    () =>
      normalizedSources.filter((item) => isImageUrl(item) && !brokenImages.has(item)),
    [normalizedSources, brokenImages],
  )
  const fileSources = useMemo(
    () => normalizedSources.filter((item) => !isImageUrl(item)),
    [normalizedSources],
  )

  useEffect(() => {
    if (activeIndex >= imageSources.length) {
      setActiveIndex(0)
    }
  }, [imageSources.length, activeIndex])

  const fullName = useMemo(() => {
    if (!applicant) return "—"
    const composed = [applicant.lastName, applicant.firstName].filter(Boolean).join(" ")
    return composed || applicant.email || applicant.phone || "—"
  }, [applicant])

  const certificateCountLabel = `${normalizedSources.length} tệp`
  const showImageCarousel = imageSources.length > 0

  const handleImageError = (url: string) => {
    setBrokenImages((prev) => {
      if (prev.has(url)) return prev
      const next = new Set(prev)
      next.add(url)
      return next
    })
  }

  const openViewer = (index: number) => {
    if (!showImageCarousel) return
    setActiveIndex(index)
    setViewerOpen(true)
  }

  const closeViewer = () => setViewerOpen(false)
  const showPrevImage = () => {
    if (imageSources.length <= 1) return
    setActiveIndex((current) => (current - 1 + imageSources.length) % imageSources.length)
  }
  const showNextImage = () => {
    if (imageSources.length <= 1) return
    setActiveIndex((current) => (current + 1) % imageSources.length)
  }

  if (!applicant) return null

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      className="max-w-3xl p-0"
      overlayClassName="fixed inset-0 bg-black/60 backdrop-blur-sm"
    >
      <div className="flex flex-col gap-6 px-6 pb-6 pt-12 lg:px-8 lg:pb-8 lg:pt-14">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-primary">Hồ sơ gia sư</p>
            <h2 className="mt-2 text-2xl font-semibold text-slate-900">{fullName}</h2>
            <p className="text-sm text-slate-500">Email: {applicant.email} · Điện thoại: {applicant.phone}</p>
          </div>
          <div className="flex items-center gap-2 rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700">
            <span className="inline-flex h-2 w-2 rounded-full bg-primary" aria-hidden />
            {statusLabel[applicant.status]}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <InfoCard label="Họ" value={applicant.lastName} />
          <InfoCard label="Tên" value={applicant.firstName} />
          <InfoCard label="Địa chỉ" value={applicant.address} />
          <InfoCard label="Giới tính" value={applicant.gender} />
          <InfoCard label="Kinh nghiệm" value={applicant.experience} />
          <InfoCard label="Thế mạnh" value={applicant.strength} />
          <div className="md:col-span-2">
            <InfoCard label="Điểm yếu" value={applicant.weakness} />
          </div>
        </div>

        <div className="space-y-3 rounded-3xl border border-slate-100 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-base font-semibold text-slate-900">CV / Chứng chỉ đính kèm</p>
              <p className="text-sm text-slate-500">{certificateCountLabel}</p>
            </div>
            {fileSources.length > 0 && (
              <a
                href={fileSources[0]}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
              >
                <Download className="h-4 w-4" />
                Tải tệp đầu tiên
              </a>
            )}
          </div>

          {showImageCarousel ? (
            <div className="relative overflow-hidden rounded-2xl border border-slate-100 bg-slate-50">
              <button type="button" className="w-full" onClick={() => openViewer(activeIndex)}>
                <img
                  src={imageSources[activeIndex]}
                  alt={`CV Preview ${activeIndex + 1}`}
                  className="h-[360px] w-full object-contain bg-white"
                  onError={() => handleImageError(imageSources[activeIndex])}
                />
              </button>
              {imageSources.length > 1 && (
                <>
                  <button
                    type="button"
                    className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-white/85 p-2 text-slate-600 shadow"
                    onClick={() => setActiveIndex((prev) => (prev - 1 + imageSources.length) % imageSources.length)}
                    aria-label="Ảnh trước"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-white/85 p-2 text-slate-600 shadow"
                    onClick={() => setActiveIndex((prev) => (prev + 1) % imageSources.length)}
                    aria-label="Ảnh tiếp theo"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </>
              )}
              <div className="flex items-center justify-between border-t border-slate-100 bg-white/70 px-4 py-3 text-sm text-slate-600">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-primary" />
                  <span>
                    {activeIndex + 1}/{imageSources.length}
                  </span>
                </div>
                <span className="text-xs text-slate-400">Định dạng: Ảnh</span>
              </div>
            </div>
          ) : !fileSources.length ? (
            <div className="flex items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-200 px-6 py-10 text-sm text-slate-500">
              <ImageOff className="h-5 w-5" />
              Chưa có CV hoặc tệp không khả dụng.
            </div>
          ) : null}

          {fileSources.length > 0 && (
            <div className="space-y-2 rounded-2xl border border-dashed border-slate-200 px-6 py-6 text-sm text-slate-600">
              {fileSources.map((file) => (
                <a
                  key={file}
                  href={file}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-3 rounded-xl border border-slate-100 bg-white px-4 py-3 text-primary shadow-sm transition hover:border-primary/40"
                >
                  <Download className="h-4 w-4" />
                  <span className="truncate" title={resolveFileName(file)}>
                    {resolveFileName(file)}
                  </span>
                </a>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end">
          <Button type="button" variant="outline" onClick={onClose} className="rounded-2xl px-6">
            Đóng
          </Button>
        </div>
      </div>

      {isViewerOpen && showImageCarousel ? (
        <div className="fixed inset-0 z-[120000] flex items-center justify-center">
          <div className="absolute inset-0 bg-black/70" onClick={closeViewer} />
          <div className="relative z-10 flex w-full max-w-5xl flex-col gap-4 px-6">
            <div className="flex items-center justify-between text-white">
              <span className="text-sm font-semibold">
                Ảnh {activeIndex + 1} / {imageSources.length}
              </span>
              <button
                type="button"
                onClick={closeViewer}
                className="rounded-full border border-white/30 bg-white/10 p-2 text-white transition hover:bg-white/20"
              >
                <span className="sr-only">Đóng trình xem ảnh</span>
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="relative flex items-center justify-center">
              {imageSources.length > 1 && (
                <button
                  type="button"
                  onClick={showPrevImage}
                  className="absolute left-0 z-20 rounded-full bg-white/80 p-2 text-slate-700 shadow"
                  aria-label="Ảnh trước"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
              )}
              <img
                src={imageSources[activeIndex]}
                alt={`Ảnh CV ${activeIndex + 1}`}
                className="max-h-[72vh] w-full rounded-2xl object-contain"
              />
              {imageSources.length > 1 && (
                <button
                  type="button"
                  onClick={showNextImage}
                  className="absolute right-0 z-20 rounded-full bg-white/80 p-2 text-slate-700 shadow"
                  aria-label="Ảnh tiếp theo"
                >
                  <ArrowRight className="h-5 w-5" />
                </button>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </Modal>
  )
}
