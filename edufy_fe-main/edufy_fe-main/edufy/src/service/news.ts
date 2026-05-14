import { publicApi } from "./api";
import type { BaseResponse } from "@/src/type/response";
import type {
  PublicNewsDetail,
  PublicNewsFilterParams,
  PublicNewsSummary,
  PublicPageResponse,
} from "@/src/type/news";

const buildSearchParams = (params: PublicNewsFilterParams) => {
  const searchParams = new URLSearchParams();

  if (params.keyword) searchParams.set("keyword", params.keyword);
  if (typeof params.isFeatured === "boolean") searchParams.set("isFeatured", String(params.isFeatured));
  if (params.fromPublishedAt) searchParams.set("fromPublishedAt", params.fromPublishedAt);
  if (params.toPublishedAt) searchParams.set("toPublishedAt", params.toPublishedAt);

  searchParams.set("page", String(params.page ?? 0));
  searchParams.set("size", String(params.size ?? 12));
  searchParams.set("sort", params.sort ?? "publishedAt,DESC");

  return searchParams;
};

const defaultPageResponse = <T>(): PublicPageResponse<T> => ({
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

const newsService = {
  async getNewsList(params: PublicNewsFilterParams) {
    const search = buildSearchParams(params);
    const res = await publicApi.get<BaseResponse<PublicPageResponse<PublicNewsSummary>>>(
      `/news?${search.toString()}`,
    );
    return res.data.data ?? defaultPageResponse<PublicNewsSummary>();
  },

  async getNewsDetail(slug: string) {
    const trimmed = slug.trim();
    if (!trimmed) {
      throw new Error("Thiếu slug của bài viết");
    }
    const res = await publicApi.get<BaseResponse<PublicNewsDetail>>(`/news/${trimmed}`);
    return getDataOrThrow(res.data);
  },
};

export default newsService;
