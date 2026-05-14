import type { AxiosRequestConfig } from "axios"

import { authenticatedApi, publicApi } from "./api"

import type {
  RegisterPayload,
  ResendOtpPayload,
  ResetPasswordPayload,
  SendOtpPayload,
  VerifyOtpCodePayload,
  VerifyOtpPayload,
  MailType,
  TutorTokenRequest,
  TutorAuthTokens,
  ChangePasswordPayload,
} from "@/src/type/auth"
import type { TutorRegistrationPayload, TutorOtpMetadata } from "@/src/type/tutor"
import type { BaseResponse } from "../type/response"

const normalizeEmail = (value: string) => value.trim().toLowerCase()

type OtpContext = "student" | "tutor"

const resolveOtpEndpoint = (context: OtpContext, action: "send" | "verify") =>
  context === "tutor" ? `/v1/otp/tutor/${action}` : `/v1/otp/${action}`


export const buildSendOtpPayload = (email: string, _context: OtpContext, fallbackType: MailType = "REGISTER"): SendOtpPayload => ({
  email: normalizeEmail(email),
  type: fallbackType,
})

export const buildVerifyOtpPayload = (email: string, code: string, _context: OtpContext, fallbackType: MailType = "REGISTER"): VerifyOtpPayload => ({
  email: normalizeEmail(email),
  code,
  type: fallbackType,
})

const registerUser = async (payload: RegisterPayload) => {
  const response = await publicApi.post<BaseResponse<string>>("/v1/auth/student/register", payload)
  return response.data.message
}

const verifyRegisterOtp = async (payload: VerifyOtpPayload, context: OtpContext = "student") => {
  const response = await publicApi.post<BaseResponse<string>>(
    resolveOtpEndpoint(context, "verify"),
    buildVerifyOtpPayload(payload.email, payload.code, context, payload.type),
  )
  return response.data.message
}

const resendRegisterOtp = async (payload: ResendOtpPayload, context: OtpContext = "student") => {
  const response = await publicApi.post<BaseResponse<string>>(
    resolveOtpEndpoint(context, "send"),
    buildSendOtpPayload(payload.email, context, payload.type),
  )
  return response.data.message
}

const sendOtp = async (payload: SendOtpPayload, context: OtpContext = "student") => {
  const response = await publicApi.post<BaseResponse<string>>(
    resolveOtpEndpoint(context, "send"),
    buildSendOtpPayload(payload.email, context, payload.type),
  )
  return response.data.message
}

const verifyOtpCode = async (payload: VerifyOtpCodePayload, context: OtpContext = "student") => {
  const response = await publicApi.post<BaseResponse<string>>(
    resolveOtpEndpoint(context, "verify"),
    buildVerifyOtpPayload(payload.email, payload.code, context, payload.type),
  )
  return response.data.message
}

const resetPassword = async (payload: ResetPasswordPayload) => {
  const response = await publicApi.post<BaseResponse<string>>("/v1/auth/student/reset-password", payload)
  return response.data.message
}

const resolveChangePasswordEndpoint = (role: "student" | "tutor" = "student") =>
  role === "tutor" ? "/v1/auth/tutor/change-password" : "/v1/auth/student/change-password"

const changePassword = async (payload: ChangePasswordPayload, role: "student" | "tutor" = "student") => {
  const response = await authenticatedApi.post<BaseResponse<string>>(
    resolveChangePasswordEndpoint(role),
    payload,
  )
  return response.data.message
}

const getToken = async (code: string) => {
  const response = await publicApi.post<BaseResponse<{ accessToken: string; refreshToken: string }>>("/v1/auth/token", {
    authorizationCode: code,
  })
  return response.data
}

type LogoutOptions = {
  accessTokenOverride?: string | null
  skipAuthErrorHandler?: boolean
}

type AuthenticatedRequestConfig = AxiosRequestConfig & { skipAuthErrorHandler?: boolean }

const buildLogoutConfig = (options?: LogoutOptions): AuthenticatedRequestConfig => {
  const config: AuthenticatedRequestConfig = {}
  if (options?.accessTokenOverride) {
    config.headers = {
      ...(config.headers || {}),
      Authorization: `Bearer ${options.accessTokenOverride}`,
    }
  }
  if (options?.skipAuthErrorHandler ?? true) {
    config.skipAuthErrorHandler = true
  }
  return config
}

const logout = async (refreshToken: string, options?: LogoutOptions) => {
  const response = await authenticatedApi.post<BaseResponse<string>>(
    "/v1/auth/logout",
    {
      refreshToken,
    },
    buildLogoutConfig(options),
  )
  return response.data
}


type ThongTinDangKyGiaSuToiThieu = Pick<RegisterPayload, "email" | "password"> &
  Partial<Omit<RegisterPayload, "email" | "password">>

const registerTutor = async (payload: ThongTinDangKyGiaSuToiThieu) => {
  const duLieuGuiLen: Record<string, string> = {
    email: normalizeEmail(payload.email),
    password: payload.password,
  }

  if (payload.firstName) {
    duLieuGuiLen.firstName = payload.firstName
  }
  if (payload.lastName) {
    duLieuGuiLen.lastName = payload.lastName
  }
  if (payload.phone) {
    duLieuGuiLen.phone = payload.phone
  }
  if (payload.dateOfBirth) {
    duLieuGuiLen.dateOfBirth = payload.dateOfBirth
  }

  const response = await publicApi.post<BaseResponse<string>>("/v1/auth/tutor/register", duLieuGuiLen)
  return response.data.message
}

const sendTutorOtp = async (email: string) => {
  const response = await publicApi.post<BaseResponse<{ expiresAt?: string; resendRemaining?: number }>>(
    resolveOtpEndpoint("tutor", "send"),
    buildSendOtpPayload(email, "tutor"),
  )
  const data = response.data.data as { expiresAt?: string; resendRemaining?: number } | null
  const metadata: TutorOtpMetadata = {
    expiresAt: data?.expiresAt ?? null,
    resendRemaining: data?.resendRemaining ?? null,
  }
  return {
    message: response.data.message,
    metadata,
  }
}

const authService = {
  registerUser,
  verifyRegisterOtp,
  resendRegisterOtp,
  sendOtp,
  verifyOtpCode,
  resetPassword,
  changePassword,
  getToken,
  logout,
  registerTutor,
  sendTutorOtp
}

export default authService
