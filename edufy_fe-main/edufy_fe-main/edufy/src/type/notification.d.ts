import { Metadata } from "./metadata";

export interface NotificationItem {
  id: string | null;
  avatarSender: string | null;
  usernameSender: string | null;
  title: string | null;
  message: string | null;
  url: string | null;
  createdAt: string;
  read: boolean;
}

export interface NotificationListResponse {
  status: string;
  message: string;
  data: NotificationItem[] | null;
  metadata: Metadata;
}
