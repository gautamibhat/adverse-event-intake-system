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
    <div className="mt-auto flex shrink-0 items-center justify-between gap-4 border-t px-4 py-3 text-sm">
      <span className="whitespace-nowrap">
        Showing {startItem}-{endItem} of {totalItems}
      </span>

      <div className="flex items-center gap-3">
        <button
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          type="button"
          className="rounded-md border px-3 py-1.5 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50"
        >
          {BUTTON_LABELS.previous}
        </button>

        <span className="whitespace-nowrap text-sm">
          Page {page} of {totalPages}
        </span>

        <button
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          type="button"
          className="rounded-md border px-3 py-1.5 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50"
        >
          {BUTTON_LABELS.next}
        </button>
      </div>
    </div>
  );
}
