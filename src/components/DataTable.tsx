import { useMemo, useState, type ReactNode } from 'react'

// ===========================================================================
// DataTable — a generic, sortable, accessible table.
// ---------------------------------------------------------------------------
// Usage:
//   <DataTable
//     columns={[
//       { key: 'name',  header: 'Manager' },
//       { key: 'titles', header: 'Titles', align: 'right', sortable: true,
//         sortValue: (r) => r.titles,
//         render: (r) => <TrophyRow count={r.titles} /> },
//     ]}
//     rows={managers}
//     getRowKey={(r) => r.id}
//     initialSort={{ key: 'titles', direction: 'desc' }}
//   />
//
// Sorting:
//   - Only columns with `sortable: true` are clickable.
//   - Header click cycles: asc -> desc -> unsorted (original order).
//   - Sort value comes from `sortValue(row)` if provided, else `row[key]`.
//   - Numbers sort numerically; everything else sorts as a locale string.
//   - `align: 'right'` marks a column numeric (right-aligned, tabular nums).
// ===========================================================================

export type SortDirection = 'asc' | 'desc'

export interface Column<T> {
  /** Unique column id; also the default field read for sorting. */
  key: string
  header: ReactNode
  align?: 'left' | 'right'
  sortable?: boolean
  /** Custom cell renderer. Falls back to String(row[key]). */
  render?: (row: T) => ReactNode
  /** Value used for sorting. Falls back to row[key]. */
  sortValue?: (row: T) => string | number
}

interface DataTableProps<T> {
  columns: Column<T>[]
  rows: T[]
  getRowKey: (row: T) => string
  initialSort?: { key: string; direction: SortDirection }
  /** Accessible caption; visually hidden but read by screen readers. */
  caption?: string
  className?: string
}

interface SortState {
  key: string
  direction: SortDirection
}

function readField<T>(row: T, key: string): unknown {
  return (row as Record<string, unknown>)[key]
}

function sortValueOf<T>(col: Column<T>, row: T): string | number {
  if (col.sortValue) return col.sortValue(row)
  const raw = readField(row, col.key)
  return typeof raw === 'number' ? raw : String(raw ?? '')
}

function compare(a: string | number, b: string | number): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b
  return String(a).localeCompare(String(b), undefined, { numeric: true })
}

export default function DataTable<T>({
  columns,
  rows,
  getRowKey,
  initialSort,
  caption,
  className,
}: DataTableProps<T>) {
  const [sort, setSort] = useState<SortState | null>(initialSort ?? null)

  const sortedRows = useMemo(() => {
    if (!sort) return rows
    const col = columns.find((c) => c.key === sort.key)
    if (!col) return rows
    const factor = sort.direction === 'asc' ? 1 : -1
    // Stable sort: decorate with original index to break ties deterministically.
    return rows
      .map((row, i) => ({ row, i }))
      .sort((x, y) => {
        const cmp = compare(sortValueOf(col, x.row), sortValueOf(col, y.row))
        return cmp !== 0 ? cmp * factor : x.i - y.i
      })
      .map((d) => d.row)
  }, [rows, columns, sort])

  function toggleSort(key: string) {
    setSort((prev) => {
      if (!prev || prev.key !== key) return { key, direction: 'asc' }
      if (prev.direction === 'asc') return { key, direction: 'desc' }
      return null // asc -> desc -> unsorted
    })
  }

  return (
    <div className={`table-wrap${className ? ` ${className}` : ''}`}>
      <table className="data-table">
        {caption && <caption className="visually-hidden">{caption}</caption>}
        <thead>
          <tr>
            {columns.map((col) => {
              const isSorted = sort?.key === col.key
              const dir = isSorted ? sort?.direction : undefined
              const numericClass = col.align === 'right' ? ' is-numeric' : ''
              const ariaSort = !col.sortable
                ? undefined
                : dir === 'asc'
                  ? 'ascending'
                  : dir === 'desc'
                    ? 'descending'
                    : 'none'
              return (
                <th
                  key={col.key}
                  scope="col"
                  className={`${col.sortable ? 'is-sortable' : ''}${numericClass}`}
                  aria-sort={ariaSort}
                  onClick={col.sortable ? () => toggleSort(col.key) : undefined}
                >
                  {col.header}
                  {col.sortable && (
                    <span
                      className={`sort-caret${isSorted ? ' is-active' : ''}`}
                      aria-hidden="true"
                    >
                      {dir === 'desc' ? '▾' : '▴'}
                    </span>
                  )}
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          {sortedRows.map((row) => (
            <tr key={getRowKey(row)}>
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={col.align === 'right' ? 'is-numeric' : undefined}
                >
                  {col.render
                    ? col.render(row)
                    : String(readField(row, col.key) ?? '')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
