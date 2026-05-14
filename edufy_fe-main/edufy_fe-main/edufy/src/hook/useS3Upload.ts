import { useCallback, useState } from "react"
import { uploadFileToS3 as uploadToS3 } from "../service/s3Upload"

export function useS3Upload() {
  const [file, setFile] = useState<File | null>(null)
  const [progress, setProgress] = useState(0)
  const [uploadedUrl, setUploadedUrl] = useState("")

  const handleChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setFile(event.target.files?.[0] ?? null)
    setProgress(0)
    setUploadedUrl("")
  }, [])

  const resetUpload = useCallback(() => {
    setFile(null)
    setProgress(0)
    setUploadedUrl("")
  }, [])

  const handleUpload = useCallback(
    async (directory?: string | null, overrideFile?: File | null): Promise<string> => {
      const targetFile = overrideFile ?? file
      if (!targetFile) {
        throw new Error("Vui lòng chọn file trước khi tải lên.")
      }

      const { fileUrl } = await uploadToS3(targetFile, {
        directory,
        onProgress: (percent) => setProgress(percent),
      })

      setUploadedUrl(fileUrl)
      if (!overrideFile) {
        setFile(null)
      }
      return fileUrl
    },
    [file],
  )

  return { file, progress, uploadedUrl, handleChange, handleUpload, resetUpload }
}
