"use client"

import { useMutation } from "@tanstack/react-query"
import { useCallback, useMemo, useState } from "react"

import {
  ALLOWED_CERTIFICATE_MIME_TYPES,
  ALLOWED_CV_MIME_TYPES,
  MAX_CERTIFICATES,
  createCertificateAsset,
  createManualExtractionProfile,
  createInitialCvUpload,
  createInitialExtractionProfile,
  filterCertificatesById,
  mapExtractionResponseToProfile,
  updateProfileField,
  validateCertificateFile,
  validateCvFile,
  TUTOR_VERIFICATION_REQUIRED_MESSAGE,
} from "@/src/lib/tutor-application"
import type {
  CertificateAsset,
  TutorCvExtractionResponse,
  TutorExtractionFieldKey,
} from "@/src/type/tutor"
import tutorService from "../service/tutor"
import tutorApplicationApi from "../service/tutor-contact-signing/tutor-application"

export type UseTutorApplicationOptions = {
  onCvSent?: (response: TutorCvExtractionResponse) => void
  onConfirm?: () => void
  onError?: (message: string) => void
  isEmailVerified?: boolean
  onRequireVerification?: (message: string) => void
}

export const useTutorApplication = (options?: UseTutorApplicationOptions) => {
  const verificationMessage = TUTOR_VERIFICATION_REQUIRED_MESSAGE
  const isVerified = options?.isEmailVerified ?? true
  const [cvUpload, setCvUpload] = useState(createInitialCvUpload())
  const [extraction, setExtraction] = useState(createInitialExtractionProfile())
  const [certificates, setCertificates] = useState<CertificateAsset[]>([])
  const [lastError, setLastError] = useState<string | null>(null)
  const [isManualEntry, setIsManualEntry] = useState(false)

  const submitCvMutation = useMutation({
    mutationFn: tutorService.submitTutorCv,
    onMutate: () => {
      setLastError(null)
      setIsManualEntry(false)
      setCvUpload((prev) => ({
        ...prev,
        webhookStatus: "sending",
      }))
    },
    onSuccess: (data) => {
      setIsManualEntry(false)
      setCvUpload((prev) => ({
        ...prev,
        webhookStatus: "succeeded",
        retryCount: prev.retryCount + 1,
        lastWebhookError: null,
      }))
      setExtraction((prev) => mapExtractionResponseToProfile(data, prev))
      options?.onCvSent?.(data)
    },
    onError: (error: unknown) => {
      const message =
        error instanceof Error
          ? error.message
          : "Không thể gửi CV tới webhook. Vui lòng thử lại."
      setLastError(message)
      setIsManualEntry(false)
      setCvUpload((prev) => ({
        ...prev,
        webhookStatus: "failed",
        retryCount: prev.retryCount + 1,
        lastWebhookError: message,
      }))
      options?.onError?.(message)
    },
  })

  const confirmMutation = useMutation({
    mutationFn: tutorService.persistTutorCertificates,
    onMutate: () => {
      setLastError(null)
    },
    onSuccess: () => {
      setCertificates((prev) => prev.map((item) => ({ ...item, persisted: true })))
      options?.onConfirm?.()
    },
    onError: (error: unknown) => {
      const message =
        error instanceof Error
          ? error.message
          : "Không thể lưu chứng chỉ. Vui lòng thử lại."
      setLastError(message)
      options?.onError?.(message)
    },
  })

  const emitVerificationError = useCallback((message: string) => {
    setLastError(message)
    options?.onError?.(message)
    options?.onRequireVerification?.(message)
  }, [options])

  const guardVerification = useCallback(() => {
    if (!isVerified) {
      emitVerificationError(verificationMessage)
      return false
    }
    return true
  }, [emitVerificationError, isVerified, verificationMessage])

  const setCvFile = useCallback((file: File | null) => {
    if (!guardVerification()) {
      return { ok: false as const, error: verificationMessage }
    }
    if (!file) {
      setCvUpload(createInitialCvUpload())
      setExtraction(createInitialExtractionProfile())
      setCertificates([])
      setIsManualEntry(false)
      return { ok: true as const }
    }

    const validationMessage = validateCvFile(file)
    if (validationMessage) {
      setLastError(validationMessage)
      return { ok: false as const, error: validationMessage }
    }

    setCvUpload({
      file,
      fileName: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
      uploadedAt: new Date().toISOString(),
      webhookStatus: "idle",
      retryCount: 0,
      lastWebhookError: null,
    })

    setExtraction(createInitialExtractionProfile())
    setCertificates([])
    setLastError(null)
    setIsManualEntry(false)
    return { ok: true as const }
  }, [])

  const submitCv = useCallback(async () => {
    if (!guardVerification()) {
      return
    }
    if (!cvUpload.file) {
      const message = "Bạn cần tải CV trước khi gửi."
      setLastError(message)
      options?.onError?.(message)
      return
    }

    await submitCvMutation.mutateAsync(cvUpload.file)
  }, [cvUpload.file, submitCvMutation, options])

  const updateField = useCallback(
    (field: TutorExtractionFieldKey, value: string) => {
      setExtraction((prev) => updateProfileField(prev, field, value))
    },
    [],
  )

  const addCertificate = useCallback((file: File) => {
    if (!guardVerification()) {
      emitVerificationError(verificationMessage)
      return { ok: false as const, error: verificationMessage }
    }
    if (certificates.length >= MAX_CERTIFICATES) {
      const message = "Chỉ cho phép tối đa 10 chứng chỉ."
      setLastError(message)
      return { ok: false as const, error: message }
    }

    const validation = validateCertificateFile(file)
    if (validation) {
      setLastError(validation)
      return { ok: false as const, error: validation }
    }

    const asset = createCertificateAsset(file)
    setCertificates((prev) => [...prev, asset])
    setLastError(null)
    return { ok: true as const }
  }, [certificates.length])

  const removeCertificate = useCallback((id: string) => {
    setCertificates((prev) => filterCertificatesById(prev, id))
  }, [])

  const confirmSubmission = useCallback(async () => {
    if (!guardVerification()) {
      return
    }
    await confirmMutation.mutateAsync(certificates)
  }, [confirmMutation, certificates, guardVerification])

  const resetAll = useCallback(() => {
    setCvUpload(createInitialCvUpload())
    setExtraction(createInitialExtractionProfile())
    setCertificates([])
    setLastError(null)
    setIsManualEntry(false)
    submitCvMutation.reset()
    confirmMutation.reset()
  }, [submitCvMutation, confirmMutation])

  const startManualEntry = useCallback(() => {
    if (!guardVerification()) {
      return
    }
    setCvUpload(createInitialCvUpload())
    setExtraction(createManualExtractionProfile())
    setCertificates([])
    setLastError(null)
    submitCvMutation.reset()
    setIsManualEntry(true)
  }, [submitCvMutation])

  const manualSubmitMutation = useMutation({
    mutationFn: tutorApplicationApi.submitApplication,
    onSuccess: () => {
      options?.onConfirm?.()
    },
    onError: (error: any) => {
      const message = error?.response?.data?.message || "Không thể nộp hồ sơ thủ công."
      setLastError(message)
      options?.onError?.(message)
    }
  })

  const canShowCertificateSection = extraction.isReadyForReview

  const allowedCvMimeTypes = useMemo(() => ALLOWED_CV_MIME_TYPES.slice(), [])
  const allowedCertificateMimeTypes = useMemo(
    () => ALLOWED_CERTIFICATE_MIME_TYPES.slice(),
    [],
  )

  return {
    cvUpload,
    extraction,
    certificates,
    missingFields: extraction.missingFields,
    warnings: extraction.warnings,
    lastError,
    allowedCvMimeTypes,
    allowedCertificateMimeTypes,
    isSubmittingCv: submitCvMutation.isPending,
    isConfirming: confirmMutation.isPending,
    canShowCertificateSection,
    setCvFile,
    submitCv,
    updateField,
    addCertificate,
    removeCertificate,
    confirmSubmission,
    resetAll,
    startManualEntry,
    isManualEntry,
    manualSubmit: manualSubmitMutation.mutateAsync,
    isManualSubmitting: manualSubmitMutation.isPending,
  }
}
