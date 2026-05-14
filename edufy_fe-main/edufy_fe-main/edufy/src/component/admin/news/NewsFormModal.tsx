// "use client";

// import { useEffect, useState } from "react";
// import { Controller, useForm } from "react-hook-form";

// import RichTextEditor from "@/src/component/admin/common/RichTextEditor";
// import Button from "@/src/component/admin/ui/button/Button";
// import { Modal } from "@/src/component/admin/ui/modal";
// import { useCreateNews, useUpdateNews } from "@/src/hook/admin/useNews";
// import type { AdminNewsDetail } from "@/src/type/admin/news";
// import ThumbnailUploader from "./ThumbnailUploader";

// type FormState = {
//   title: string;
//   slug: string;
//   summary: string;
//   contentHtml: string;
//   thumbnailUrl: string;
//   isFeatured: boolean;
// };

// const INITIAL_FORM_STATE: FormState = {
//   title: "",
//   slug: "",
//   summary: "",
//   contentHtml: "",
//   thumbnailUrl: "",
//   isFeatured: false,
// };

// interface NewsFormModalProps {
//   mode: "create" | "edit";
//   isOpen: boolean;
//   onClose: () => void;
//   initialData?: AdminNewsDetail | null;
//   isLoading?: boolean;
// }

// const NewsFormModal = ({ mode, isOpen, onClose, initialData, isLoading = false }: NewsFormModalProps) => {
//   const { register, control, handleSubmit, reset, watch, setValue } = useForm<FormState>({
//     defaultValues: INITIAL_FORM_STATE,
//   });
//   const createMutation = useCreateNews();
//   const updateMutation = useUpdateNews();
//   const [isThumbnailUploading, setThumbnailUploading] = useState(false);

//   const thumbnailValue = watch("thumbnailUrl");

//   const isEdit = mode === "edit";
//   const isSubmitting =
//     createMutation.isPending || updateMutation.isPending || isThumbnailUploading;

//   useEffect(() => {
//     if (!isOpen) {
//       reset(INITIAL_FORM_STATE);
//       createMutation.reset();
//       updateMutation.reset();
//       setThumbnailUploading(false);
//       return;
//     }

//     if (isEdit && initialData) {
//       reset({
//         title: initialData.title ?? "",
//         slug: initialData.slug ?? "",
//         summary: initialData.summary ?? "",
//         contentHtml: initialData.contentHtml ?? "",
//         thumbnailUrl: initialData.thumbnailUrl ?? "",
//         isFeatured: Boolean(initialData.isFeatured),
//       });
//     } else {
//       reset(INITIAL_FORM_STATE);
//     }
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, [isEdit, initialData, isOpen, reset]);

//   const onSubmit = handleSubmit(async (values) => {
//     const payload = {
//       title: values.title.trim(),
//       slug: values.slug.trim() || undefined,
//       summary: values.summary.trim() || undefined,
//       contentHtml: values.contentHtml?.trim() || undefined,
//       thumbnailUrl: values.thumbnailUrl.trim() || undefined,
//       isFeatured: values.isFeatured,
//     };

//     try {
//       if (isEdit && initialData) {
//         await updateMutation.mutateAsync({ id: initialData.id, payload });
//       } else {
//         await createMutation.mutateAsync(payload);
//       }
//       onClose();
//     } catch (_) {
//       // errors handled within hooks
//     }
//   });

//   const titleText = isEdit ? "Chỉnh sửa bài viết" : "Tạo bài viết mới";

//   return (
//     <Modal isOpen={isOpen} onClose={onClose} className="mx-auto w-full max-w-3xl rounded-3xl bg-white shadow-2xl dark:bg-gray-900">
//       <form onSubmit={onSubmit} className="space-y-6 p-6">
//         <div>
//           <h2 className="text-lg font-semibold text-slate-800 dark:text-white">{titleText}</h2>
//           <p className="text-sm text-slate-500 dark:text-slate-300">
//             {isEdit ? "Cập nhật thông tin và nội dung bài viết." : "Nhập nội dung cho bài viết mới."}
//           </p>
//         </div>

//         {isEdit && isLoading ? (
//           <p className="text-sm text-slate-500">Đang tải dữ liệu bài viết...</p>
//         ) : (
//           <div className="grid gap-4 md:grid-cols-2">
//             <div className="space-y-1">
//               <label className="text-sm font-medium text-slate-600 dark:text-slate-200">Tiêu đề *</label>
//               <input
//                 {...register("title", { required: true })}
//                 className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100 dark:border-white/10 dark:bg-gray-900 dark:text-white"
//                 placeholder="Nhập tiêu đề"
//                 required
//               />
//             </div>

