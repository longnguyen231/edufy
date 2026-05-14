import { authenticatedApi } from "../api";
import type { BaseResponse } from "@/src/type/response";
import type {
  AdminNewsCreatePayload,
  AdminNewsDetail,
  AdminNewsFilterParams,
  AdminNewsStatus,
  AdminNewsSummary,
  AdminNewsUpdatePayload,
  PageResponse,
} from "@/src/type/admin/news";
import type { DeletePayload } from "@/src/type/common";

const buildSearchParams = (params: AdminNewsFilterParams) => {
  const searchParams = new URLSearchParams();

  if (params.keyword) searchParams.set("keyword", params.keyword);
  if (params.status) searchParams.set("status", params.status);
  if (typeof params.isFeatured === "boolean") searchParams.set("isFeatured", String(params.isFeatured));
  if (params.fromPublishedAt) searchParams.set("fromPublishedAt", params.fromPublishedAt);
  if (params.toPublishedAt) searchParams.set("toPublishedAt", params.toPublishedAt);
  if (params.authorId) searchParams.set("authorId", params.authorId);

  searchParams.set("page", String(params.page ?? 0));
  searchParams.set("size", String(params.size ?? 20));
  searchParams.set("sort", params.sort ?? "createdDate,DESC");

  return searchParams;
};

const defaultPageResponse = <T>(): PageResponse<T> => ({
  content: [],
  totalElements: 0,
  totalPages: 0,
  page: 0,
  size: 0,
});

const getDataOrThrow = <T>(response: BaseResponse<T>): T => {
  if (response.data == null) {
    throw new Error(response.message ?? "Không nhận được dữ liệu từ máy chủ");
  }
  return response.data;
};

const adminNewsService = {
  async getAdminNewsList(params: AdminNewsFilterParams) {
    const query = buildSearchParams(params);
    const res = await authenticatedApi.get<BaseResponse<PageResponse<AdminNewsSummary>>>(
      `/v1/admin/news?${query.toString()}`,
    );
    return res.data.data ?? defaultPageResponse<AdminNewsSummary>();
  },

  async getAdminNewsDetail(id: string) {
    const res = await authenticatedApi.get<BaseResponse<AdminNewsDetail>>(`/v1/admin/news/${id}`);
    return getDataOrThrow(res.data);
  },

  async createNews(payload: AdminNewsCreatePayload) {
    const res = await authenticatedApi.post<BaseResponse<AdminNewsDetail>>("/v1/admin/news", payload);
    return getDataOrThrow(res.data);
  },

  async updateNews(id: string, payload: AdminNewsUpdatePayload) {
    const res = await authenticatedApi.put<BaseResponse<AdminNewsDetail>>(`/v1/admin/news/${id}`, payload);
    return getDataOrThrow(res.data);
  },

  async changeNewsStatus(id: string, newStatus: AdminNewsStatus) {
    await authenticatedApi.patch<BaseResponse<null>>(`/v1/admin/news/${id}/status`, {
      newStatus,
    });
  },

  async toggleNewsFeatured(id: string, isFeatured: boolean) {
    await authenticatedApi.patch<BaseResponse<null>>(`/v1/admin/news/${id}/featured`, {
      isFeatured,
    });
  },

  async deleteNews(id: string, payload?: DeletePayload) {
    await authenticatedApi.delete<BaseResponse<null>>(`/v1/admin/news/${id}`, { data: payload });
  },
};

export default adminNewsService;
