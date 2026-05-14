"use client";

import dayjs, { type Dayjs } from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";

dayjs.extend(customParseFormat);

export const FORMAT_UI = "DD/MM/YYYY";
export const FORMAT_API = "YYYY-MM-DD";

export const parseDate = (value?: string | null, format = FORMAT_UI): Dayjs | null => {
  if (!value) return null;
  const parsed = dayjs(value, [format, FORMAT_API], true);
  if (parsed.isValid()) {
    return parsed;
  }
  const fallback = dayjs(value);
  return fallback.isValid() ? fallback : null;
};

export const toApiDate = (value: Dayjs | null): string | null => {
  if (!value || !value.isValid()) return null;
  return value.format(FORMAT_API);
};

export const toUiDate = (value: Dayjs | null): string | null => {
  if (!value || !value.isValid()) return null;
  return value.format(FORMAT_UI);
};

export const fromApiDate = (value?: string | null): Dayjs | null => parseDate(value, FORMAT_API);

export type { Dayjs };
