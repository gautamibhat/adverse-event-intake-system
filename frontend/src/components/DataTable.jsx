export default function DataTable({
    columns,
    rows,
    getRowKey,
    pending = false,
    loadingMessage = 'Loading...',
    emptyMessage = 'No records found.',
    className = 'table-wrap scroll-table'
}) {
    const safeRows = Array.isArray(rows) ? rows : [];

    return (
        <div className={className}>
            <table>
                <thead>
                    <tr>
                        {columns.map((column) => (
                            <th className={column.headerClassName || ''} key={column.key}>
                                {column.header}
                            </th>
                        ))}
                    </tr>
                </thead>

                <tbody>
                    {safeRows.map((row, index) => (
                        <tr key={getRowKey ? getRowKey(row, index) : row.id || index}>
                            {columns.map((column) => (
                                <td className={column.className || ''} key={column.key}>
                                    {column.render ? column.render(row, index) : row[column.key] || '-'}
                                </td>
                            ))}
                        </tr>
                    ))}

                    {!safeRows.length ? (
                        <tr>
                            <td colSpan={columns.length}>
                                {pending ? loadingMessage : emptyMessage}
                            </td>
                        </tr>
                    ) : null}
                </tbody>
            </table>
        </div>
    );
}