//             <div className="space-y-1">
//               <label className="text-sm font-medium text-slate-600 dark:text-slate-200">Slug</label>
//               <input
//                 {...register("slug")}
//                 className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100 dark:border-white/10 dark:bg-gray-900 dark:text-white"
//                 placeholder="ví dụ: tin-tuc-moi"
//               />
//             </div>

//             <div className="space-y-1 md:col-span-2">
//               <label className="text-sm font-medium text-slate-600 dark:text-slate-200">Tóm tắt</label>
//               <textarea
//                 {...register("summary")}
//                 className="min-h-[80px] w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100 dark:border-white/10 dark:bg-gray-900 dark:text-white"
//                 placeholder="Tóm tắt ngắn gọn nội dung"
//               />
//             </div>

//             <div className="md:col-span-2">
//               <ThumbnailUploader
//                 value={thumbnailValue}
//                 onChange={(url) => setValue("thumbnailUrl", url ?? "", { shouldDirty: true })}
//                 onUploadingChange={setThumbnailUploading}
//               />
//             </div>

//             <div className="flex items-center gap-2">
//               <Controller
//                 control={control}
//                 name="isFeatured"
//                 render={({ field }) => (
//                   <input
//                     type="checkbox"
//                     checked={field.value}
//                     onChange={(event) => field.onChange(event.target.checked)}
//                     className="h-4 w-4 rounded border-gray-300 text-brand-500 focus:ring-brand-400"
//                   />
//                 )}
//               />
//               <span className="text-sm font-medium text-slate-600 dark:text-slate-200">Đánh dấu nổi bật</span>
//             </div>

//             <div className="md:col-span-2">
//               <Controller
//                 control={control}
//                 name="contentHtml"
//                 render={({ field }) => (
//                   <RichTextEditor
//                     label="Nội dung bài viết"
//                     placeholder="Nhập nội dung hiển thị công khai"
//                     value={field.value}
//                     onChange={field.onChange}
//                   />
//                 )}
//               />
//             </div>
//           </div>
//         )}

//         <div className="flex items-center justify-end gap-3">
//           <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
//             Hủy
//           </Button>
//           <Button type="submit" disabled={isSubmitting}>
//             {isThumbnailUploading
//               ? "Đang tải ảnh..."
//               : isSubmitting
//                 ? "Đang lưu..."
//                 : isEdit
//                   ? "Lưu thay đổi"
//                   : "Tạo mới"}
//           </Button>
//         </div>
//       </form>
//     </Modal>
//   );
// };

// export default NewsFormModal;

"use client";

import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";

import RichTextEditor from "@/src/component/admin/common/RichTextEditor";
import Button from "@/src/component/admin/ui/button/Button";
import { Modal } from "@/src/component/admin/ui/modal";
import { useCreateNews, useUpdateNews } from "@/src/hook/admin/useNews";
import type { AdminNewsDetail } from "@/src/type/admin/news";
import ThumbnailUploader from "./ThumbnailUploader";

type FormState = {
  title: string;
  slug: string;
  summary: string;
  contentHtml: string;
  thumbnailUrl: string;
  isFeatured: boolean;
};

const INITIAL_FORM_STATE: FormState = {
  title: "",
  slug: "",
  summary: "",
  contentHtml: "",
  thumbnailUrl: "",
  isFeatured: false,
};

interface NewsFormModalProps {
  mode: "create" | "edit";
  isOpen: boolean;
  onClose: () => void;
  initialData?: AdminNewsDetail | null;
  isLoading?: boolean;
}

