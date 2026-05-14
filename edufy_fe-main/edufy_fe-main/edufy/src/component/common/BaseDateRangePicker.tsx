"use client";

import type React from "react";
import { forwardRef, useMemo } from "react";
import { type Dayjs } from "dayjs";

import { cn } from "@/src/lib/utils";
import BaseDatePicker from "@/src/component/common/BaseDatePicker";
import { FORMAT_UI } from "@/src/util/date";

type Props = Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "size" | "placeholder"> & {
  value?: [Dayjs | null, Dayjs | null];
  onChange?: (value: [Dayjs | null, Dayjs | null]) => void;
  format?: string;
  allowClear?: boolean;
  size?: "small" | "middle" | "large";
  inputReadOnly?: boolean;
  placeholder?: [string?, string?];
};

const BaseDateRangePicker = forwardRef<HTMLInputElement, Props>(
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
      ...rest
    },
    ref,
  ) => {
    const parsed = useMemo<[Dayjs | null, Dayjs | null]>(() => {
      const start = value?.[0] && value[0].isValid() ? value[0] : null;
      const end = value?.[1] && value[1].isValid() ? value[1] : null;
      return [start, end];
    }, [value]);

    const handleStartChange = (next: Dayjs | null) => {
      onChange?.([next, parsed[1]]);
    };

    const handleEndChange = (next: Dayjs | null) => {
      onChange?.([parsed[0], next]);
    };

    const handleClear = () => {
      onChange?.([null, null]);
    };

    return (
      <div className={cn("flex w-full items-center gap-2", className)}>
        <div className="flex-1">
          <BaseDatePicker
            ref={ref}
            value={parsed[0]}
            onChange={handleStartChange}
            format={format}
            placeholder={placeholder?.[0] ?? FORMAT_UI}
            allowClear={false}
            size={size}
            inputReadOnly={inputReadOnly}
            disabled={disabled}
            className="w-full"
            {...rest}
          />
        </div>
        <span className="text-slate-400">—</span>
        <div className="relative flex-1">
          <BaseDatePicker
            value={parsed[1]}
            onChange={handleEndChange}
            format={format}
            placeholder={placeholder?.[1] ?? FORMAT_UI}
            allowClear={false}
            size={size}
            inputReadOnly={inputReadOnly}
            disabled={disabled}
            className="w-full"
            {...rest}
          />
          {allowClear && (parsed[0] || parsed[1]) && !disabled && (
            <button
              type="button"
              onClick={handleClear}
              className="absolute inset-y-0 right-2 flex items-center text-slate-400 transition hover:text-slate-600"
              aria-label="Xóa khoảng ngày"
            >
              ×
            </button>
          )}
        </div>
      </div>
    );
  },
);

BaseDateRangePicker.displayName = "BaseDateRangePicker";

export default BaseDateRangePicker;
