"use client";

import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";

import NewsContent from "@/src/component/news/NewsContent";
import newsService from "@/src/service/news";
import type { PublicNewsDetail } from "@/src/type/news";

const NewsDetailPage = () => {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const slug = typeof params?.slug === "string" ? params.slug : "";

  const { data, isLoading, isError } = useQuery<PublicNewsDetail>({
    queryKey: ["public-news-detail", slug],
    queryFn: () => newsService.getNewsDetail(slug),
    enabled: Boolean(slug),
  });

  if (!slug) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-slate-600">
        Không tìm thấy bài viết.
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-slate-600">
        Đang tải nội dung...
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 px-4 py-16 text-center">
        <p className="text-lg font-semibold text-slate-800">Không tìm thấy bài viết.</p>
        <button
          type="button"
          onClick={() => router.push("/news")}
          className="rounded-full bg-primary px-6 py-2 text-sm font-semibold text-white"
        >
          Quay lại trang tin tức
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-0">
      <NewsContent news={data} />
    </div>
  );
};

export default NewsDetailPage;
