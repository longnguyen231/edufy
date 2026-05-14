import { format, isValid, parse, parseISO } from "date-fns"

import type {
	CertificateAsset,
	TutorCvExtractionResponse,
	TutorCvUpload,
	TutorExtractionFieldKey,
	TutorExtractionProfile,
	TutorExtractionSourceMap,
	TutorWebhookStatus,
} from "@/src/type/tutor"

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024
export const MAX_CERTIFICATES = 10

export const TUTOR_VERIFICATION_REQUIRED_MESSAGE = "Bạn cần xác thực email gia sư trước khi nộp CV."

export const ALLOWED_CV_MIME_TYPES = [
	"application/pdf",
	"application/vnd.openxmlformats-officedocument.wordprocessingml.document",
	"application/msword",
] as const

export const ALLOWED_CERTIFICATE_MIME_TYPES = [
	"application/pdf",
	"image/jpeg",
	"image/png",
] as const

export const TUTOR_EXTRACTION_FIELD_KEYS: TutorExtractionFieldKey[] = [
	"firstName",
	"lastName",
	"dateOfBirth",
	"gender",
	"email",
	"phone",
	"address",
	"strengths",
	"weaknesses",
	"workExperience",
	"grades",
	"subjects",
]

export const OPTIONAL_EXTRACTION_FIELD_KEYS: TutorExtractionFieldKey[] = [
	"strengths",
	"weaknesses",
	"workExperience",
]

const OPTIONAL_EXTRACTION_FIELD_SET = new Set(OPTIONAL_EXTRACTION_FIELD_KEYS)

export const TUTOR_REQUIRED_EXTRACTION_FIELD_KEYS = TUTOR_EXTRACTION_FIELD_KEYS.filter(
	(key) => !OPTIONAL_EXTRACTION_FIELD_SET.has(key),
) as TutorExtractionFieldKey[]

export const isOptionalExtractionField = (key: TutorExtractionFieldKey): boolean =>
	OPTIONAL_EXTRACTION_FIELD_SET.has(key)

export const isRequiredExtractionField = (key: TutorExtractionFieldKey): boolean =>
	!isOptionalExtractionField(key)

export const createInitialCvUpload = (): TutorCvUpload => ({
	file: null,
	fileName: "",
	mimeType: "",
	sizeBytes: 0,
	uploadedAt: null,
	webhookStatus: "idle",
	retryCount: 0,
	lastWebhookError: null,
})

const createEmptyFields = () =>
	TUTOR_EXTRACTION_FIELD_KEYS.reduce<Record<TutorExtractionFieldKey, string>>(
		(acc, key) => {
			acc[key] = ""
			return acc
		},
		{} as Record<TutorExtractionFieldKey, string>,
	)

const createDefaultSourceMap = () =>
	TUTOR_EXTRACTION_FIELD_KEYS.reduce<TutorExtractionSourceMap>((acc, key) => {
		acc[key] = "webhook"
		return acc
	}, {} as TutorExtractionSourceMap)

export const createInitialExtractionProfile = (): TutorExtractionProfile => ({
	fields: createEmptyFields(),
	sourceMap: createDefaultSourceMap(),
	missingFields: [],
	warnings: [],
	receivedAt: null,
	isReadyForReview: false,
})

export const createManualExtractionProfile = (): TutorExtractionProfile => ({
	fields: createEmptyFields(),
	sourceMap: TUTOR_EXTRACTION_FIELD_KEYS.reduce<TutorExtractionSourceMap>((acc, key) => {
		acc[key] = "manual"
		return acc
	}, {} as TutorExtractionSourceMap),
	missingFields: TUTOR_REQUIRED_EXTRACTION_FIELD_KEYS.slice(),
	warnings: [],
	receivedAt: null,
	isReadyForReview: true,
})

export const isAllowedMimeType = (
	file: File,
	allowed: readonly string[],
): boolean => allowed.includes(file.type)

export const isAllowedSize = (file: File, maxBytes = MAX_FILE_SIZE_BYTES): boolean =>
	file.size <= maxBytes

export const validateCvFile = (file: File): string | null => {
	if (!isAllowedMimeType(file, ALLOWED_CV_MIME_TYPES)) {
		return "Định dạng CV không được hỗ trợ. Vui lòng dùng PDF, DOCX hoặc DOC."
	}

	if (!isAllowedSize(file)) {
		return "CV vượt quá 10MB. Vui lòng nén hoặc chọn tệp khác."
	}

	return null
}

