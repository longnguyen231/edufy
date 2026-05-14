import axios from "axios"
import { authenticatedApi, publicApi } from "../api"
import type { BaseResponse } from "@/src/type/response"
import type {
    ContractTemplate,
    ContractDraftCreateResponse,
    ContractPreview,
    ContractSigningView,
    TutorContractStatusSummary,
    SignContractPayload
} from "@/src/type/contact"

type ContractLinkContext = {
    token?: string | null
    email?: string | null
}

export type HopDongDraftTrangThai =
  | { trangThai: "san-sang"; duLieu: Blob; thongDiep?: string }
  | { trangThai: "dang-cho"; thongDiep: string }

const trichXuatThongDiepTuData = async (duLieu: unknown): Promise<string | null> => {
  if (!duLieu) return null
  if (typeof duLieu === "string") return duLieu

  if (duLieu instanceof Blob) {
    try {
      const text = await duLieu.text()
      return text || null
    } catch {
      return null
    }
  }

  if (typeof duLieu === "object") {
    const obj = duLieu as Record<string, unknown>
    const msg = obj.message ?? obj.error
    if (typeof msg === "string") return msg
  }
  return null
}

const isBaseResponse = <T>(value: unknown): value is BaseResponse<T> => {
  return typeof value === "object" && value !== null && "status" in (value as Record<string, unknown>)
}

const buildContractParams = (context?: ContractLinkContext) => {
    const params: Record<string, string> = {}

    if (context?.token) params.token = context.token
    if (context?.email) params.email = context.email

    return params
}

export const contractApi = {
    async getTemplate(templateId: string) {
        const res = await publicApi.get<BaseResponse<ContractTemplate>>(
            `/contracts/template/${templateId}`
        )
        return res.data
    },

    async createDraft(payload: {
        tutorId: string
        templateId: string
        signatureUrl: string
    }): Promise<ContractDraftCreateResponse> {
        const res = await authenticatedApi.post<ContractDraftCreateResponse>(
            "/contracts/draft",
            payload
        )
        return res.data
    },

    async getDraftContract(contractId: string): Promise<HopDongDraftTrangThai> {
        try {
            const res = await authenticatedApi.get(
                `/contracts/draft/${encodeURIComponent(contractId)}`,
                {
                    responseType: "blob",
                    headers: {
                        Accept: "application/pdf, application/json",
                    },
                }
            )

            const contentType = String(res.headers?.["content-type"] ?? "")

            // 🆕 Nếu là PDF thì trả blob như cũ
            if (contentType.includes("application/pdf")) {
                return { trangThai: "san-sang", duLieu: res.data as Blob }
            }

            // 🆕 Nếu không phải PDF thì thử parse JSON để lấy draftPdfUrl
            const text = await (res.data as Blob).text()
            try {
                const json = JSON.parse(text)
                if (json.draftPdfUrl) {
                    const fullUrl = `${process.env.NEXT_PUBLIC_API_BASE_URL}${json.draftPdfUrl}`
                    // 🆕 Gọi HEAD kiểm tra file có tồn tại không
                    const check = await fetch(fullUrl, { method: "HEAD" })
                    if (check.ok) {
                        const blob = await (await fetch(fullUrl)).blob()
                        return { trangThai: "san-sang", duLieu: blob }
                    }
                }
            } catch {
                // không parse được → draft chưa sẵn sàng
            }

            const thongDiep = await trichXuatThongDiepTuData(res.data)
            return {
                trangThai: "dang-cho",
                thongDiep: thongDiep ?? "Hệ thống đang tạo hợp đồng...",
            }
        } catch (loi) {
            if (axios.isAxiosError(loi) && loi.response) {
                const { status, data } = loi.response
                if ([202, 404, 409, 425].includes(status)) {
                    const thongDiep = await trichXuatThongDiepTuData(data)
                    return {
                        trangThai: "dang-cho",
                        thongDiep: thongDiep ?? "Hệ thống đang tạo hợp đồng...",
                    }
                }
            }
            throw loi
        }
    },

    async getPreview(contractId: string) {
        const res = await authenticatedApi.get(`/contracts/preview/${contractId}`, {
            responseType: "text",
        })
        return res.data as string
    },

    async sign(contractId: string, tutorId: string, email?: string, file?: File) {
        const formData = new FormData()
        formData.append("tutorId", tutorId)
        if (email) formData.append("email", email)
        if (file) formData.append("signedFile", file)

        const res = await authenticatedApi.post(
            `/contracts/sign/${contractId}`,
            formData,
            {
                headers: {
                    "Content-Type": "multipart/form-data",
                },
            }
        )

        return res.data
    },

    async getContractForSigning(contractId: string, context?: ContractLinkContext) {
        const res = await publicApi.get<BaseResponse<ContractSigningView>>(
            `/contracts/${contractId}`,
            { params: buildContractParams(context) }
        )
        const data = res.data.data
        if (!data || !data.contractId) {
            throw new Error(res.data.message || "Dữ liệu hợp đồng không hợp lệ")
        }
        return data
    },

    // contractApi.ts
    async signContract(payload: SignContractPayload, context?: ContractLinkContext) {
        const res = await authenticatedApi.post<BaseResponse<ContractSigningView>>(
            `/contracts/sign-contract`,
            payload,
            {
                headers: { "Content-Type": "application/json" },
                params: buildContractParams(context),
            },
        )

        const body = res.data
        if (isBaseResponse<ContractSigningView>(body)) {
            if ((body.status ?? "").toLowerCase() === "success") {
                return body.data ?? null
            }
            throw new Error(body.message || "Không thể ký hợp đồng")
        }

        // Trường hợp BE trả về binary/không có status (legacy)
        return null
    },

    async getSignedContract(contractId: string, context?: ContractLinkContext) {
        const res = await authenticatedApi.get(
            `/contracts/get-signed-contract`,
            {
                params: {
                    contractId,
                    ...buildContractParams(context),
                },
                responseType: "blob",
            }
        )
        return res.data as Blob
    },

    async finalizeContract(contractId: string, context?: ContractLinkContext) {
        const payload: Record<string, string> = { contractId }

        const res = await authenticatedApi.post(`/contracts/finalize-contract`, payload, {
            headers: { "Content-Type": "application/json" },
            params: buildContractParams(context),
        })
        return res.data
    },

    async getTutorContractStatus(tutorId: string) {
        const res = await authenticatedApi.get<BaseResponse<TutorContractStatusSummary>>(
            `/contracts/tutor/${tutorId}`,
        )
        return res.data.data
    },
}

export default contractApi
