export interface PublicPageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  page: number;
  size: number;
}

export interface PublicNewsSummary {
  id: string;
  title: string;
  slug: string;
  summary: string | null;
  isFeatured: boolean;
  publishedAt: string | null;
  thumbnailUrl: string | null;
}

export interface PublicNewsDetail extends PublicNewsSummary {
  contentHtml: string | null;
}

export interface PublicNewsFilterParams {
  keyword?: string;
  isFeatured?: boolean;
  fromPublishedAt?: string;
  toPublishedAt?: string;
  page?: number;
  size?: number;
  sort?: string;
}
