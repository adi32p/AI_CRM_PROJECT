"use client";

import { ArrowDown, ArrowUp, ArrowUpDown, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Input } from "./ui/input";
import { Button } from "./ui/button";
import { RawCsvRow } from "@/types";

interface CsvPreviewTableProps {
  headers: string[];
  rows: RawCsvRow[];
}

const PAGE_SIZE = 10;

export function CsvPreviewTable({ headers, rows }: CsvPreviewTableProps) {
  const [search, setSearch] = useState("");
  const [sortColumn, setSortColumn] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    if (!search.trim()) return rows;
    const q = search.toLowerCase();
    return rows.filter((row) =>
      Object.values(row).some((value) => value?.toLowerCase().includes(q))
    );
  }, [rows, search]);

  const sorted = useMemo(() => {
    if (!sortColumn) return filtered;
    const copy = [...filtered];
    copy.sort((a, b) => {
      const aVal = a[sortColumn] ?? "";
      const bVal = b[sortColumn] ?? "";
      const comparison = aVal.localeCompare(bVal, undefined, { numeric: true });
      return sortDirection === "asc" ? comparison : -comparison;
    });
    return copy;
  }, [filtered, sortColumn, sortDirection]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = sorted.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  function toggleSort(column: string) {
    if (sortColumn !== column) {
      setSortColumn(column);
      setSortDirection("asc");
    } else if (sortDirection === "asc") {
      setSortDirection("desc");
    } else {
      setSortColumn(null);
    }
    setPage(1);
  }

  return (
    <div>
      <div className="mb-3 flex items-center gap-2">
        <div className="relative flex-1 max-w-xs">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint"
          />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search rows..."
            className="pl-8"
          />
        </div>
        <span className="text-xs text-ink-muted whitespace-nowrap">
          {sorted.length} of {rows.length} rows
        </span>
      </div>

      <div className="themed-scroll max-h-96 overflow-auto rounded-lg border border-border">
        <table className="w-full min-w-max border-collapse text-sm">
          <thead className="sticky top-0 z-10 bg-bg-alt">
            <tr>
              {headers.map((header) => (
                <th
                  key={header}
                  onClick={() => toggleSort(header)}
                  className="cursor-pointer select-none whitespace-nowrap border-b border-border px-4 py-2.5 text-left font-medium text-ink-muted hover:text-ink"
                >
                  <span className="inline-flex items-center gap-1">
                    {header}
                    {sortColumn === header ? (
                      sortDirection === "asc" ? (
                        <ArrowUp size={12} />
                      ) : (
                        <ArrowDown size={12} />
                      )
                    ) : (
                      <ArrowUpDown size={12} className="opacity-30" />
                    )}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paginated.map((row, i) => (
              <tr
                key={i}
                className="border-b border-border/60 last:border-0 hover:bg-bg-alt/40"
              >
                {headers.map((header) => (
                  <td
                    key={header}
                    className="whitespace-nowrap px-4 py-2 font-mono text-xs text-ink"
                  >
                    {row[header] || <span className="text-ink-faint">-</span>}
                  </td>
                ))}
              </tr>
            ))}
            {paginated.length === 0 && (
              <tr>
                <td
                  colSpan={headers.length}
                  className="px-4 py-8 text-center text-sm text-ink-muted"
                >
                  No rows match your search.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-3 flex items-center justify-between text-xs text-ink-muted">
        <span>
          Page {currentPage} of {totalPages}
        </span>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={currentPage <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            Previous
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={currentPage >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
