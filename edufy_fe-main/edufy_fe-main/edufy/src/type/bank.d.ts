export interface BankInfo {
  name: string
  acqId: string
  shortName?: string | null
  logo?: string | null
}

export interface TutorBankAccount {
  bankName: string
  accountName: string
  accountNumber: string
  bankBin?: string | null
  shortName?: string | null
  logo?: string | null
}

export interface StudentBankAccount extends TutorBankAccount {}

export interface UpsertBankAccountPayload {
  bankName: string
  accountName: string
  accountNumber: string
  bankBin?: string | null
  shortName?: string | null
  logo?: string | null
}
