interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems?: number;
  pageSize?: number;
  onPageChange: (page: number) => void;
  className?: string;
  itemLabel?: string;
}

export function Pagination({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  className = '',
  itemLabel = 'records',
}: PaginationProps) {
  if (totalPages <= 1 && (!totalItems || totalItems <= (pageSize ?? 10))) {
    return null;
  }

  // Calculate range
  const startItem = pageSize ? (currentPage - 1) * pageSize + 1 : undefined;
  const endItem = pageSize && totalItems ? Math.min(currentPage * pageSize, totalItems) : undefined;

  // Generate visible page numbers (max 5 visible buttons)
  const getPageNumbers = () => {
    const pages: (number | 'ellipsis')[] = [];
    if (totalPages <= 5) {
      for (let i = 1; i <= totalPages; i += 1) pages.push(i);
    } else {
      pages.push(1);
      if (currentPage > 3) pages.push('ellipsis');
      
      const start = Math.max(2, currentPage - 1);
      const end = Math.min(totalPages - 1, currentPage + 1);
      for (let i = start; i <= end; i += 1) {
        if (!pages.includes(i)) pages.push(i);
      }

      if (currentPage < totalPages - 2) pages.push('ellipsis');
      if (!pages.includes(totalPages)) pages.push(totalPages);
    }
    return pages;
  };

  const pages = getPageNumbers();

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 border-t border-beige-200 px-5 py-3 text-sm ${className}`}
      aria-label="Pagination Navigation"
    >
      {/* Record summary */}
      <div className="text-xs font-medium text-ink-muted">
        {totalItems !== undefined && startItem !== undefined && endItem !== undefined ? (
          <span>
            Showing <strong className="font-semibold text-ink">{startItem}–{endItem}</strong> of{' '}
            <strong className="font-semibold text-ink">{totalItems}</strong> {itemLabel}
          </span>
        ) : (
          <span>
            Page <strong className="font-semibold text-ink">{currentPage}</strong> of{' '}
            <strong className="font-semibold text-ink">{totalPages}</strong>
          </span>
        )}
      </div>

      {/* Page controls */}
      <nav className="flex items-center gap-1" aria-label="Pagination">
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 1}
          className="grid h-8 w-8 place-items-center rounded-lg border border-beige-300 text-xs font-semibold text-ink transition hover:bg-beige-100 disabled:pointer-events-none disabled:opacity-40"
          aria-label="Previous page"
        >
          ‹
        </button>

        <div className="hidden sm:flex sm:items-center sm:gap-1">
          {pages.map((p, idx) => {
            if (p === 'ellipsis') {
              return (
                <span key={`ellipsis-${idx}`} className="px-1 text-ink-muted text-xs">
                  …
                </span>
              );
            }
            const active = p === currentPage;
            return (
              <button
                key={p}
                type="button"
                onClick={() => onPageChange(p)}
                aria-current={active ? 'page' : undefined}
                className={`min-w-[32px] h-8 rounded-lg px-2 text-xs font-bold transition ${
                  active
                    ? 'bg-brand-500 text-white shadow-sm'
                    : 'border border-beige-300 text-ink hover:bg-beige-100'
                }`}
              >
                {p}
              </button>
            );
          })}
        </div>

        {/* Mobile current page indicator */}
        <span className="px-2 text-xs font-bold text-ink sm:hidden">
          {currentPage} / {totalPages}
        </span>

        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
          className="grid h-8 w-8 place-items-center rounded-lg border border-beige-300 text-xs font-semibold text-ink transition hover:bg-beige-100 disabled:pointer-events-none disabled:opacity-40"
          aria-label="Next page"
        >
          ›
        </button>
      </nav>
    </div>
  );
}
