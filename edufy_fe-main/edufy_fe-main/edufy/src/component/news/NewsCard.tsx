import Image from "next/image";
import Link from "next/link";

import type { PublicNewsSummary } from "@/src/type/news";

const formatDate = (value?: string | null) => {
  if (!value) return "Chưa công bố";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "medium",
  }).format(parsed);
};

interface NewsCardProps {
  news: PublicNewsSummary;
}

const NewsCard = ({ news }: NewsCardProps) => {
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg dark:border-white/5 dark:bg-white/[0.02]">
      {news.thumbnailUrl ? (
        <div className="relative h-48 w-full">
          <Image src={news.thumbnailUrl} alt={news.title} fill className="object-cover" sizes="(max-width:768px) 100vw, 33vw" />
        </div>
      ) : (
        <div className="flex h-48 items-center justify-center bg-gradient-to-br from-primary/10 to-orange-300/20 text-primary">
          Tin tức Edufy
        </div>
      )}
      <div className="flex flex-1 flex-col space-y-4 p-6">
        <div className="text-xs font-medium uppercase tracking-wide text-orange-500">
          {news.isFeatured ? "Nổi bật" : "Tin tức"}
        </div>
        <h3 className="text-lg font-semibold text-slate-900 line-clamp-2 dark:text-white">{news.title}</h3>
        {news.summary && <p className="text-sm text-slate-600 line-clamp-3 dark:text-slate-300">{news.summary}</p>}
        <div className="mt-auto flex items-center justify-between text-xs text-slate-500">
          <span>{formatDate(news.publishedAt)}</span>
          <Link href={`/news/${news.slug}`} className="font-semibold text-primary hover:underline">
            Đọc thêm →
          </Link>
        </div>
      </div>
    </div>
  );
};

export default NewsCard;
