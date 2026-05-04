import { BUTTON_LABELS } from '../constants/uiLabels.js';

export default function TablePagination({
  page,
  pageSize,
  totalItems,
  onPageChange
}) {
  const totalPages = Math.max(Math.ceil(totalItems / pageSize), 1);
  const startItem = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, totalItems);

  return (
    <div className="mt-auto flex shrink-0 items-center justify-between gap-4 border-t border-border bg-card px-5 py-4 text-sm">
      <span className="whitespace-nowrap text-muted-foreground">
        Showing {startItem}-{endItem} of {totalItems}
      </span>

      <div className="flex items-center gap-3">
        <button
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          type="button"
          className="inline-flex h-9 items-center rounded-lg border border-border bg-card px-3 text-sm font-medium text-foreground transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50"
        >
          {BUTTON_LABELS.previous}
        </button>

        <span className="whitespace-nowrap text-sm text-muted-foreground">
          Page {page} of {totalPages}
        </span>

        <button
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          type="button"
          className="inline-flex h-9 items-center rounded-lg border border-border bg-card px-3 text-sm font-medium text-foreground transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50"
        >
          {BUTTON_LABELS.next}
        </button>
      </div>
    </div>
  );
}
