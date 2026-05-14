import { BaseResponse } from "../type/response"
import { isAxiosError } from "axios"

const DEFAULT_ERROR_MESSAGE = "Đã xảy ra lỗi không xác định."

const KNOWN_MESSAGE_KEYS = ["message", "error", "detail", "title", "description"] as const

const extractMessageToken = (candidate: unknown, depth = 0): string | null => {
  if (typeof candidate === "string") {
    const trimmed = candidate.trim()
    return trimmed.length > 0 ? trimmed : null
  }

  if (candidate == null || depth > 2) {
    return null
  }

  if (Array.isArray(candidate)) {
    for (const item of candidate) {
      const nested = extractMessageToken(item, depth + 1)
      if (nested) {
        return nested
      }
    }
    return null
  }

  if (typeof candidate === "object") {
    for (const key of KNOWN_MESSAGE_KEYS) {
      const value = (candidate as Record<string, unknown>)[key]
      const nested = extractMessageToken(value, depth + 1)
      if (nested) {
        return nested
      }
    }
  }

  return null
}

const pickFirstMessage = (...candidates: Array<unknown>): string | null => {
  for (const candidate of candidates) {
    const extracted = extractMessageToken(candidate)
    if (extracted) {
      return extracted
    }
  }
  return null
}

export const extractServerMessage = (error: unknown): string => {
  if (isAxiosError<BaseResponse<unknown>>(error)) {
    const response = error.response
    const data = response?.data
    const metadata = data?.metadata as Record<string, unknown> | undefined

    const derivedMessage = pickFirstMessage(
      data?.message,
      (data as Record<string, unknown> | undefined)?.error,
      metadata?.message,
      metadata?.errorMessage,
      data,
      response?.statusText,
    )
    if (derivedMessage) {
      return derivedMessage
    }
  }

  if (error instanceof Error) {
    const potential = error.message?.trim()
    if (potential) {
      return potential
    }
  }

  return DEFAULT_ERROR_MESSAGE
}
