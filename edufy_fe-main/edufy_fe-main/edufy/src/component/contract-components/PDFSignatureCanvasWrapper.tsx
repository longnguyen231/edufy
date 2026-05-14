"use client";

import dynamic from "next/dynamic";

const PDFSignatureCanvas = dynamic(() => import("./PDFSignatureCanvasCore"), {
  ssr: false, // ⚡ quan trọng
  loading: () => (
    <div className="flex h-48 items-center justify-center text-sm text-slate-600">
      Đang tải PDF...
    </div>
  )
});

export default PDFSignatureCanvas;
