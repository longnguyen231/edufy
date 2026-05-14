import authenticatedApi from "./api"
import type { BaseResponse } from "@/src/type/response"

type PresignRequestPayload = {
    fileName: string
    contentType: string
    contentLength: string
    directory?: string | null
}

type PresignUploadResponse = {
    uploadUrl: string
    fileUrl: string
    key: string
    expiresAt: string
    headers?: Record<string, string> | null
    method?: string | null
}

const requestPresignUrl = async (payload: PresignRequestPayload): Promise<PresignUploadResponse> => {
    const response = await authenticatedApi.post<BaseResponse<PresignUploadResponse>>("/v1/s3/presign", payload)
    const data = response.data.data
    if (!data) {
        throw new Error("Máy chủ không trả về thông tin presign hợp lệ.")
    }
    return data
}

/**
 * Upload file to S3 using presigned URL
 * @param file - File to upload
 * @param options - Upload options
 * @returns Promise with fileUrl and key
 */
export const uploadFileToS3 = async (
    file: File,
    options?: {
        directory?: string | null
        onProgress?: (percent: number) => void
    }
): Promise<{ fileUrl: string; key: string }> => {
    const data = await requestPresignUrl({
        fileName: file.name,
        contentType: file.type,
        contentLength: file.size.toString(),
        directory: options?.directory ?? null,
    })

    const { uploadUrl, fileUrl, method, headers, key } = data
    if (!uploadUrl || !fileUrl) {
        throw new Error("Phản hồi từ máy chủ không hợp lệ.")
    }
    if (method !== "PUT") {
        throw new Error(`Phương thức tải lên ${method} chưa được hỗ trợ.`)
    }

    await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest()
        xhr.open(method, uploadUrl)

        const headerEntries = Object.entries(headers ?? {})

        const hasContentTypeHeader = headerEntries.some(([key]) => key.toLowerCase() === "content-type")
        if (!hasContentTypeHeader) {
            xhr.setRequestHeader("Content-Type", file.type || "application/octet-stream")
        }

        const forbiddenHeaders = new Set(["content-length", "host"])

        headerEntries.forEach(([key, value]) => {
            if (typeof value !== "string") {
                return
            }
            const normalizedKey = key.toLowerCase()
            if (forbiddenHeaders.has(normalizedKey)) {
                return
            }
            xhr.setRequestHeader(key, value)
        })

        xhr.upload.onprogress = (event) => {
            if (event.lengthComputable && event.total > 0) {
                const percent = Math.round((event.loaded / event.total) * 100)
                const clampedPercent = Math.min(100, Math.max(0, percent))
                if (options?.onProgress) {
                    options.onProgress(clampedPercent)
                }
            }
        }

        xhr.onload = () => {
            if (xhr.status >= 200 && xhr.status < 300) {
                resolve()
            } else {
                reject(new Error(`Tải tệp lên thất bại (mã ${xhr.status}).`))
            }
        }

        xhr.onerror = () => {
            reject(new Error("Không thể kết nối tới S3 để tải tệp lên."))
        }

        xhr.send(file)
    })

    return { fileUrl, key }
}
