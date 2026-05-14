export type AdminNewsStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  page: number;
  size: number;
}

export interface AdminNewsSummary {
  id: string;
  title: string;
  slug: string;
  summary: string | null;
  status: AdminNewsStatus;
  isFeatured: boolean;
  publishedAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  thumbnailUrl: string | null;
  authorId: string | null;
}

export interface AdminNewsDetail extends AdminNewsSummary {
  contentHtml: string | null;
}

export interface AdminNewsFilterParams {
  keyword?: string;
  status?: AdminNewsStatus;
  isFeatured?: boolean;
  fromPublishedAt?: string;
  toPublishedAt?: string;
  authorId?: string;
  page?: number;
  size?: number;
  sort?: string;
}

export interface AdminNewsCreatePayload {
  title: string;
  slug?: string;
  summary?: string | null;
  contentHtml?: string | null;
  thumbnailUrl?: string | null;
  isFeatured?: boolean;
}

export interface AdminNewsUpdatePayload {
  title?: string;
  slug?: string;
  summary?: string | null;
  contentHtml?: string | null;
  thumbnailUrl?: string | null;
}
