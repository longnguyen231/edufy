export interface SupportRequestPayload {
  fullName: string
  phone: string
  email: string
  message: string
}

export interface SupportRequest {
  id?: string
  status?: string
  fullName?: string
  phone?: string
  email?: string
  message?: string
}
