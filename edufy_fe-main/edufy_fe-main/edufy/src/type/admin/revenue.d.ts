import type { PageResponse } from "./session";

export type RevenueRange = "WEEK" | "MONTH" | "QUARTER" | "YEAR" | "CUSTOM";
export type RevenueGroupBy = "DAY" | "WEEK" | "MONTH" | "QUARTER" | "YEAR";
export type RevenueCompareTo = "PREVIOUS_PERIOD" | "PREVIOUS_YEAR";

export interface RevenueRangeWindow {
  from: string;
  to: string;
  groupBy: RevenueGroupBy;
}

export interface RevenueKpi {
  period: string;
  from: string;
  to: string;
  sessionRevenue: number;
  subscriptionRevenue: number;
  netRevenue: number;
  orderCount: number;
  transactionCount: number;
}

export interface RevenueDistributionSlice {
  label: string;
  amount: number;
}

export interface RevenueSummary {
  periods: RevenueKpi[];
  distribution: RevenueDistributionSlice[];
  generatedAt: string;
}

export interface RevenueChartPoint {
  bucket: string;
  label: string;
  sessionRevenue: number;
  subscriptionRevenue: number;
  netRevenue: number;
}

export interface RevenueChart {
  range: RevenueRange;
  from: string;
  to: string;
  points: RevenueChartPoint[];
  distribution: RevenueDistributionSlice[];
}

export interface RevenueSeriesPoint {
  bucket: string;
  label: string;
  bucketStart?: string;
  sessionRevenue: number;
  subscriptionRevenue: number;
  netRevenue: number;
}

export interface RevenueTimeSeriesResponse {
  range: RevenueRangeWindow;
  series: RevenueSeriesPoint[];
}

export interface RevenueAggregate {
  sessionRevenue: number;
  subscriptionRevenue: number;
  netRevenue: number;
}

export interface RevenueDelta {
  sessionDelta: number;
  subscriptionDelta: number;
  netDelta: number;
  netDeltaRate?: number | null;
}

export interface RevenueGrowthKpi {
  label: string;
  bucket?: string | null;
  value: number;
  delta?: number | null;
  deltaRate?: number | null;
}

export interface RevenueComparisonResponse {
  range: RevenueRangeWindow;
  compareRange: RevenueRangeWindow;
  current: RevenueAggregate;
  previous: RevenueAggregate;
  delta: RevenueDelta;
  currentSeries: RevenueSeriesPoint[];
  compareSeries: RevenueSeriesPoint[];
  growthKpis: RevenueGrowthKpi[];
}

export interface RevenueFilter {
  range?: RevenueRange;
  from?: string;
  to?: string;
}

export interface RevenueTimeSeriesFilter {
  range?: RevenueRange;
  from?: string;
  to?: string;
  groupBy?: RevenueGroupBy;
}

export interface RevenueComparisonFilter extends RevenueTimeSeriesFilter {
  compareTo?: RevenueCompareTo;
}

export interface RevenueTableParams extends RevenueFilter {
  page?: number;
  size?: number;
  sort?: string;
  keyword?: string;
}

export interface StudentRevenueRow {
  studentId: string;
  studentName: string;
  totalRevenue: number;
  refundedAmount: number;
  netRevenue: number;
  sessionCount: number;
  lastSessionDate?: string | null;
}

export interface TutorRevenueRow {
  tutorId: string;
  tutorName: string;
  totalRevenue: number;
  refundedAmount: number;
  netRevenue: number;
  completedSessions: number;
  lastSessionDate?: string | null;
}

export interface PackageRevenueRow {
  planId: string;
  planName: string;
  purchaseCount: number;
  totalRevenue: number;
  lastPurchaseAt?: string | null;
}

export interface SessionRevenueRow {
  sessionId: string;
  sessionName: string;
  date?: string | null;
  startHour?: string | null;
  endHour?: string | null;
  tutorId?: string | null;
  tutorName?: string | null;
  studentId?: string | null;
  studentName?: string | null;
  price?: number | null;
  status?: string | null;
  orderStatus?: string | null;
  paymentStatus?: string | null;
}

export interface RevenueExportPayload extends RevenueFilter {
  sort?: string;
  keyword?: string;
  type: "students" | "tutors" | "packages" | "sessions";
}

export interface RevenueTableResponse<T> extends PageResponse<T> {}
