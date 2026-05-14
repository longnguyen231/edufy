// Bổ sung tạm thời để hỗ trợ các API của date-fns mà gói @types/date-fns chưa mô tả.
declare module "date-fns" {
  export type DateFnsDateInput = Date | string | number

  export interface Locale {
    code?: string
    formatDistance?: (...args: unknown[]) => string
    formatRelative?: (...args: unknown[]) => string
    localize?: Record<string, unknown>
    formatLong?: Record<string, unknown>
    match?: Record<string, unknown>
    options?: {
      weekStartsOn?: number
      firstWeekContainsDate?: number
    }
  }

  export interface FormatOptions {
    locale?: Locale
    weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6
    firstWeekContainsDate?: number
    useAdditionalWeekYearTokens?: boolean
    useAdditionalDayOfYearTokens?: boolean
  }

  export interface FormatDistanceOptions {
    locale?: Locale
    addSuffix?: boolean
    includeSeconds?: boolean
  }

  export interface ParseOptions {
    locale?: Locale
    weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6
    firstWeekContainsDate?: number
    useAdditionalWeekYearTokens?: boolean
    useAdditionalDayOfYearTokens?: boolean
  }

  export function parseISO(argument: DateFnsDateInput): Date
  export function parse(
    dateString: string,
    formatString: string,
    referenceDate: DateFnsDateInput,
    options?: ParseOptions,
  ): Date
  export function format(date: DateFnsDateInput, format: string, options?: FormatOptions): string
  export function formatDistanceToNow(date: DateFnsDateInput, options?: FormatDistanceOptions): string
  export function isValid(date: DateFnsDateInput): boolean
}

declare module "date-fns/parseISO" {
  import type { DateFnsDateInput } from "date-fns"
  export function parseISO(argument: DateFnsDateInput): Date
}

declare module "date-fns/locale" {
  import type { Locale } from "date-fns"
  export const vi: Locale
}

declare module "date-fns/locale/vi" {
  import type { Locale } from "date-fns"
  export const vi: Locale
  export default vi
}
