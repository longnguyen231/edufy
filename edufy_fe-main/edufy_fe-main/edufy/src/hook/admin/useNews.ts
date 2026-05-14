import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import adminNewsService from "@/src/service/admin/news";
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

const NEWS_LIST_KEY = "admin-news-list";
const NEWS_DETAIL_KEY = "admin-news-detail";

export const useAdminNewsList = (params: AdminNewsFilterParams) => {
  return useQuery<PageResponse<AdminNewsSummary>>({
    queryKey: [NEWS_LIST_KEY, params],
    queryFn: () => adminNewsService.getAdminNewsList(params),
    // keepPreviousData: true,
  });
};

export const useAdminNewsDetail = (id?: string) => {
  return useQuery<AdminNewsDetail>({
    queryKey: [NEWS_DETAIL_KEY, id],
    queryFn: () => adminNewsService.getAdminNewsDetail(id!),
    enabled: Boolean(id),
  });
};

const invalidateNewsQueries = async (
  queryClient: ReturnType<typeof useQueryClient>,
  id?: string,
) => {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: [NEWS_LIST_KEY] }),
    id ? queryClient.invalidateQueries({ queryKey: [NEWS_DETAIL_KEY, id] }) : Promise.resolve(),
  ]);
};

export const useCreateNews = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: AdminNewsCreatePayload) => adminNewsService.createNews(payload),
    onSuccess: async (detail) => {
      toast.success("Đã tạo bài viết mới");
      await invalidateNewsQueries(queryClient, detail.id);
    },
    onError: (error: unknown) => {
      const message = error instanceof Error ? error.message : "Không thể tạo bài viết";
      toast.error(message);
    },
  });
};

export const useUpdateNews = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: AdminNewsUpdatePayload }) =>
      adminNewsService.updateNews(id, payload),
    onSuccess: async (detail) => {
      toast.success("Đã cập nhật bài viết");
      await invalidateNewsQueries(queryClient, detail.id);
    },
    onError: (error: unknown) => {
      const message = error instanceof Error ? error.message : "Không thể cập nhật bài viết";
      toast.error(message);
    },
  });
};

export const useChangeNewsStatus = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, newStatus }: { id: string; newStatus: AdminNewsStatus }) =>
      adminNewsService.changeNewsStatus(id, newStatus),
    onSuccess: async (_data, variables) => {
      toast.success("Đã cập nhật trạng thái bài viết");
      await invalidateNewsQueries(queryClient, variables.id);
    },
    onError: (error: unknown) => {
      const message = error instanceof Error ? error.message : "Không thể đổi trạng thái";
      toast.error(message);
    },
  });
};

export const useToggleNewsFeatured = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isFeatured }: { id: string; isFeatured: boolean }) =>
      adminNewsService.toggleNewsFeatured(id, isFeatured),
    onSuccess: async (_data, variables) => {
      toast.success("Đã cập nhật nổi bật");
      await invalidateNewsQueries(queryClient, variables.id);
    },
    onError: (error: unknown) => {
      const message = error instanceof Error ? error.message : "Không thể cập nhật nổi bật";
      toast.error(message);
    },
  });
};

export const useDeleteNews = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload?: DeletePayload }) => adminNewsService.deleteNews(id, payload),
    onSuccess: async (_, { id }) => {
      toast.success("Đã đưa vào Recycle Bin");
      await invalidateNewsQueries(queryClient, id);
    },
    onError: (error: unknown) => {
      const message = error instanceof Error ? error.message : "Không thể xóa bài viết";
      toast.error(message);
    },
  });
};
