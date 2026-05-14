import { useCallback, useEffect, useMemo, useState } from "react";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { vi } from "date-fns/locale";

import { useWebSocket } from "@/src/context/WebSocketContext";
import { useAuth } from "@/src/hook/useAuth";
import notificationService from "@/src/service/notification";

export type RawNotification = {
  id?: string | null;
  avatarSender?: string | null;
  usernameSender?: string | null;
  title?: string | null;
  message?: string | null;
  isRead?: boolean;
  read?: boolean;
  url?: string | null;
  createdAt?: string | null;
};

export type NotificationEnvelope = RawNotification & {
  clientId: string;
  avatarSender: string;
  usernameSender: string;
  title: string;
  message: string;
  read: boolean;
  url: string;
  createdAt: string;
  seen: boolean;
  receivedAt: Date;
};

const MAX_ITEMS = 200;
const PAGE_SIZE = 10;

const parseTimestampValue = (value: unknown): Date | null => {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value;
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    const milliseconds = value > 1e12 ? value : value * 1000;
    const date = new Date(milliseconds);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) {
      return null;
    }

    const parsedNumber = Number(trimmed);
    if (!Number.isNaN(parsedNumber)) {
      return parseTimestampValue(parsedNumber);
    }

    const date = new Date(trimmed);
    if (!Number.isNaN(date.getTime())) {
      return date;
    }
  }

  return null;
};

const safeTrim = (value?: string | null): string => {
  if (typeof value !== "string") {
    return "";
  }
  return value.trim();
};

export const extractTimestamp = (value: string | null | undefined): Date | null => {
  return parseTimestampValue(value);
};

export const formatRelativeTime = (date: Date | null): string => {
  if (!date) {
    return "Vừa nhận";
  }

  const diffMs = Date.now() - date.getTime();
  if (Number.isFinite(diffMs) && diffMs < 60 * 1000) {
    return "1 phút trước";
  }

  try {
    const label = formatDistanceToNow(date, { addSuffix: true, locale: vi });
    const normalized = label.toLowerCase();
    if (
      normalized.includes("dưới 1 phút") ||
      normalized.includes("dưới một phút") ||
      normalized.includes("ít hơn 1 phút") ||
      normalized.includes("ít hơn một phút")
    ) {
      return "1 phút trước";
    }
    return label;
  } catch (error) {
    return "1 phút trước";
  }
};

const buildClientId = (payload: RawNotification): string => {
  const rawId = safeTrim(payload.id ?? "");
  if (rawId) {
    return rawId;
  }

  const createdAt = safeTrim(payload.createdAt ?? "");
  const descriptor =
    safeTrim(payload.url ?? "") || safeTrim(payload.title ?? "") || safeTrim(payload.message ?? "");

  if (createdAt) {
    return `${createdAt}-${descriptor || "notification"}`;
  }

  const fallbackRandomId = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  return descriptor ? `${descriptor}-${fallbackRandomId}` : fallbackRandomId;
};

const normalizeNotification = (payload: RawNotification): NotificationEnvelope => {
  const rawRead = payload.read ?? payload.isRead;
  const read = rawRead == null ? true : rawRead === true;
  const createdAt = payload.createdAt?.toString().trim() || new Date().toISOString();
  const receivedAt = extractTimestamp(createdAt) ?? new Date();
  return {
    clientId: buildClientId(payload),
    id: safeTrim(payload.id ?? ""),
    avatarSender: safeTrim(payload.avatarSender ?? ""),
    usernameSender: safeTrim(payload.usernameSender ?? ""),
    title: safeTrim(payload.title ?? ""),
    message: safeTrim(payload.message ?? ""),
    read,
    url: safeTrim(payload.url ?? ""),
    createdAt,
    seen: read,     
    receivedAt,
  };
};

const mergeNotifications = (
  preferredFirst: NotificationEnvelope[],
  fallback: NotificationEnvelope[],
): NotificationEnvelope[] => {
  const merged = [...preferredFirst, ...fallback];
  const unique: NotificationEnvelope[] = [];
  const knownIds = new Set<string>();

  for (const item of merged) {
    if (knownIds.has(item.clientId)) {
      continue;
    }
    knownIds.add(item.clientId);
    unique.push(item);
  }

  return unique.slice(0, MAX_ITEMS);
};

const upsertNotification = (
  incoming: NotificationEnvelope,
  previous: NotificationEnvelope[],
): NotificationEnvelope[] => {
  const index = previous.findIndex((item) => item.clientId === incoming.clientId);
  if (index === -1) {
    return mergeNotifications([incoming], previous);
  }

  const existing = previous[index];
  const mergedItem: NotificationEnvelope = {
    ...existing,
    ...incoming,
    read: existing.read || incoming.read,
    seen: existing.seen || incoming.seen,
  };

  const next = [...previous];
  next[index] = mergedItem;
  return next;
};

