type PaginationProps = {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
};

const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalPages,
  onPageChange,
}) => {
  const safeTotal = Math.max(totalPages, 1)
  const normalizedCurrent = Math.min(Math.max(currentPage, 1), safeTotal)
  const visiblePageCount = Math.min(3, safeTotal)
  const firstPageInWindow = Math.max(
    1,
    Math.min(normalizedCurrent - 1, safeTotal - visiblePageCount + 1),
  )
  const pagesAroundCurrent = Array.from(
    { length: visiblePageCount },
    (_, i) => firstPageInWindow + i
  );

  return (
    <div className="flex items-center ">
      <button
        onClick={() => {
          if (totalPages <= 0 || normalizedCurrent === 1) return
          onPageChange(normalizedCurrent - 1)
        }}
        disabled={totalPages <= 0 || normalizedCurrent === 1}
        className="mr-2.5 flex items-center h-10 justify-center rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-gray-700 shadow-theme-xs hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-white/[0.03] text-sm"
      >
        Previous
      </button>
      <div className="flex items-center gap-2">
        {normalizedCurrent > 3 && <span className="px-2">...</span>}
        {pagesAroundCurrent.map((page) => (
          <button
            key={page}
            onClick={() => onPageChange(page)}
            className={`px-4 py-2 rounded ${
              normalizedCurrent === page
                ? "bg-orange-500 text-white"
                : "text-gray-700 dark:text-gray-400"
            } flex w-10 items-center justify-center h-10 rounded-lg text-sm font-medium hover:bg-orange-500/10 hover:text-orange-600 dark:hover:text-orange-400`}
          >
            {page}
          </button>
        ))}
        {normalizedCurrent < safeTotal - 2 && <span className="px-2">...</span>}
      </div>
      <button
        onClick={() => {
          if (totalPages <= 0 || normalizedCurrent === safeTotal) return
          onPageChange(normalizedCurrent + 1)
        }}
        disabled={totalPages <= 0 || normalizedCurrent === safeTotal}
        className="ml-2.5 flex items-center justify-center rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-gray-700 shadow-theme-xs text-sm hover:bg-gray-50 h-10 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-white/[0.03]"
      >
        Next
      </button>
    </div>
  );
};

export default Pagination;
