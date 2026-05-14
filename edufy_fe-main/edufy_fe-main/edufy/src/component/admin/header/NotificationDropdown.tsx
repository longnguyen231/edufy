"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useCallback, useMemo, useState } from "react";
import { Loader2, EllipsisVertical, Bell } from "lucide-react";

import type { NotificationEnvelope } from "@/src/hook/useNotificationStream";
import {
  extractTimestamp,
  formatRelativeTime,
  useNotificationStream,
} from "@/src/hook/useNotificationStream";
import { Dropdown } from "../ui/dropdown/Dropdown";

type PreparedNotification = {
  clientId: string;
  title: string;
  body: string;
  sender: string;
  avatar?: string;
  initials: string;
  timeLabel: string;
  unread: boolean;
  source: NotificationEnvelope;
};

const toText = (value?: string | null): string | undefined => {
  if (typeof value !== "string") {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
};

const getInitials = (value?: string): string => {
  if (!value) {
    return "E";
  }
  const parts = value
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);
  if (parts.length === 0) {
    return "E";
  }
  return (
    parts
      .map((part) => part.charAt(0)?.toUpperCase() ?? "")
      .join("")
      .slice(0, 2) || "E"
  );
};

export default function NotificationDropdown() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const {
    notifications,
    hasUnseen,
    markAllAsSeen,
    markNotificationAsRead,
    deleteNotification,
    loadMore,
    hasNextPage,
    isFetchingNextPage,
    isLoadingNotifications,
  } = useNotificationStream();

  const closeDropdown = () => {
    setIsOpen(false);
  };

  const handleClick = () => {
    const nextOpen = !isOpen;
    setIsOpen(nextOpen);

    if (nextOpen) {
      markAllAsSeen();
    }
  };

  const preparedNotifications = useMemo<PreparedNotification[]>(() => {
    return notifications.map((item) => {
      const title = toText(item.title) ?? "Thông báo mới";
      const body = toText(item.message) ?? "Bạn vừa nhận được một thông báo mới từ hệ thống.";
      const sender = toText(item.usernameSender) ?? "Hệ thống Edufy";
      const avatar = toText(item.avatarSender);
      const timestamp = extractTimestamp(item.createdAt) ?? item.receivedAt;

      return {
        clientId: item.clientId,
        title,
        body,
        sender,
        avatar,
        initials: getInitials(sender),
        timeLabel: formatRelativeTime(timestamp),
        unread: !item.seen,
        source: item,
      };
    });
  }, [notifications]);

  const emptyState = preparedNotifications.length === 0;
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [openHeaderMenu, setOpenHeaderMenu] = useState(false);

  const handleNotificationNavigation = useCallback(
    (notification: PreparedNotification) => {
      const targetUrl = notification.source.url?.trim();
      if (!targetUrl) {
        return;
      }

      if (/^https?:\/\//i.test(targetUrl)) {
        window.open(targetUrl, "_blank", "noopener,noreferrer");
        return;
      }

      if (targetUrl.toLowerCase().startsWith("javascript:")) {
        return;
      }

      const normalized = targetUrl.startsWith("/") ? targetUrl : `/${targetUrl}`;
      router.push(normalized);
    },
    [router],
  );
  const handleScroll = useCallback(
    (event: React.UIEvent<HTMLDivElement>) => {
      if (!hasNextPage || isFetchingNextPage) {
        return;
      }
      const target = event.currentTarget;
      const threshold = 32;
      if (target.scrollTop + target.clientHeight >= target.scrollHeight - threshold) {
        loadMore();
      }
    },
    [hasNextPage, isFetchingNextPage, loadMore],
  );

  return (
    <div className="relative">
      <button
        className="relative dropdown-toggle flex h-11 w-11 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
        onClick={handleClick}
        aria-haspopup="true"
        aria-expanded={isOpen}
      >
        <span
          className={`absolute right-0 top-0.5 z-10 h-2 w-2 rounded-full bg-orange-400 ${hasUnseen ? "flex" : "hidden"
            }`}
        >
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-orange-400 opacity-75" />
        </span>
        <svg
          className="fill-current"
          width="20"
          height="20"
          viewBox="0 0 20 20"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M10.75 2.29248C10.75 1.87827 10.4143 1.54248 10 1.54248C9.58583 1.54248 9.25004 1.87827 9.25004 2.29248V2.83613C6.08266 3.20733 3.62504 5.9004 3.62504 9.16748V14.4591H3.33337C2.91916 14.4591 2.58337 14.7949 2.58337 15.2091C2.58337 15.6234 2.91916 15.9591 3.33337 15.9591H4.37504H15.625H16.6667C17.0809 15.9591 17.4167 15.6234 17.4167 15.2091C17.4167 14.7949 17.0809 14.4591 16.6667 14.4591H16.375V9.16748C16.375 5.9004 13.9174 3.20733 10.75 2.83613V2.29248ZM14.875 14.4591V9.16748C14.875 6.47509 12.6924 4.29248 10 4.29248C7.30765 4.29248 5.12504 6.47509 5.12504 9.16748V14.4591H14.875ZM8.00004 17.7085C8.00004 18.1228 8.33583 18.4585 8.75004 18.4585H11.25C11.6643 18.4585 12 18.1228 12 17.7085C12 17.2943 11.6643 16.9585 11.25 16.9585H8.75004C8.33583 16.9585 8.00004 17.2943 8.00004 17.7085Z"
            fill="currentColor"
          />
        </svg>
      </button>
      <Dropdown
        isOpen={isOpen}
        onClose={closeDropdown}
        className="mt-4 w-[360px] max-h-[420px] -right-12 overflow-hidden rounded-2xl border border-border/70 bg-white/95 p-0 shadow-2xl shadow-primary/20 backdrop-blur-md sm:right-0"
      >
        <div className="flex items-center justify-between border-b border-border/60 bg-gradient-to-r from-primary/10 via-white to-transparent px-4 py-3">
          <p className="text-sm font-semibold text-foreground">Thông báo</p>
          <div className="relative flex items-center gap-2">
            {!emptyState && (
              <button
                type="button"
                onClick={() => setOpenHeaderMenu((prev) => !prev)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white text-muted-foreground shadow-md shadow-primary/10 ring-1 ring-border hover:bg-orange-50 hover:text-primary"
                aria-label="Mở menu tác vụ thông báo"
              >
                <EllipsisVertical className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                closeDropdown();
                setOpenHeaderMenu(false);
                setOpenMenuId(null);
              }}
              className="text-xs font-semibold text-primary transition hover:underline"
            >
              Đóng
            </button>
            {openHeaderMenu && !emptyState && (
              <div className="absolute right-0 top-10 z-20 w-48 overflow-hidden rounded-xl border border-border bg-white shadow-lg">
                <button
                  type="button"
                  className="flex w-full cursor-pointer items-center px-3 py-2 text-left text-sm hover:bg-orange-50"
                  onClick={async () => {
                    await markAllAsSeen();
                    setOpenHeaderMenu(false);
                  }}
                >
                  Đánh dấu tất cả đã đọc
                </button>
              </div>
            )}
          </div>
        </div>
        <div className="max-h-72 overflow-y-auto px-1 py-2 scrollbar-thin" onScroll={handleScroll}>
          {isLoadingNotifications && emptyState ? (
            <div className="flex flex-col items-center justify-center gap-2 px-4 py-6 text-center text-xs text-muted-foreground">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
              <p>Đang tải thông báo...</p>
            </div>
          ) : emptyState ? (
            <div className="flex flex-col items-center justify-center gap-2 px-4 py-6 text-center text-xs text-muted-foreground">
              <Bell className="mx-auto h-8 w-8 text-muted-foreground/60" />
              <p>Bạn chưa có thông báo mới.</p>
              <p className="text-[11px] text-muted-foreground/80">
                Khi hệ thống gửi thông báo, nội dung sẽ xuất hiện ở đây.
              </p>
            </div>
          ) : (
            <>
              <ul className="flex flex-col divide-y divide-border/50">
                {preparedNotifications.map((item) => (
                  <li key={item.clientId} className="relative group/item">
                    <button
                      type="button"
                      onClick={() => {
                        markNotificationAsRead(item.source);
                        closeDropdown();
                        handleNotificationNavigation(item);
                      }}
                      className="group relative flex w-full cursor-pointer items-start gap-3 rounded-2xl px-4 py-3 text-left transition hover:bg-orange-50/70"
                    >
                      <span className="relative mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-border/60 bg-white text-sm font-semibold text-primary shadow-sm">
                        {item.avatar ? (
                          <Image
                            src={item.avatar}
                            alt={item.sender}
                            fill
                            sizes="44px"
                            className="object-cover"
                          />
                        ) : (
                          <span>{item.initials}</span>
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <span className="truncate text-sm font-semibold text-foreground">
                            {item.sender}
                          </span>
                          <span className="shrink-0 text-[11px] text-muted-foreground/80">
                            {item.timeLabel}
                          </span>
                        </div>
                        <span className="mt-0.5 block text-sm font-semibold text-slate-900">
                          {item.title}
                        </span>
                        <span className="mt-1 block text-xs text-muted-foreground">
                          {item.body}
                        </span>
                      </span>
                    </button>
                    <div className="absolute right-3 top-3 opacity-0 transition-opacity group-hover/item:opacity-100">
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          setOpenMenuId((prev) => (prev === item.clientId ? null : item.clientId));
                        }}
                        className="cursor-pointer rounded-full bg-white p-1 text-muted-foreground shadow-md shadow-primary/10 ring-1 ring-border hover:bg-orange-50 hover:text-primary"
                        aria-label="Mở menu thông báo"
                      >
                        <span className="inline-flex h-5 w-5 items-center justify-center">
                          <EllipsisVertical className="h-4 w-4" />
                        </span>
                      </button>
                      {openMenuId === item.clientId && (
                        <div className="absolute right-0 z-10 mt-2 w-44 overflow-hidden rounded-xl border border-border bg-white shadow-lg">
                          <button
                            type="button"
                            className="flex w-full cursor-pointer items-center px-3 py-2 text-left text-sm hover:bg-orange-50"
                            onClick={(event) => {
                              event.stopPropagation();
                              markNotificationAsRead(item.source);
                              setOpenMenuId(null);
                            }}
                          >
                            Đánh dấu đã đọc
                          </button>
                          <button
                            type="button"
                            className="flex w-full cursor-pointer items-center px-3 py-2 text-left text-sm text-rose-500 hover:bg-rose-50"
                            onClick={(event) => {
                              event.stopPropagation();
                              deleteNotification(item.source);
                              setOpenMenuId(null);
                            }}
                          >
                            Xóa thông báo
                          </button>
                        </div>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
              <div className="mt-3 px-4 pb-1 text-center">
                {isFetchingNextPage ? (
                  <div className="flex items-center justify-center gap-2 text-xs text-primary">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Đang tải thêm...</span>
                  </div>
                ) : (
                  hasNextPage && (
                    <button
                      type="button"
                      onClick={loadMore}
                      className="text-xs font-semibold text-primary hover:underline"
                    >
                      Tải thêm
                    </button>
                  )
                )}
              </div>
            </>
          )}
        </div>
        <Link
          href="/"
          className="block border-t border-border/60 px-4 py-2 text-center text-xs font-semibold text-primary transition hover:bg-orange-50/60"
        >
          Xem tất cả thông báo
        </Link>
      </Dropdown>
    </div>
  );
}
