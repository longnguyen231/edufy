import { authenticatedApi } from "./api"
import type { BaseResponse } from "@/src/type/response"
import type {
  BankInfo,
  StudentBankAccount,
  TutorBankAccount,
  UpsertBankAccountPayload,
} from "@/src/type/bank"

const mapBankAccount = (payload: Partial<TutorBankAccount> | null | undefined): TutorBankAccount | null => {
  if (!payload) {
    return null
  }
  if (
    typeof payload.bankName !== "string" ||
    typeof payload.accountName !== "string" ||
    typeof payload.accountNumber !== "string"
  ) {
    return null
  }
  return {
    bankName: payload.bankName,
    accountName: payload.accountName,
    accountNumber: payload.accountNumber,
    bankBin: typeof payload.bankBin === "string" ? payload.bankBin : null,
    shortName: typeof payload.shortName === "string" ? payload.shortName : null,
    logo: typeof payload.logo === "string" ? payload.logo : null,
  }
}

const bankService = {
  async getBanks(): Promise<BankInfo[]> {
    const response = await authenticatedApi.get<BaseResponse<BankInfo[] | null>>("/v1/banks")
    return response.data.data ?? []
  },
  async getTutorPayrollBankAccount(): Promise<TutorBankAccount | null> {
    const response = await authenticatedApi.get<BaseResponse<Partial<TutorBankAccount> | null>>(
      "/v1/banks/tutor",
    )
    return mapBankAccount(response.data.data)
  },
  async getTutorBankAccount(): Promise<TutorBankAccount | null> {
    const response = await authenticatedApi.get<BaseResponse<Partial<TutorBankAccount> | null>>(
      "/v1/banks/tutor",
    )
    return mapBankAccount(response.data.data)
  },
  async updateTutorBankAccount(payload: UpsertBankAccountPayload): Promise<void> {
    await authenticatedApi.put("/v1/banks/tutor", payload)
  },
  async getStudentBankAccount(): Promise<StudentBankAccount | null> {
    const response = await authenticatedApi.get<BaseResponse<Partial<StudentBankAccount> | null>>("/v1/banks/student")
    return mapBankAccount(response.data.data) as StudentBankAccount | null
  },
  async updateStudentBankAccount(payload: UpsertBankAccountPayload): Promise<void> {
    await authenticatedApi.put("/v1/banks/student", payload)
  },
}

export default bankService
