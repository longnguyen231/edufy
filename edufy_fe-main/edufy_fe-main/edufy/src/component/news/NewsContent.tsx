import Image from "next/image";

import type { PublicNewsDetail } from "@/src/type/news";

const formatDate = (value?: string | null) => {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "full",
  }).format(parsed);
};

interface NewsContentProps {
  news: PublicNewsDetail;
}

const NewsContent = ({ news }: NewsContentProps) => {
  return (
    <article className="space-y-8">
      <header className="space-y-4">
        <p className="text-sm font-semibold uppercase tracking-[0.3em] text-primary/70">Tin tức Edufy</p>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-white md:text-4xl">{news.title}</h1>
        <div className="text-sm text-slate-500">Đăng ngày {formatDate(news.publishedAt)}</div>
      </header>

      {news.thumbnailUrl && (
        <div className="relative h-72 w-full overflow-hidden rounded-3xl">
          <Image src={news.thumbnailUrl} alt={news.title} fill className="object-cover" sizes="(max-width:768px) 100vw, 70vw" />
        </div>
      )}

      {news.summary && <p className="text-lg text-slate-700 dark:text-slate-200">{news.summary}</p>}

      {news.contentHtml && (
        <div className="prose prose-lg max-w-none text-slate-800 dark:prose-invert" dangerouslySetInnerHTML={{ __html: news.contentHtml }} />
      )}
    </article>
  );
};

export default NewsContent;
