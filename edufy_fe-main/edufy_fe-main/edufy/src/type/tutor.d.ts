export interface TutorRegistrationPayload {
	email: string
	password: string
	firstName: string
	lastName: string
	phone: string
	dateOfBirth: string
}

export type TutorOtpStatus = "pending" | "verified" | "locked" | "expired"

export interface TutorOtpMetadata {
	expiresAt: string | null
	resendRemaining: number | null
}

export interface TutorOtpSession {
	email: string
	attemptsLeft: number
	resendQuota: number
	resendRemaining: number
	expiresAt: string | null
	status: TutorOtpStatus
}

export type TutorWebhookStatus = "idle" | "sending" | "succeeded" | "failed"

export type TutorExtractionFieldKey =
	| "firstName"
	| "lastName"
	| "dateOfBirth"
	| "gender"
	| "email"
	| "phone"
	| "address"
	| "strengths"
	| "weaknesses"
	| "workExperience"
	| "grades"
	| "subjects"

export type GenderOption = "male" | "female" | "other" | "prefer_not_to_say" | "unknown"

export type TutorExtractionFields = Record<TutorExtractionFieldKey, string>

export type TutorExtractionSource = "webhook" | "manual"

export type TutorExtractionSourceMap = Record<TutorExtractionFieldKey, TutorExtractionSource>

export type TutorSessionStatus =
	| "PENDING"
	| "CONFIRMED"
	| "CANCELLED_BY_STUDENT"
	| "CANCELLED_BY_TUTOR"
	| "COMPLETED"
	| "CANCELLED"

export type TutorCvUpload = {
	file: File | null
	fileName: string
	mimeType: string
	sizeBytes: number
	uploadedAt: string | null
	webhookStatus: TutorWebhookStatus
	retryCount: number
	lastWebhookError: string | null
}

export type TutorExtractionProfile = {
	fields: TutorExtractionFields
	sourceMap: TutorExtractionSourceMap
	missingFields: TutorExtractionFieldKey[]
	warnings: string[]
	receivedAt: string | null
	isReadyForReview: boolean
}

export type CertificateAsset = {
	id: string
	file: File
	fileName: string
	mimeType: "application/pdf" | "image/jpeg" | "image/png"
	sizeBytes: number
	uploadedAt: string
	persisted: boolean
}

export type SubmissionAudit = {
	id: string
	cvFileName: string
	webhookStatus: Exclude<TutorWebhookStatus, "idle">
	attempts: number
	lastTriedAt: string
	supportNotified: boolean
}

export type TutorCvExtractionPayload = Partial<TutorExtractionFields>

export type TutorCvExtractionResponse = TutorCvExtractionPayload & {
	data?: TutorCvExtractionPayload
	missingFields?: TutorExtractionFieldKey[]
	warnings?: string[]
	processedAt?: string | null
}

export type TutorCertificateUploadPayload = {
	certificates: CertificateAsset[]
	extraction: TutorExtractionProfile
}

export interface TutorDirectorySubject {
	id: string
	name: string
}

export interface TutorDirectoryItem {
	id: string
	firstName: string | null
	lastName: string | null
	fullName?: string | null
	avatar: string | null
	description: string | null
	subjects: TutorDirectorySubject[]
	email?: string | null
	username?: string | null
	phoneNumber?: string | null
	gender?: number | null
	address?: string | null
	pricePerHour?: number | null
	minPrice?: number | null
	maxPrice?: number | null
	rating?: number | null
	subscriptionBoostWeight?: number | null
	attachments?: string[] | null
	saved?: boolean | null
}

export interface TutorListResponse {
	items: TutorDirectoryItem[]
	total: number
	page: number
	size: number
}

export interface TopTutor extends TutorDirectoryItem {
	studentCount: number | null
	score?: number | null
	subscriptionBoostWeight?: number | null
	favouriteCount?: number | null
}

export interface TutorListQuery {
	page?: number
	size?: number
	name?: string | null
	subjectId?: string | null
	minPrice?: number | null
	maxPrice?: number | null
	date?: string | null
	startHour?: string | null
	endHour?: string | null
	sortDir?: "asc" | "desc"
}

export interface TutorDetailSession {
	id: string
	name: string
	date: string | null
	startHour: string | null
	endHour: string | null
	price: number | null
	subjectName: string | null
	status: TutorSessionStatus | null
}

export interface TutorDetail extends TutorDirectoryItem {
	description: string | null
	/**
	 * API chi tiết gia sư không còn trả về danh sách buổi học.
	 * Thuộc tính này chỉ hiện hữu ở một số endpoint nội bộ (admin).
	 */
	sessions?: TutorDetailSession[]
}

export interface TutorProfile {
	id: string
    username: string
    email: string
    dateOfBirth: string | null
    phoneNumber: string
    firstName: string
    lastName: string
    avatar: string
	description: string
	cvUrl: string
	address: string
	gender: number
	strength?: string | null
	weakness?: string | null
	experience?: string | null
}

export interface UpdateTutorProfilePayload {
	firstName?: string | null
	lastName?: string | null
	dateOfBirth?: string | null
	phoneNumber?: string | null
	address?: string | null
	description?: string | null
	avatar?: string | null
	gender?: number | null
	strength?: string | null
	weakness?: string | null
	experience?: string | null
}

export interface TutorRefundRequestPayload {
	note: string
}

export interface PersonalizedTutorRecommendation {
	id: string
	username: string | null
	email: string | null
	dateOfBirth: string | null
	phoneNumber: string | null
	firstName: string | null
	lastName: string | null
	avatar: string | null
	description: string | null
	cvUrl: string | null
	address: string | null
	gender: number | null
}

export type TutorEngagementStats = {
	tutorId: string
	recommendedCount: number
	boostedCount: number
	date: string | null
}
