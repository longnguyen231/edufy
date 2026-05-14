export interface ContractTemplate {
  id: string
  title: string
  content: string
  version: string
  createdAt: string
  updatedAt: string
}

export interface ContractDraftCreateResponse {
  contractId: string
  contractStatus: "draft" | "signed" | "rejected"
  contractTemplateId: string
}


export interface ContractSigningView {
  contractId: string
  contractStatus: string
  contractTemplateId: string
  templateTitle: string
  templateContent: string
  skipRegistrationStep?: boolean
  tutorId: string
  tutorFirstName: string | null
  tutorLastName: string | null
  tutorEmail: string | null
  tutorPhone: string | null
  tutorDob: string | null
  tutorAddress: string | null
  createdDate: string
  signedPdfUrl: string | null
  partyAName?: string | null
  partyARepresentative?: string | null
  partyAAddress?: string | null
  partyAPhone?: string | null
  partyBFullName?: string | null
  partyBBirthYear?: string | null
  partyBAddress?: string | null
  partyBPhone?: string | null
  contractNumber?: string | null
  contractDate?: string | null
  contractLocation?: string | null
  contractStartDate?: string | null
  contractEndDate?: string | null
  contractSubjects?: string | null
  contractClass?: string | null
  contractStudentName?: string | null
  contractSchedule?: string | null
  contractRate?: string | null
  contractValue?: string | null
  paymentAccount?: string | null
  contractEffectiveDate?: string | null
  contractExpirationDate?: string | null
  contractPaymentMethod?: string | null
  signatureUrls?: Record<string, string> | null
}

export interface ContractPreview {
  contractId: string
  contractTemplateId: string
  tutorId: string
  content: string        
  signatureUrl: string
  tutorName: string
  tutorEmail: string
  createdAt: string
}


export interface SignContractRequest {
  contractId: string
  agreed: boolean
}

export interface SignContractPayload {
  contractId: string
  signature: string
  signerRole: string
  contractValue?: number
  paymentAccount?: string
  effectiveDate?: string
  endDate?: string
}

export interface TutorContractStatusSummary {
  contractId: string
  tutorId: string
  status: string
}