const NewsFormModal = ({
  mode,
  isOpen,
  onClose,
  initialData,
  isLoading = false,
}: NewsFormModalProps) => {
  const { register, control, handleSubmit, reset, watch, setValue } =
    useForm<FormState>({
      defaultValues: INITIAL_FORM_STATE,
    });

  const createMutation = useCreateNews();
  const updateMutation = useUpdateNews();
  const [isThumbnailUploading, setThumbnailUploading] = useState(false);

  const thumbnailValue = watch("thumbnailUrl");

  const isEdit = mode === "edit";
  const isSubmitting =
    createMutation.isPending || updateMutation.isPending || isThumbnailUploading;

  useEffect(() => {
    if (!isOpen) {
      reset(INITIAL_FORM_STATE);
      createMutation.reset();
      updateMutation.reset();
      setThumbnailUploading(false);
      return;
    }

    if (isEdit && initialData) {
      reset({
        title: initialData.title ?? "",
        slug: initialData.slug ?? "",
        summary: initialData.summary ?? "",
        contentHtml: initialData.contentHtml ?? "",
        thumbnailUrl: initialData.thumbnailUrl ?? "",
        isFeatured: Boolean(initialData.isFeatured),
      });
    } else {
      reset(INITIAL_FORM_STATE);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEdit, initialData, isOpen, reset]);

  const onSubmit = handleSubmit(async (values) => {
    const payload = {
      title: values.title.trim(),
      slug: values.slug.trim() || undefined,
      summary: values.summary.trim() || undefined,
      contentHtml: values.contentHtml?.trim() || undefined,
      thumbnailUrl: values.thumbnailUrl.trim() || undefined,
      isFeatured: values.isFeatured,
    };

    try {
      if (isEdit && initialData) {
        await updateMutation.mutateAsync({ id: initialData.id, payload });
      } else {
        await createMutation.mutateAsync(payload);
      }
      onClose();
    } catch (_) {
      // errors handled trong hook
    }
  });

  const titleText = isEdit ? "Chỉnh sửa bài viết" : "Tạo bài viết mới";

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      className="
        mx-auto
        w-full
        max-w-4xl
        max-h-[90vh]
        overflow-y-auto    /* <== QUAN TRỌNG: cho phép cuộn toàn modal */
        rounded-3xl
        bg-white
        shadow-2xl
        dark:bg-gray-900
      "
      overlayClassName="fixed inset-0 h-full w-full bg-slate-900/30 backdrop-blur-sm"
    >
      <form onSubmit={onSubmit} className="space-y-6 p-6">
        {/* HEADER */}
        <div>
          <h2 className="text-lg font-semibold text-slate-800 dark:text-white">
            {titleText}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-300">
            {isEdit
              ? "Cập nhật thông tin và nội dung bài viết."
              : "Nhập nội dung cho bài viết mới."}
          </p>
        </div>

        {isEdit && isLoading ? (
          <p className="text-sm text-slate-500">Đang tải dữ liệu bài viết...</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {/* Tiêu đề */}
            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-600 dark:text-slate-200">
                Tiêu đề *
              </label>
              <input
                {...register("title", { required: true })}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100 dark:border-white/10 dark:bg-gray-900 dark:text-white"
                placeholder="Nhập tiêu đề"
                required
              />
            </div>

            {/* Slug */}
            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-600 dark:text-slate-200">
                Slug
              </label>
              <input
                {...register("slug")}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100 dark:border-white/10 dark:bg-gray-900 dark:text-white"
                placeholder="ví dụ: tin-tuc-moi"
              />
            </div>

            {/* Tóm tắt */}
            <div className="space-y-1 md:col-span-2">
              <label className="text-sm font-medium text-slate-600 dark:text-slate-200">
                Tóm tắt
              </label>
              <textarea
                {...register("summary")}
                className="min-h-[80px] w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100 dark:border-white/10 dark:bg-gray-900 dark:text-white"
                placeholder="Tóm tắt ngắn gọn nội dung"
              />
            </div>

            {/* Thumbnail */}
            <div className="md:col-span-2">
              <ThumbnailUploader
                value={thumbnailValue}
                onChange={(url) =>
                  setValue("thumbnailUrl", url ?? "", { shouldDirty: true })
                }
                onUploadingChange={setThumbnailUploading}
              />
            </div>

            {/* Featured */}
            <div className="flex items-center gap-2 md:col-span-2">
              <Controller
                control={control}
                name="isFeatured"
                render={({ field }) => (
                  <input
                    type="checkbox"
                    checked={field.value}
                    onChange={(event) => field.onChange(event.target.checked)}
                    className="h-4 w-4 rounded border-gray-300 text-brand-500 focus:ring-brand-400"
                  />
                )}
              />
              <span className="text-sm font-medium text-slate-600 dark:text-slate-200">
                Đánh dấu nổi bật
              </span>
            </div>

            {/* Nội dung */}
            <div className="md:col-span-2">
              <Controller
                control={control}
                name="contentHtml"
                render={({ field: { value, onChange } }) => (
                  <RichTextEditor
                    label="Nội dung bài viết"
                    placeholder="Nhập nội dung hiển thị công khai"
                    value={value ?? ""}
                    onChange={onChange}
                  />
                )}
              />
            </div>
          </div>
        )}

        {/* FOOTER */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Hủy
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isThumbnailUploading
              ? "Đang tải ảnh..."
              : isSubmitting
              ? "Đang lưu..."
              : isEdit
              ? "Lưu thay đổi"
              : "Tạo mới"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default NewsFormModal;
