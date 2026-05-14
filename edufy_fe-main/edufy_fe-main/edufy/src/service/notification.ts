import authenticatedApi from "./api";
import type { BaseResponse } from "@/src/type/response";
import type { NotificationItem } from "@/src/type/notification";

type NotificationQuery = {
  size?: number;
  page?: number;
};

export type NotificationPage = {
  items: NotificationItem[];
  page: number;
  size: number;
  total: number;
};

const DEFAULT_SIZE = 10;
const DEFAULT_PAGE = 0;

const notificationService = {
  async getNotifications(query: NotificationQuery = {}): Promise<NotificationPage> {
    const params = {
      size: query.size ?? DEFAULT_SIZE,
      page: query.page ?? DEFAULT_PAGE,
    };
    const response = await authenticatedApi.get<BaseResponse<NotificationItem[]>>("/v1/notifications", {
      params,
    });

    const items = response.data.data ?? [];
    const metadata = response.data.metadata ?? {};

    return {
      items,
      page: metadata.page ?? params.page ?? DEFAULT_PAGE,
      size: metadata.size ?? params.size ?? DEFAULT_SIZE,
      total: metadata.total ?? items.length,
    };
  },

  async markAsRead(id: string): Promise<void> {
    const trimmed = id.trim();
    if (!trimmed) {
      return;
    }
    await authenticatedApi.patch(`/v1/notifications/${trimmed}/read`);
  },

  async markAllAsRead(ids: string[]): Promise<void> {
    const payload = ids.map((id) => id.trim()).filter(Boolean);
    if (payload.length === 0) {
      return;
    }

    await authenticatedApi.patch(`/v1/notifications/read`, payload);
  },

  async deleteNotification(id: string): Promise<void> {
    const trimmed = id.trim();
    if (!trimmed) {
      return;
    }

    await authenticatedApi.delete(`/v1/notifications/${trimmed}`);
  },
};

export default notificationService;
