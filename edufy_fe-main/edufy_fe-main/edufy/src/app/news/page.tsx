"use client";

import { useMemo, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

import NewsCard from "@/src/component/news/NewsCard";
import NewsFilters from "@/src/component/news/NewsFilters";
import newsService from "@/src/service/news";
import type {
  PublicNewsFilterParams,
  PublicPageResponse,
  PublicNewsSummary,
} from "@/src/type/news";

const PAGE_SIZE = 9;

const NewsPage = () => {
  const [keywordInput, setKeywordInput] = useState("");
  const [isFeaturedOnly, setIsFeaturedOnly] = useState(false);
  const [appliedKeyword, setAppliedKeyword] = useState("");
  const [appliedFeatured, setAppliedFeatured] = useState(false);
  const [page, setPage] = useState(1);

  const queryParams = useMemo<PublicNewsFilterParams>(
    () => ({
      keyword: appliedKeyword || undefined,
      isFeatured: appliedFeatured ? true : undefined,
      page: page - 1,
      size: PAGE_SIZE,
      sort: "publishedAt,DESC",
    }),
    [appliedKeyword, appliedFeatured, page]
  );

  const { data, isLoading, isFetching } =
    useQuery<PublicPageResponse<PublicNewsSummary>>({
      queryKey: ["public-news", queryParams],
      queryFn: () => newsService.getNewsList(queryParams),
      placeholderData: keepPreviousData,
    });

  const content = data?.content ?? [];
  const totalPages = Math.max(1, data?.totalPages ?? 1);

  // ƯU TIÊN TIN NỔI BẬT: đưa isFeatured === true lên đầu
  const orderedContent = useMemo(() => {
    if (!content.length) return [];

    const featured = content.filter((item) => item.isFeatured);
    const normal = content.filter((item) => !item.isFeatured);

    return [...featured, ...normal];
  }, [content]);

  const applyFilters = () => {
    setAppliedKeyword(keywordInput.trim());
    setAppliedFeatured(isFeaturedOnly);
    setPage(1);
  };

  const resetFilters = () => {
    setKeywordInput("");
    setIsFeaturedOnly(false);
    setAppliedKeyword("");
    setAppliedFeatured(false);
    setPage(1);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-12 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="space-y-4 text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.3em] text-primary">
          Bản tin Edufy
        </p>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
          Cập nhật hành trình học tập mỗi ngày
        </h1>
        <p className="text-base text-slate-600 dark:text-slate-300">
          Những chia sẻ mới nhất về phương pháp học, câu chuyện thành công và
          hoạt động cộng đồng Edufy.
        </p>
      </div>

      {/* Bộ lọc */}
      <NewsFilters
        keyword={keywordInput}
        isFeaturedOnly={isFeaturedOnly}
        onKeywordChange={setKeywordInput}
        onToggleFeatured={setIsFeaturedOnly}
        onApply={applyFilters}
        onReset={resetFilters}
        isLoading={isFetching}
      />

      {/* List tin */}
      {isLoading ? (
        <div className="rounded-3xl border border-dashed border-slate-200 p-10 text-center text-slate-500">
          Đang tải tin tức...
        </div>
      ) : orderedContent.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-200 p-10 text-center text-slate-500">
          Chưa có bài viết phù hợp.
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {orderedContent.map((item) => (
            <NewsCard key={item.id} news={item} />
          ))}
        </div>
      )}

      {/* Phân trang */}
      <div className="flex items-center justify-center gap-4 pt-4 text-sm">
        <button
          type="button"
          onClick={() => setPage((current) => Math.max(1, current - 1))}
          disabled={page === 1}
          className="rounded-full border border-slate-200 px-4 py-2 text-slate-600 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Trang trước
        </button>
        <span className="text-slate-500">
          Trang {page} / {totalPages}
        </span>
        <button
          type="button"
          onClick={() =>
            setPage((current) =>
              current < totalPages ? current + 1 : current
            )
          }
          disabled={page >= totalPages}
          className="rounded-full border border-slate-200 px-4 py-2 text-slate-600 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Trang sau
        </button>
      </div>
    </div>
  );
};

export default NewsPage;
