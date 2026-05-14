"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Filter } from "lucide-react";

export type PickerOption = { value: string; label: string };

type PickerDropdownProps = {
  label: string;
  options: PickerOption[];
  value: string | string[];
  onChange: (value: string | string[]) => void;
  disabled?: boolean;
  placeholder?: string;
  searchable?: boolean;
  className?: string;
  multiple?: boolean;
};

const PickerDropdown = ({
  label,
  options,
  value,
  onChange,
  disabled,
  placeholder,
  searchable = true,
  className = "",
  multiple = false,
}: PickerDropdownProps) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [search, setSearch] = useState("");
  const selectedValues = Array.isArray(value) ? value : value ? [value] : [];
  const selectedSet = new Set(selectedValues);
  const firstLabel = options.find((option) => selectedSet.has(option.value))?.label;
  const selectedLabel =
    multiple && selectedSet.size > 1
      ? `${selectedSet.size} lựa chọn`
      : firstLabel ?? placeholder ?? label;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filtered = options.filter((option) => option.label.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className={`relative ${className}`} ref={containerRef}>
      <button
        type="button"
        onClick={() => !disabled && setOpen((prev) => !prev)}
        disabled={disabled}
        className="flex h-12 w-full items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-600 shadow-sm transition hover:border-primary/60 hover:text-primary disabled:cursor-not-allowed disabled:opacity-60"
      >
        <Filter className="h-4 w-4 text-slate-400" />
        <span className="truncate">{label}</span>
        <span className="flex-1 truncate text-sm font-semibold text-slate-900 text-right">{selectedLabel}</span>
        <ChevronDown className={`h-4 w-4 text-slate-400 transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="absolute z-[100001] mt-2 w-full min-w-[240px] rounded-2xl border border-slate-100 bg-white/95 p-2 text-left shadow-xl backdrop-blur">
          {searchable && (
            <div className="mb-2">
              <input
                autoFocus
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700 focus:border-primary focus:outline-none"
                placeholder="Tìm kiếm..."
              />
            </div>
          )}
          <div className="max-h-64 space-y-1 overflow-y-auto pr-1">
            {filtered.map((option) => {
              const active = selectedSet.has(option.value);
              return (
                <button
                  type="button"
                  key={option.value}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm transition ${
                    active ? "bg-primary/10 text-primary" : "text-slate-700 hover:bg-slate-50"
                  }`}
                  onClick={() => {
                    if (multiple) {
                      const next = new Set(selectedSet);
                      if (active) {
                        next.delete(option.value);
                      } else {
                        next.add(option.value);
                      }
                      onChange(Array.from(next));
                    } else {
                      onChange(option.value);
                      setOpen(false);
                      setSearch("");
                    }
                  }}
                >
                  <span className="truncate">{option.label}</span>
                  {active && <span className="text-xs font-semibold text-primary">Đang dùng</span>}
                </button>
              );
            })}
            {filtered.length === 0 && <div className="px-3 py-2 text-sm text-slate-500">Không có lựa chọn.</div>}
          </div>
        </div>
      )}
    </div>
  );
};

export default PickerDropdown;
