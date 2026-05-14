"use client";

import type React from "react";
import { forwardRef, useEffect, useMemo, useRef, useState } from "react";
import dayjs, { type Dayjs } from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";

import { cn } from "@/src/lib/utils";
import { FORMAT_UI } from "@/src/util/date";

dayjs.extend(customParseFormat);

type Props = Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "size"> & {
  value?: Dayjs | null;
  onChange?: (value: Dayjs | null) => void;
  format?: string;
  allowClear?: boolean;
  size?: "small" | "middle" | "large";
  inputReadOnly?: boolean;
  getPopupContainer?: (trigger: HTMLElement | null) => HTMLElement | null;
  popupStyle?: React.CSSProperties;
};

const DAY_LABELS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

const BaseDatePicker = forwardRef<HTMLInputElement, Props>(
  (
    {
      value,
      onChange,
      format = FORMAT_UI,
      allowClear = true,
      size = "middle",
      placeholder,
      className,
      inputReadOnly = false,
      disabled,
      getPopupContainer,
      popupStyle,
      ...rest
    },
    ref,
  ) => {
    const parsedValue = useMemo(() => (value && value.isValid() ? value : null), [value]);
    const [inputValue, setInputValue] = useState(() =>
      parsedValue ? parsedValue.format(format) : "",
    );
    const [open, setOpen] = useState(false);
    const [viewMonth, setViewMonth] = useState(() => parsedValue ?? dayjs());
    const containerRef = useRef<HTMLDivElement | null>(null);
    const [dropdownDirection, setDropdownDirection] = useState<"down" | "up">("down");
    const popupRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
      setInputValue(parsedValue ? parsedValue.format(format) : "");
      if (parsedValue) setViewMonth(parsedValue);
    }, [parsedValue, format]);

    useEffect(() => {
      const handleClickOutside = (event: MouseEvent) => {
        if (!containerRef.current) return;
        if (!containerRef.current.contains(event.target as Node)) {
          setOpen(false);
        }
      };
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
      const raw = event.target.value;
      const digitsOnly = raw.replace(/\D/g, "").slice(0, 8);
      const formatted = [digitsOnly.slice(0, 2), digitsOnly.slice(2, 4), digitsOnly.slice(4, 8)]
        .filter((segment) => segment.length > 0)
        .join("/");

      setInputValue(formatted);

      if (!formatted) {
        onChange?.(null);
        return;
      }

      const parsed = dayjs(formatted, format, true);
      if (parsed.isValid()) {
        onChange?.(parsed);
        setViewMonth(parsed);
      }
    };

    const handleSelectDay = (day: Dayjs) => {
      onChange?.(day);
      setInputValue(day.format(format));
      setViewMonth(day);
      setOpen(false);
    };

    const handleClear = () => {
      setInputValue("");
      onChange?.(null);
      setOpen(false);
    };

    const daysInCalendar = useMemo(() => {
      const startOfMonth = viewMonth.startOf("month");
      const offsetFromMonday = (startOfMonth.day() + 6) % 7; // convert Sunday=0 to Monday=0
      const startOfGrid = startOfMonth.subtract(offsetFromMonday, "day");
      const days: Dayjs[] = [];
      for (let i = 0; i < 42; i++) {
        days.push(startOfGrid.add(i, "day"));
      }
      return days;
    }, [viewMonth]);

    const sizeClasses =
      size === "small"
        ? "h-9 text-sm px-3"
        : size === "large"
          ? "h-11 text-base px-4"
          : "h-10 text-sm px-3";

    const popupHost = getPopupContainer?.(containerRef.current) ?? containerRef.current;


    return (
      <div className="relative inline-flex w-full" ref={containerRef}>
        <input
          ref={ref}
          value={inputValue}
          onChange={handleInputChange}
          onFocus={() => {
            if (!disabled) {
              setOpen(true);

              setTimeout(() => {
                if (!containerRef.current) return;

                const rect = containerRef.current.getBoundingClientRect();
                const spaceBelow = window.innerHeight - rect.bottom;
                const spaceAbove = rect.top;

                if (spaceBelow < 320 && spaceAbove > spaceBelow) {
                  setDropdownDirection("up");
                } else {
                  setDropdownDirection("down");
                }
              }, 0);
            }
          }}

          type="text"
          inputMode="numeric"
          placeholder={placeholder ?? format}
          autoComplete="off"
          readOnly={inputReadOnly}
          disabled={disabled}
          className={cn(
            "w-full rounded-lg border border-slate-200 bg-white text-slate-700 shadow-inner transition focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200 dark:border-white/10 dark:bg-white/[0.02] dark:text-white",
            allowClear ? "pr-9" : "pr-3",
            sizeClasses,
            className,
          )}
          {...rest}
        />
        {allowClear && !!inputValue && !disabled && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute inset-y-0 right-2 flex items-center text-slate-400 transition hover:text-slate-600"
            aria-label="Xóa ngày đã chọn"
          >
            ×
          </button>
        )}

        {open && popupHost && (
          <div
            ref={popupRef}
            className={cn(
              "absolute z-20 w-full min-w-[250px] rounded-2xl border border-slate-200 bg-white p-3 shadow-xl dark:border-white/10 dark:bg-slate-900 transition",
              dropdownDirection === "down" ? "top-full mt-2" : "bottom-full mb-2"
            )}
            style={popupStyle}
          >

            <div className="mb-3 flex items-center justify-between text-sm font-semibold text-slate-700 dark:text-white">
              <button
                type="button"
                className="rounded-lg px-2 py-1 text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10"
                onClick={() => setViewMonth((prev) => prev.subtract(1, "month"))}
              >
                ‹
              </button>
              <span>{viewMonth.format("MM/YYYY")}</span>
              <button
                type="button"
                className="rounded-lg px-2 py-1 text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10"
                onClick={() => setViewMonth((prev) => prev.add(1, "month"))}
              >
                ›
              </button>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold uppercase text-slate-400 dark:text-slate-300">
              {DAY_LABELS.map((label) => (
                <span key={label} className="py-1">
                  {label}
                </span>
              ))}
            </div>
            <div className="mt-1 grid grid-cols-7 gap-1">
              {daysInCalendar.map((day) => {
                const isCurrentMonth = day.month() === viewMonth.month();
                const isSelected = parsedValue ? day.isSame(parsedValue, "date") : false;
                return (
                  <button
                    type="button"
                    key={day.toString()}
                    onClick={() => handleSelectDay(day)}
                    className={cn(
                      "h-9 w-full rounded-lg text-sm transition",
                      isSelected
                        ? "bg-brand-500 text-white shadow-sm"
                        : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/10",
                      !isCurrentMonth && "text-slate-400 dark:text-slate-500",
                    )}
                  >
                    {day.format("DD")}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  },
);

BaseDatePicker.displayName = "BaseDatePicker";

export default BaseDatePicker;
