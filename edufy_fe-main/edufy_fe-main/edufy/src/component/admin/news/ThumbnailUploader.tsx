"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { useS3Upload } from "@/src/hook/useS3Upload";

interface ThumbnailUploaderProps {
  value?: string | null;
  onChange: (url: string | null) => void;
  onUploadingChange?: (uploading: boolean) => void;
}

const ThumbnailUploader = ({ value, onChange, onUploadingChange }: ThumbnailUploaderProps) => {
  const { file, progress, handleChange, handleUpload, resetUpload } = useS3Upload();
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const MAX_SIZE_BYTES = 6 * 1024 * 1024; // 6MB

  const displayImage = previewUrl ?? (value && value.length > 0 ? value : null);

  useEffect(() => {
    if (!file) return;

    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
    setIsUploading(true);
    onUploadingChange?.(true);
    let isCancelled = false;

    const uploadImage = async () => {
      try {
        const uploadedUrl = await handleUpload();
        if (isCancelled) return;
        onChange(uploadedUrl);
        toast.success("Đã tải ảnh thumbnail");
        setPreviewUrl(null);
        resetUpload();
      } catch (error) {
        if (isCancelled) return;
        const message = error instanceof Error ? error.message : "Không thể tải ảnh lên.";
        toast.error("Tải ảnh thất bại", { description: message });
        setPreviewUrl(null);
        resetUpload();
      } finally {
        if (!isCancelled) {
          setIsUploading(false);
          onUploadingChange?.(false);
        }
      }
    };

    uploadImage();

    return () => {
      isCancelled = true;
      URL.revokeObjectURL(objectUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file]);

  const handlePickFile = () => {
    fileInputRef.current?.click();
  };

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const pickedFile = event.target.files?.[0];
    if (!pickedFile) return;

    const isImage = pickedFile.type?.startsWith("image/");
    if (!isImage) {
      toast.error("Định dạng không hợp lệ", { description: "Chỉ hỗ trợ ảnh PNG/JPG/JPEG/WebP." });
      event.target.value = "";
      return;
    }

    if (pickedFile.size > MAX_SIZE_BYTES) {
      toast.error("Ảnh quá lớn", { description: "Dung lượng tối đa 6MB." });
      event.target.value = "";
      return;
    }

    handleChange(event);
  };

  const handleRemoveImage = () => {
    if (isUploading) return;
    setPreviewUrl(null);
    onChange(null);
    resetUpload();
  };

  return (
    <div className="space-y-2">
      <label className="text-sm font-medium text-slate-600 dark:text-slate-200">Ảnh thumbnail</label>
      <div className="space-y-4 rounded-2xl border border-gray-100 bg-white/90 p-4 shadow-sm dark:border-white/10 dark:bg-gray-900">
        {displayImage ? (
          <div className="relative h-48 w-full overflow-hidden rounded-xl border border-slate-100 dark:border-white/10">
            <Image src={displayImage} alt="Thumbnail preview" fill sizes="(max-width:768px) 100vw, 50vw" className="object-cover" />
          </div>
        ) : (
          <div className="flex h-48 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 text-center text-sm text-slate-500">
            <p>Chưa có ảnh thumbnail</p>
            <p className="text-xs text-slate-400">Khuyến nghị tỷ lệ 16:9</p>
          </div>
        )}

        {isUploading && (
          <div>
            <div className="mb-1 text-xs font-medium text-slate-500">Đang tải lên {progress}%</div>
            <div className="h-2 rounded-full bg-slate-200">
              <div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handlePickFile}
            disabled={isUploading}
            className="rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-600 disabled:cursor-not-allowed disabled:bg-brand-300"
          >
            {displayImage ? "Thay ảnh" : "Chọn ảnh"}
          </button>
          {displayImage && (
            <button
              type="button"
              onClick={handleRemoveImage}
              disabled={isUploading}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:border-slate-300 hover:text-slate-800 disabled:cursor-not-allowed disabled:opacity-60 dark:border-white/10 dark:text-white/80"
            >
              Xóa ảnh
            </button>
          )}
          <p className="text-xs text-slate-500">Hỗ trợ PNG, JPG, WebP, tối đa 6MB.</p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/jpg,image/webp"
          className="hidden"
          onChange={handleInputChange}
        />
      </div>
    </div>
  );
};

export default ThumbnailUploader;
