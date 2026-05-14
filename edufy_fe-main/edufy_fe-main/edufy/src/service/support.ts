import { authenticatedApi, publicApi } from "./api"

import type { BaseResponse } from "@/src/type/response"
import type { SupportRequest, SupportRequestPayload } from "@/src/type/support"

type SubmitSupportOptions = {
  authenticated?: boolean
}

const submitSupportRequest = async (
  payload: SupportRequestPayload,
  options: SubmitSupportOptions = {},
) => {
  const client = options.authenticated ? authenticatedApi : publicApi
  const response = await client.post<BaseResponse<SupportRequest | null>>("/v1/supports", payload)
  return response.data.data ?? null
}

const supportService = {
  submitSupportRequest,
}

export default supportService
