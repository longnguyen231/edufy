interface NewsFiltersProps {
  keyword: string;
  isFeaturedOnly: boolean;
  onKeywordChange: (value: string) => void;
  onToggleFeatured: (value: boolean) => void;
  onApply: () => void;
  onReset: () => void;
  isLoading?: boolean;
}

const NewsFilters = ({
  keyword,
  isFeaturedOnly,
  onKeywordChange,
  onToggleFeatured,
  onApply,
  onReset,
  isLoading,
}: NewsFiltersProps) => {
  return (
    <div className="rounded-3xl border border-slate-100 bg-white/80 p-4 shadow-sm backdrop-blur-md dark:border-white/5 dark:bg-white/[0.02] md:flex md:items-center md:justify-between">
      <div className="flex flex-1 flex-col gap-3 md:flex-row md:items-center">
        <div className="flex flex-1 flex-col gap-2">
          <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Từ khóa</label>
          <input
            value={keyword}
            onChange={(event) => onKeywordChange(event.target.value)}
            placeholder="Tìm kiếm tiêu đề hoặc nội dung"
            className="h-12 rounded-2xl border border-slate-200 px-4 text-sm text-slate-700 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-white/10 dark:bg-gray-900 dark:text-white"
          />
        </div>
        <label className="flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-200">
          <input
            type="checkbox"
            checked={isFeaturedOnly}
            onChange={(event) => onToggleFeatured(event.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary/50"
          />
          Chỉ xem tin nổi bật
        </label>
      </div>
      <div className="mt-4 flex items-center gap-3 md:mt-0">
        <button
          type="button"
          onClick={onReset}
          className="rounded-2xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-800 dark:border-white/10 dark:text-white"
          disabled={isLoading}
        >
          Đặt lại
        </button>
        <button
          type="button"
          onClick={onApply}
          className="rounded-2xl bg-primary px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-primary/30 transition hover:bg-primary/90"
          disabled={isLoading}
        >
          {isLoading ? "Đang tải..." : "Áp dụng"}
        </button>
      </div>
    </div>
  );
};

export default NewsFilters;