export const useNotificationStream = () => {
  const { isAuthenticated } = useAuth();
  const { connected, subscribe } = useWebSocket();
  const [notifications, setNotifications] = useState<NotificationEnvelope[]>([]);
  const queryClient = useQueryClient();

  const {
    data: notificationPages,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading: isLoadingNotifications,
  } = useInfiniteQuery(
    {
      queryKey: ["notifications"],
      enabled: isAuthenticated,
      initialPageParam: 0,
      queryFn: async ({ pageParam = 0 }) => {
        const page = await notificationService.getNotifications({ size: PAGE_SIZE, page: pageParam });
        return {
          ...page,
          items: page.items.map((item) => normalizeNotification(item)),
        };
      },
      getNextPageParam: (lastPage) => {
        const totalItems = lastPage.total ?? 0;
        const pageSize = lastPage.size || PAGE_SIZE;
        const nextPage = lastPage.page + 1;

        if (totalItems > 0) {
          const hasMore = nextPage * pageSize < totalItems;
          return hasMore ? nextPage : undefined;
        }

        if (lastPage.items.length < pageSize) {
          return undefined;
        }

        return nextPage;
      },
      refetchOnMount: "always",
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
      staleTime: 30 * 1000,
    },
  );

  useEffect(() => {
    if (!notificationPages) {
      return;
    }

    const flat = notificationPages.pages.flatMap((page) => page.items);
    setNotifications(flat);
  }, [notificationPages]);

  useEffect(() => {
    if (!isAuthenticated) {
      setNotifications([]);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!connected || !isAuthenticated) {
      return;
    }

    console.log("🔔 Đăng ký nhận thông báo tại `/user/queue/notifications`");
    const unsubscribe = subscribe<RawNotification>("/user/queue/notifications", (payload) => {
      console.log("📥 Thông báo mới từ máy chủ:", payload);
      const incoming = normalizeNotification(payload);
      setNotifications((previous) => upsertNotification(incoming, previous));
    });

    return () => {
      unsubscribe();
    };
  }, [connected, isAuthenticated, subscribe]);

  const markAllAsSeen = useCallback(async () => {
    const ids = new Set<string>();
    let shouldSyncServer = false;

    setNotifications((items) => {
      let mutated = false;
      const next = items.map((item) => {
        if (item.read && item.seen) {
          return item;
        }

        mutated = true;
        const trimmedId = item.id?.trim();
        if (trimmedId) {
          ids.add(trimmedId);
        }

        return {
          ...item,
          read: true,
          seen: true,
        };
      });

      if (!mutated) {
        return items;
      }

      shouldSyncServer = true;
      return next;
    });

    if (!shouldSyncServer) {
      return;
    }

    queryClient.setQueryData<{
      pages: { items: NotificationEnvelope[]; page: number; size: number; total: number }[];
      pageParams: unknown[];
    }>(["notifications"], (data) => {
      if (!data) return data;
      const updatedPages = data.pages.map((page) => ({
        ...page,
        items: page.items.map((n) => ({ ...n, seen: true, read: true })),
      }));
      return { ...data, pages: updatedPages };
    });

    if (ids.size === 0) {
      return;
    }

    try {
      await notificationService.markAllAsRead(Array.from(ids));
    } catch (error) {
      console.error("Không thể đánh dấu tất cả thông báo đã đọc:", error);
    }
  }, [queryClient]);

  const unreadCount = useMemo(
    () => notifications.filter((item) => item.read === false).length,
    [notifications],
  );
  const hasUnseen = useMemo(() => {
    if (isLoadingNotifications) {
      return false;
    }
    return notifications.some((item) => item.read === false);
  }, [isLoadingNotifications, notifications]);

  const markNotificationAsRead = useCallback(
    async (item: NotificationEnvelope) => {
      if (!item?.clientId) {
        return;
      }

      const targetId = item.id?.trim() || item.clientId?.trim() || "";
      let shouldSyncServer = false;

      setNotifications((items) => {
        let mutated = false;
        const next = items.map((current) => {
          if (current.clientId !== item.clientId) {
            return current;
          }

          if (current.read && current.seen) {
            return current;
          }

          mutated = true;
          return { ...current, seen: true, read: true };
        });

        if (!mutated) {
          return items;
        }

        shouldSyncServer = true;
        return next;
      });

      if (!shouldSyncServer) {
        return;
      }

      queryClient.setQueryData<{
        pages: { items: NotificationEnvelope[]; page: number; size: number; total: number }[];
        pageParams: unknown[];
      }>(["notifications"], (data) => {
        if (!data) return data;
        const updatedPages = data.pages.map((page) => ({
          ...page,
          items: page.items.map((n) => (n.clientId === item.clientId ? { ...n, seen: true, read: true } : n)),
        }));
        return { ...data, pages: updatedPages };
      });

      if (!targetId) {
        return;
      }

      try {
        await notificationService.markAsRead(targetId);
      } catch (error) {
        console.error("Không thể cập nhật trạng thái đã đọc của thông báo:", error);
      }
    },
    [queryClient],
  );

  const deleteNotification = useCallback(
    async (item: NotificationEnvelope) => {
      if (!item) {
        return;
      }

      const targetId = item.id?.trim() || item.clientId?.trim() || "";

      setNotifications((items) => items.filter((n) => n.clientId !== item.clientId));

      queryClient.setQueryData<{
        pages: { items: NotificationEnvelope[]; page: number; size: number; total: number }[];
        pageParams: unknown[];
      }>(["notifications"], (data) => {
        if (!data) return data;
        const updatedPages = data.pages.map((page) => ({
          ...page,
          items: page.items.filter((n) => n.clientId !== item.clientId),
        }));
        return { ...data, pages: updatedPages };
      });

      if (targetId) {
        try {
          await notificationService.deleteNotification(targetId);
        } catch (error) {
          console.error("Không thể xóa thông báo:", error);
        }
      }
    },
    [queryClient],
  );

  const loadMore = useCallback(() => {
    if (!hasNextPage || isFetchingNextPage) {
      return;
    }
    void fetchNextPage();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

  return {
    notifications,
    hasUnseen,
    unreadCount,
    markAllAsSeen,
    markNotificationAsRead,
    deleteNotification,
    loadMore,
    hasNextPage,
    isFetchingNextPage,
    isLoadingNotifications,
  } as const;
};
