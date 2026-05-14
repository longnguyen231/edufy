"use client";

import dynamic from "next/dynamic";
import { useMemo } from "react";
import "react-quill/dist/quill.snow.css";

const ReactQuill = dynamic(() => import("react-quill"), {
  ssr: false,
});

interface RichTextEditorProps {
  label?: string;
  placeholder?: string;
  value?: string;
  onChange: (value: string) => void;
}

const toolbarOptions = [
  [{ header: [1, 2, 3, false] }],
  ["bold", "italic", "underline"],
  [{ list: "ordered" }, { list: "bullet" }],
  [{ align: [] }],
  ["link"],
  ["clean"],
];

const RichTextEditor = ({ label, placeholder, value, onChange }: RichTextEditorProps) => {
  const modules = useMemo(
    () => ({
      toolbar: toolbarOptions,
    }),
    [],
  );

  return (
    <div className="space-y-2">
      {label && <label className="text-sm font-medium text-slate-600 dark:text-slate-200">{label}</label>}
      <div className="overflow-hidden rounded-2xl border border-slate-200 shadow-sm focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-100 dark:border-white/10">
        <ReactQuill
          theme="snow"
          value={value ?? ""}
          onChange={onChange}
          modules={modules}
          placeholder={placeholder}
          className="min-h-[240px]"
        />
      </div>
    </div>
  );
};

export default RichTextEditor;
