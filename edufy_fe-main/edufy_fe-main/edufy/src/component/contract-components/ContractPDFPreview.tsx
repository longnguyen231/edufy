// import type { ReactNode } from "react"

// export type TrangThaiTaiHopDong = "dang-tai" | "dang-cho" | "loi" | "san-sang"

// type ContractPDFPreviewProps = {
//   pdfUrl: string | null
//   trangThai: TrangThaiTaiHopDong
//   thongDiep?: string | null
//   hanhDongThuLai?: ReactNode
//   className?: string
//   khongVien?: boolean
// }

// export default function ContractPDFPreview({
//   pdfUrl,
//   trangThai,
//   thongDiep,
//   hanhDongThuLai,
//   className = "",
//   khongVien = false
// }: ContractPDFPreviewProps) {
//   // 🆕 New logic: hiển thị trạng thái tải PDF draft và nhúng file khi sẵn sàng
//   const lopPhuCoVien =
//     "relative flex h-full w-full items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white"
//   const lopPhuKhongVien =
//     "relative flex h-full w-full items-center justify-center overflow-hidden rounded-lg bg-white"
//   const lopPhu = khongVien ? lopPhuKhongVien : lopPhuCoVien

//   if (trangThai === "san-sang" && pdfUrl) {
//     return (
//       <div className={`${lopPhu} ${className}`.trim()}>
//         <embed
//           src={pdfUrl}
//           type="application/pdf"
//           className="h-full w-full rounded-lg object-cover"
//           style={{ pointerEvents: "none" }}
//         />
//       </div>
//     )
//   }

//   const noiDungThongDiep =
//     thongDiep ?? (trangThai === "dang-cho" ? "Hệ thống đang tạo hợp đồng..." : "Đang tải hợp đồng...")

//   return (
//     <div className={`${lopPhu} ${className}`.trim()}>
//       <div className="space-y-3 text-center">
//         <p className="text-sm text-slate-600">{noiDungThongDiep}</p>
//         {trangThai === "loi" && hanhDongThuLai}
//       </div>
//     </div>
//   )
// }

"use client";

import type { ReactNode } from "react";
import dynamic from "next/dynamic";
import type { ThongTinThayDoiChuKy, ToaDoTrenTrang } from "./PDFSignatureCanvasCore";

export type TrangThaiTaiHopDong = "dang-tai" | "dang-cho" | "loi" | "san-sang";

type ContractPDFPreviewProps = {
  pdfUrl: string | null;
  trangThai: TrangThaiTaiHopDong;
  thongDiep?: string | null;
  hanhDongThuLai?: ReactNode;
  className?: string;
  khongVien?: boolean;
  interactive?: boolean;
  signatureDataUrl?: string | null;
  onPositionChange?: (thongTin: ThongTinThayDoiChuKy) => void;
  initialPosition?: ToaDoTrenTrang | null;
  signatureWidthRatio?: number;
};

// 👇 import PDFSignatureCanvas bằng dynamic để tắt SSR
const PDFSignatureCanvas = dynamic(() => import("./PDFSignatureCanvasCore"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center text-sm text-slate-600">
      Đang tải trình xem PDF...
    </div>
  ),
});

export default function ContractPDFPreview({
  pdfUrl,
  trangThai,
  thongDiep,
  hanhDongThuLai,
  className = "",
  khongVien = false,
  interactive = false,
  signatureDataUrl = null,
  onPositionChange,
  initialPosition,
  signatureWidthRatio = 0.3,
}: ContractPDFPreviewProps) {
  const lopPhuCoVien =
    "relative flex h-[75vh] w-full items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white";
  const lopPhuKhongVien =
    "relative flex h-[75vh] w-full items-center justify-center overflow-hidden rounded-lg bg-white";
  const lopPhu = khongVien ? lopPhuKhongVien : lopPhuCoVien;

  if (trangThai === "san-sang" && pdfUrl) {
    if (interactive) {
      return (
        <div className={`${lopPhu} ${className}`.trim()}>
          <PDFSignatureCanvas
            pdfUrl={pdfUrl}
            signatureDataUrl={signatureDataUrl}
            signatureWidthRatio={signatureWidthRatio}
            onPositionChange={onPositionChange}
            initialPosition={initialPosition ?? undefined}
            className="h-full w-full"
          />
        </div>
      );
    }

    return (
      <div className={`${lopPhu} ${className}`.trim()}>
        <embed
          src={pdfUrl}
          type="application/pdf"
          className="h-full w-full rounded-lg object-cover"
          style={{ pointerEvents: "none" }}
        />
      </div>
    );
  }

  const noiDungThongDiep =
    thongDiep ??
    (trangThai === "dang-cho" ? "Hệ thống đang tạo hợp đồng..." : "Đang tải hợp đồng...");

  return (
    <div className={`${lopPhu} ${className}`.trim()}>
      <div className="space-y-3 text-center">
        <p className="text-sm text-slate-600">{noiDungThongDiep}</p>
        {trangThai === "loi" && hanhDongThuLai}
      </div>
    </div>
  );
}
