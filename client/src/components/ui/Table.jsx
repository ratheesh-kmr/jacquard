export function Table({ columns = [], data = [], keyField = '_id', emptyMessage = 'No records found.' }) {
  if (!data.length) {
    return (
      <div className="rounded-xl border border-dashed border-outline-variant p-8 text-center text-sm text-muted-slate">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-outline-variant bg-white/80">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-outline-variant bg-surface-low text-xs font-medium text-on-surface-variant">
          <tr>
            {columns.map((col) => (
              <th key={col.key} className="px-4 py-3">
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-outline-variant">
          {data.map((row) => (
            <tr key={row[keyField]} className="hover:bg-surface-low/60">
              {columns.map((col) => (
                <td key={col.key} className="px-4 py-3 text-on-surface">
                  {col.render ? col.render(row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
