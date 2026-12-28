import type { ReactNode } from "react";

type LegalTableProps = { label: string; columns: string[]; rows: { key: string; cells: ReactNode[] }[] };

export function LegalTable({ label, columns, rows }: Readonly<LegalTableProps>) {
  return (
    <table role="table" aria-label={label} className="max-[639px]:block">
      <thead role="rowgroup" className="max-[639px]:sr-only">
        <tr role="row">
          {columns.map((column) => (
            <th key={column} role="columnheader" scope="col">
              {column}
            </th>
          ))}
        </tr>
      </thead>
      <tbody role="rowgroup" className="max-[639px]:block">
        {rows.map((row) => (
          <tr key={row.key} role="row" className="max-[639px]:grid max-[639px]:gap-2 max-[639px]:border-ink-200 max-[639px]:p-4 max-[639px]:not-first:border-t">
            {row.cells.map((cell, index) => (
              <td key={columns[index]} role="cell" className="max-[639px]:block max-[639px]:border-t-0! max-[639px]:p-0! max-[639px]:wrap-break-word max-[639px]:first:text-base max-[639px]:first:font-bold max-[639px]:first:text-ink-900">
                {index > 0 && (
                  <span aria-hidden className="block font-bold text-ink-900 min-[640px]:hidden">
                    {columns[index]}
                  </span>
                )}
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
