import { useMemo } from "react";
import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import type { UseQueryResult } from "@tanstack/react-query";
import revenueAdminService from "@/src/service/admin/revenue";
import type {
  RevenueChart,
  RevenueComparisonFilter,
  RevenueComparisonResponse,
  RevenueFilter,
  RevenueSummary,
  RevenueTableParams,
  RevenueTimeSeriesFilter,
  RevenueTimeSeriesResponse,
} from "@/src/type/admin/revenue";
import type { PageResponse } from "@/src/type/admin/session";
import type {
  StudentRevenueRow,
  TutorRevenueRow,
  PackageRevenueRow,
  SessionRevenueRow,
} from "@/src/type/admin/revenue";

export const useRevenueSummary = (filter: RevenueFilter, options?: { enabled?: boolean }) => {
  const params = useMemo(() => filter, [filter]);
  return useQuery<RevenueSummary>({
    queryKey: ["revenue-summary", params],
    queryFn: () => revenueAdminService.summary(params),
    enabled: options?.enabled,
  });
};

export const useRevenueChart = (filter: RevenueFilter) => {
  const params = useMemo(() => filter, [filter]);
  return useQuery<RevenueChart>({
    queryKey: ["revenue-chart", params],
    queryFn: () => revenueAdminService.chart(params),
  });
};

export const useRevenueTimeseries = (filter: RevenueTimeSeriesFilter) => {
  const params = useMemo(() => filter, [filter]);
  return useQuery<RevenueTimeSeriesResponse>({
    queryKey: ["revenue-timeseries", params],
    queryFn: () => revenueAdminService.timeseries(params),
  });
};

export const useRevenueComparison = (filter?: RevenueComparisonFilter) => {
  const params = useMemo(() => filter, [filter]);
  return useQuery<RevenueComparisonResponse>({
    queryKey: ["revenue-comparison", params],
    queryFn: () => revenueAdminService.comparison(params as RevenueComparisonFilter),
    enabled: !!params,
  });
};

export const useStudentRevenue = (
  params: RevenueTableParams,
): UseQueryResult<PageResponse<StudentRevenueRow>> => {
  return useQuery<PageResponse<StudentRevenueRow>>({
    queryKey: ["revenue-students", params],
    queryFn: () => revenueAdminService.students(params),
    placeholderData: keepPreviousData,
  });
};

export const useTutorRevenue = (params: RevenueTableParams): UseQueryResult<PageResponse<TutorRevenueRow>> => {
  return useQuery<PageResponse<TutorRevenueRow>>({
    queryKey: ["revenue-tutors", params],
    queryFn: () => revenueAdminService.tutors(params),
    placeholderData: keepPreviousData,
  });
};

export const usePackageRevenue = (
  params: RevenueTableParams,
): UseQueryResult<PageResponse<PackageRevenueRow>> => {
  return useQuery<PageResponse<PackageRevenueRow>>({
    queryKey: ["revenue-packages", params],
    queryFn: () => revenueAdminService.packages(params),
    placeholderData: keepPreviousData,
  });
};

export const useSessionRevenue = (
  params: RevenueTableParams,
): UseQueryResult<PageResponse<SessionRevenueRow>> => {
  return useQuery<PageResponse<SessionRevenueRow>>({
    queryKey: ["revenue-sessions", params],
    queryFn: () => revenueAdminService.sessions(params),
    placeholderData: keepPreviousData,
  });
};

export const useRevenueExport = () => {
  return useMutation({
    mutationFn: revenueAdminService.export,
    onSuccess: (blob) => {
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "revenue.xlsx";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    },
  });
};
