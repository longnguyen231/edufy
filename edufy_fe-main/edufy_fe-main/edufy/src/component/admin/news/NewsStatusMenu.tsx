"use client";

import { useMemo } from "react";
import type { AdminNewsStatus } from "@/src/type/admin/news";

const STATUS_LABELS: Record<AdminNewsStatus, string> = {
  DRAFT: "Nháp",
  PUBLISHED: "Đã xuất bản",
  ARCHIVED: "Lưu trữ",
};

interface NewsStatusMenuProps {
  value: AdminNewsStatus;
  onChange: (status: AdminNewsStatus) => void;
  disabled?: boolean;
}

const NewsStatusMenu = ({ value, onChange, disabled }: NewsStatusMenuProps) => {
  const options = useMemo<AdminNewsStatus[]>(() => ["DRAFT", "PUBLISHED", "ARCHIVED"], []);

  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value as AdminNewsStatus)}
      disabled={disabled}
      className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200 disabled:cursor-not-allowed disabled:opacity-60 dark:border-white/10 dark:bg-gray-900 dark:text-white"
    >
      {options.map((status) => (
        <option key={status} value={status}>
          {STATUS_LABELS[status]}
        </option>
      ))}
    </select>
  );
};

export default NewsStatusMenu;