export const validateCertificateFile = (file: File): string | null => {
	if (!isAllowedMimeType(file, ALLOWED_CERTIFICATE_MIME_TYPES)) {
		return "Chỉ hỗ trợ chứng chỉ định dạng PDF, JPG hoặc PNG."
	}

	if (!isAllowedSize(file)) {
		return "Tệp chứng chỉ vượt quá 10MB. Vui lòng chọn tệp nhỏ hơn."
	}

	return null
}

export const mapExtractionResponseToProfile = (
	response: TutorCvExtractionResponse,
	previousProfile?: TutorExtractionProfile,
): TutorExtractionProfile => {
	const baseProfile = previousProfile ?? createInitialExtractionProfile()

	const nextFields = { ...baseProfile.fields }
	const nextSourceMap: TutorExtractionSourceMap = { ...baseProfile.sourceMap }

	const payload = response.data ?? response

	TUTOR_EXTRACTION_FIELD_KEYS.forEach((key) => {
		const value = payload?.[key]
		if (typeof value === "string" && value.trim().length > 0) {
			nextFields[key] = key === "dateOfBirth" ? normalizeDateField(value) : value
			nextSourceMap[key] = "webhook"
		}
	})

	return {
		fields: nextFields,
		sourceMap: nextSourceMap,
		missingFields: (response.missingFields ?? []).filter(isRequiredExtractionField),
		warnings: response.warnings ?? [],
		receivedAt: response.processedAt ?? null,
		isReadyForReview: true,
	}
}

const normalizeDateField = (raw: string): string => {
	const trimmed = raw.trim()
	if (!trimmed) return ""

	const isoCandidate = parseISO(trimmed)
	if (isValid(isoCandidate)) {
		return format(isoCandidate, "yyyy-MM-dd")
	}

	const patterns = [
		"dd/MM/yyyy",
		"MM/dd/yyyy",
		"dd-MM-yyyy",
		"MM-dd-yyyy",
	] as const

	for (const pattern of patterns) {
		const parsed = parse(trimmed, pattern, new Date())
		if (isValid(parsed)) {
			return format(parsed, "yyyy-MM-dd")
		}
	}

	return ""
}

export const updateProfileField = (
	profile: TutorExtractionProfile,
	field: TutorExtractionFieldKey,
	value: string,
): TutorExtractionProfile => {
	const sanitizedMissingFields = profile.missingFields.filter(isRequiredExtractionField)
	if (!isRequiredExtractionField(field)) {
		return {
			...profile,
			fields: {
				...profile.fields,
				[field]: value,
			},
			sourceMap: {
				...profile.sourceMap,
				[field]: "manual",
			},
			missingFields: sanitizedMissingFields,
		}
	}

	const trimmed = value.trim()
	const nextMissing = trimmed
		? sanitizedMissingFields.filter((item) => item !== field)
		: sanitizedMissingFields.includes(field)
			? sanitizedMissingFields
			: [...sanitizedMissingFields, field]

	return {
		...profile,
		fields: {
			...profile.fields,
			[field]: value,
		},
		sourceMap: {
			...profile.sourceMap,
			[field]: "manual",
		},
		missingFields: nextMissing,
	}
}

export const resetWebhookStatus = (
	upload: TutorCvUpload,
	status: TutorWebhookStatus,
	errorMessage: string | null,
): TutorCvUpload => ({
	...upload,
	webhookStatus: status,
	retryCount: status === "failed" ? upload.retryCount + 1 : upload.retryCount,
	lastWebhookError: errorMessage,
})

const generateId = () =>
(typeof crypto !== "undefined" && "randomUUID" in crypto
	? crypto.randomUUID()
	: `tutor-${Math.random().toString(36).slice(2, 11)}`)

export const createCertificateAsset = (file: File): CertificateAsset => ({
	id: generateId(),
	file,
	fileName: file.name,
	mimeType: file.type as CertificateAsset["mimeType"],
	sizeBytes: file.size,
	uploadedAt: new Date().toISOString(),
	persisted: false,
})

export const filterCertificatesById = (
	certificates: CertificateAsset[],
	id: string,
): CertificateAsset[] => certificates.filter((item) => item.id !== id)

export const buildSubmissionAuditEntry = (
	fileName: string,
	status: TutorWebhookStatus,
	attempts: number,
	errorMessage: string | null,
) => ({
	id: generateId(),
	cvFileName: fileName,
	webhookStatus: status === "idle" ? "failed" : status,
	attempts,
	lastTriedAt: new Date().toISOString(),
	supportNotified: Boolean(errorMessage),
})
