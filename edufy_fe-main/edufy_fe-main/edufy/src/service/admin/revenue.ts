import { authenticatedApi } from "../api";
import type { BaseResponse } from "@/src/type/response";
import type { Metadata } from "@/src/type/metadata";
import type { PageResponse } from "@/src/type/admin/session";
import type {
  RevenueChart,
  RevenueFilter,
  RevenueSummary,
  RevenueTableParams,
  StudentRevenueRow,
  TutorRevenueRow,
  PackageRevenueRow,
  SessionRevenueRow,
  RevenueExportPayload,
  RevenueTimeSeriesResponse,
  RevenueTimeSeriesFilter,
  RevenueComparisonResponse,
  RevenueComparisonFilter,
} from "@/src/type/admin/revenue";

const buildFilterParams = (params: RevenueFilter) => {
  const searchParams = new URLSearchParams();
  if (params.range) searchParams.set("range", params.range);
  if (params.from) searchParams.set("from", params.from);
  if (params.to) searchParams.set("to", params.to);
  return searchParams;
};

const buildTimeSeriesParams = (params: RevenueTimeSeriesFilter) => {
  const searchParams = buildFilterParams(params);
  if (params.groupBy) searchParams.set("groupBy", params.groupBy);
  return searchParams;
};

const buildTableParams = (params: RevenueTableParams) => {
  const searchParams = buildFilterParams(params);
  if (params.page != null) searchParams.set("page", String(params.page));
  if (params.size != null) searchParams.set("size", String(params.size));
  if (params.sort) searchParams.set("sort", params.sort);
  if (params.keyword) searchParams.set("q", params.keyword);
  return searchParams;
};

const buildPageResponse = <T>(
  payload: BaseResponse<T[]>,
  fallbackPage?: number,
  fallbackSize?: number,
): PageResponse<T> => {
  const items = payload.data ?? [];
  const metadata = (payload.metadata ?? {}) as Partial<Metadata>;
  const page = typeof metadata.page === "number" ? metadata.page : fallbackPage ?? 0;
  const size = typeof metadata.size === "number" ? metadata.size : fallbackSize ?? items.length;
  const totalElements = typeof metadata.total === "number" ? metadata.total : items.length;
  const totalPages = size > 0 ? Math.ceil(totalElements / size) : 0;

  return {
    content: items,
    totalElements,
    totalPages,
    page,
    size,
  };
};

const revenueAdminService = {
  async summary(filter: RevenueFilter = {}) {
    const searchParams = buildFilterParams(filter);
    const res = await authenticatedApi.get<BaseResponse<RevenueSummary>>(
      `/v1/admin/revenues/summary?${searchParams.toString()}`,
    );
    return res.data.data!;
  },

  async chart(filter: RevenueFilter = {}) {
    const searchParams = buildFilterParams(filter);
    const res = await authenticatedApi.get<BaseResponse<RevenueChart>>(
      `/v1/admin/revenues/chart?${searchParams.toString()}`,
    );
    return res.data.data!;
  },

  async timeseries(filter: RevenueTimeSeriesFilter = {}) {
    const searchParams = buildTimeSeriesParams(filter);
    const res = await authenticatedApi.get<BaseResponse<RevenueTimeSeriesResponse>>(
      `/v1/admin/revenues/timeseries?${searchParams.toString()}`,
    );
    return res.data.data!;
  },

  async comparison(filter: RevenueComparisonFilter) {
    const searchParams = buildTimeSeriesParams(filter);
    if (filter.compareTo) searchParams.set("compareTo", filter.compareTo);
    const res = await authenticatedApi.get<BaseResponse<RevenueComparisonResponse>>(
      `/v1/admin/revenues/comparison?${searchParams.toString()}`,
    );
    return res.data.data!;
  },

  async students(params: RevenueTableParams = {}) {
    const searchParams = buildTableParams(params);
    const res = await authenticatedApi.get<BaseResponse<StudentRevenueRow[]>>(
      `/v1/admin/revenues/students?${searchParams.toString()}`,
    );
    return buildPageResponse(res.data, params.page, params.size);
  },

  async tutors(params: RevenueTableParams = {}) {
    const searchParams = buildTableParams(params);
    const res = await authenticatedApi.get<BaseResponse<TutorRevenueRow[]>>(
      `/v1/admin/revenues/tutors?${searchParams.toString()}`,
    );
    return buildPageResponse(res.data, params.page, params.size);
  },

  async packages(params: RevenueTableParams = {}) {
    const searchParams = buildTableParams(params);
    const res = await authenticatedApi.get<BaseResponse<PackageRevenueRow[]>>(
      `/v1/admin/revenues/packages?${searchParams.toString()}`,
    );
    return buildPageResponse(res.data, params.page, params.size);
  },

  async sessions(params: RevenueTableParams = {}) {
    const searchParams = buildTableParams(params);
    const res = await authenticatedApi.get<BaseResponse<SessionRevenueRow[]>>(
      `/v1/admin/revenues/sessions?${searchParams.toString()}`,
    );
    return buildPageResponse(res.data, params.page, params.size);
  },

  async export(payload: RevenueExportPayload) {
    const searchParams = buildFilterParams(payload);
    if (payload.sort) searchParams.set("sort", payload.sort);
    if (payload.keyword) searchParams.set("q", payload.keyword);
    searchParams.set("type", payload.type);
    const res = await authenticatedApi.get<Blob>(
      `/v1/admin/revenues/export?${searchParams.toString()}`,
      { responseType: "blob" },
    );
    return res.data;
  },
};

export default revenueAdminService;
