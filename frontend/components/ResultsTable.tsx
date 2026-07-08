"use client";

import { Download, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Input } from "./ui/input";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { CrmRecord, RawCsvRow } from "@/types";
import { recordsToCsvBlobUrl } from "@/lib/utils";

interface ResultsTableProps {
  parsed: CrmRecord[];
  skipped: RawCsvRow[];
}

const CRM_COLUMNS: (keyof CrmRecord)[] = [
  "name",
  "email",
  "mobile_without_country_code",
  "company",
  "city",
  "state",
  "crm_status",
  "lead_owner",
  "data_source",
];

const PAGE_SIZE = 10;

const STATUS_TONE: Record<string, "accent" | "warn" | "danger" | "neutral"> = {
  GOOD_LEAD_FOLLOW_UP: "accent",
  SALE_DONE: "accent",
  DID_NOT_CONNECT: "warn",
  BAD_LEAD: "danger",
};

export function ResultsTable({ parsed, skipped }: ResultsTableProps) {
  const [tab, setTab] = useState<"imported" | "skipped">("imported");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const filteredParsed = useMemo(() => {
    if (!search.trim()) return parsed;
    const q = search.toLowerCase();
    return parsed.filter((record) =>
      Object.values(record).some((value) => String(value).toLowerCase().includes(q))
    );
  }, [parsed, search]);

  const totalPages = Math.max(1, Math.ceil(filteredParsed.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = filteredParsed.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  function downloadCsv() {
    const url = recordsToCsvBlobUrl(parsed);
    if (!url) return;
    const a = document.createElement("a");
    a.href = url;
    a.download = "crm_imported_records.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1 rounded-lg bg-bg-alt p-1">
          <button
            onClick={() => setTab("imported")}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              tab === "imported" ? "bg-accent text-bg" : "text-ink-muted hover:text-ink"
            }`}
          >
            Imported ({parsed.length})
          </button>
          <button
            onClick={() => setTab("skipped")}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              tab === "skipped" ? "bg-warn text-bg" : "text-ink-muted hover:text-ink"
            }`}
          >
            Skipped ({skipped.length})
          </button>
        </div>
        <Button variant="secondary" size="sm" onClick={downloadCsv} disabled={parsed.length === 0}>
          <Download size={14} /> Download CSV
        </Button>
      </div>

      {tab === "imported" && (
        <>
          <div className="relative mb-3 max-w-xs">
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
              placeholder="Search records..."
              className="pl-8"
            />
          </div>
          <div className="themed-scroll max-h-[28rem] overflow-auto rounded-lg border border-border">
            <table className="w-full min-w-max border-collapse text-sm">
              <thead className="sticky top-0 z-10 bg-bg-alt">
                <tr>
                  {CRM_COLUMNS.map((col) => (
                    <th
                      key={col}
                      className="whitespace-nowrap border-b border-border px-4 py-2.5 text-left font-medium text-ink-muted"
                    >
                      {col.replace(/_/g, " ")}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {paginated.map((record, i) => (
                  <tr
                    key={i}
                    className="border-b border-border/60 last:border-0 hover:bg-bg-alt/40"
                  >
                    {CRM_COLUMNS.map((col) => (
                      <td key={col} className="whitespace-nowrap px-4 py-2 font-mono text-xs text-ink">
                        {col === "crm_status" && record[col] ? (
                          <Badge tone={STATUS_TONE[record[col]] ?? "neutral"}>
                            {record[col]}
                          </Badge>
                        ) : (
                          record[col] || <span className="text-ink-faint">-</span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
                {paginated.length === 0 && (
                  <tr>
                    <td colSpan={CRM_COLUMNS.length} className="px-4 py-8 text-center text-sm text-ink-muted">
                      No records match your search.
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
        </>
      )}

      {tab === "skipped" && (
        <div className="themed-scroll max-h-[28rem] overflow-auto rounded-lg border border-warn/30">
          <table className="w-full min-w-max border-collapse text-sm">
            <tbody>
              {skipped.length === 0 && (
                <tr>
                  <td className="px-4 py-8 text-center text-sm text-ink-muted">
                    No rows were skipped.
                  </td>
                </tr>
              )}
              {skipped.map((row, i) => (
                <tr key={i} className="border-b border-warn/20 bg-warn-soft last:border-0">
                  <td className="whitespace-nowrap px-4 py-2 font-mono text-xs text-ink">
                    {JSON.stringify(row)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
