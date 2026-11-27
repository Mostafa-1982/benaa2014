import React from 'react';

export interface DataTableColumn<T> {
  key: string;
  header: React.ReactNode;
  align?: 'start' | 'end' | 'center';
  className?: string;
  render: (row: T, index: number) => React.ReactNode;
}

interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  data: T[];
  rowKey: (row: T, index: number) => string;
  onRowClick?: (row: T) => void;
  emptyState?: React.ReactNode;
  compact?: boolean;
  className?: string;
}

export function DataTable<T>({
  columns,
  data,
  rowKey,
  onRowClick,
  emptyState,
  compact = false,
  className = '',
}: DataTableProps<T>) {
  if (data.length === 0 && emptyState) {
    return <>{emptyState}</>;
  }

  return (
    <div
      className={`overflow-x-auto rounded-xl border border-slate-200 dark:border-[#223049] bg-white dark:bg-[#111A2E] ${className}`}
    >
      <table className="w-full text-start border-collapse">
        <thead>
          <tr className="border-b border-slate-200 dark:border-[#223049] bg-slate-50/80 dark:bg-[#162033]">
            {columns.map((col) => (
              <th
                key={col.key}
                className={`px-4 ${compact ? 'py-2.5' : 'py-3'} text-xs font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap ${
                  col.align === 'end' ? 'text-end' : col.align === 'center' ? 'text-center' : 'text-start'
                } ${col.className || ''}`}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-[#1E2A42]">
          {data.map((row, idx) => (
            <tr
              key={rowKey(row, idx)}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={`transition-colors duration-150 ${
                onRowClick
                  ? 'cursor-pointer hover:bg-slate-50 dark:hover:bg-[#162033]'
                  : 'hover:bg-slate-50/60 dark:hover:bg-[#141E30]'
              }`}
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={`px-4 ${compact ? 'py-2.5' : 'py-3'} text-sm text-slate-700 dark:text-slate-200 ${
                    col.align === 'end' ? 'text-end' : col.align === 'center' ? 'text-center' : 'text-start'
                  } ${col.className || ''}`}
                >
                  {col.render(row, idx)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
