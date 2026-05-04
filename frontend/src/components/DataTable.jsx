import { EMPTY_STATE_TEXT, LOADING_TEXT } from '../constants/uiLabels.js';

export default function DataTable({
    columns,
    rows,
    getRowKey,
    pending = false,
    loadingMessage = LOADING_TEXT.default,
    emptyMessage = EMPTY_STATE_TEXT.records,
    className = ''
}) {
    const safeRows = Array.isArray(rows) ? rows : [];

    return (
        <div className={`min-h-0 flex-1 overflow-auto ${className}`}>
            <table className="w-full min-w-[42rem] border-separate border-spacing-0 text-left text-sm">
                <thead className="sticky top-0 z-10 bg-card text-xs uppercase tracking-wide text-muted-foreground shadow-[inset_0_-1px_0_0_rgb(var(--rgb-border))]">
                    <tr>
                        {columns.map((column) => (
                            <th
                                key={column.key}
                                className="whitespace-nowrap px-5 py-4 text-center font-semibold"
                            >
                                {column.header}
                            </th>
                        ))}
                    </tr>
                </thead>

                <tbody className="divide-y divide-border">
                    {safeRows.map((row, index) => (
                        <tr
                            key={getRowKey ? getRowKey(row, index) : row.id || index}
                            className="text-foreground transition hover:bg-muted/50"
                        >
                            {columns.map((column) => (
                                <td
                                    key={column.key}
                                    className="break-words px-5 py-4 text-center align-middle"
                                >
                                    {column.render
                                        ? column.render(row, index)
                                        : row[column.key] ?? '-'}
                                </td>
                            ))}
                        </tr>
                    ))}

                    {!safeRows.length && (
                        <tr className="text-foreground">
                            <td
                                colSpan={columns.length}
                                className="px-5 py-12 text-center text-sm text-muted-foreground"
                            >
                                {pending ? loadingMessage : emptyMessage}
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
    );
}
