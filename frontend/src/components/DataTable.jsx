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
        <div className={`flex-1 overflow-auto ${className}`}>
            <table className="min-w-full table-auto border-collapse text-sm">
                <thead className="sticky top-0 z-10">
                    <tr className="border-b">
                        {columns.map((column) => (
                            <th
                                key={column.key}
                                className={`px-4 py-3 text-left text-sm font-semibold whitespace-nowrap ${column.headerClassName || ''
                                    }`}
                            >
                                {column.header}
                            </th>
                        ))}
                    </tr>
                </thead>

                <tbody>
                    {safeRows.map((row, index) => (
                        <tr
                            key={getRowKey ? getRowKey(row, index) : row.id || index}
                            className="border-b"
                        >
                            {columns.map((column) => (
                                <td
                                    key={column.key}
                                    className={`px-4 py-3 align-middle whitespace-nowrap ${column.className || ''
                                        }`}
                                >
                                    {column.render
                                        ? column.render(row, index)
                                        : row[column.key] ?? '-'}
                                </td>
                            ))}
                        </tr>
                    ))}

                    {!safeRows.length && (
                        <tr>
                            <td
                                colSpan={columns.length}
                                className="px-4 py-8 text-center text-sm"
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
