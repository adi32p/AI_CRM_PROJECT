"use client";

import Papa from "papaparse";
import { useCallback, useState } from "react";
import { AlertTriangle, ArrowRight, RotateCcw } from "lucide-react";
import { Header } from "@/components/Header";
import { FileUpload } from "@/components/FileUpload";
import { CsvPreviewTable } from "@/components/CsvPreviewTable";
import { ProcessingStatus } from "@/components/ProcessingStatus";
import { StatsCards } from "@/components/StatsCards";
import { ResultsTable } from "@/components/ResultsTable";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useCsvImport } from "@/hooks/useCsvImport";
import { RawCsvRow } from "@/types";

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<RawCsvRow[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);

  const { stage, errorMessage, status, result, confirmImport, reset } = useCsvImport();

  const handleFileSelected = useCallback((selected: File) => {
    setFile(selected);
    setParseError(null);

    Papa.parse<RawCsvRow>(selected, {
      header: true,
      skipEmptyLines: true,
      complete: (parseResult) => {
        const parsedHeaders = parseResult.meta.fields ?? [];
        if (parsedHeaders.length === 0) {
          setParseError("Couldn't detect any columns in this file.");
          return;
        }
        setHeaders(parsedHeaders);
        setRows(parseResult.data);
      },
      error: (err) => setParseError(err.message),
    });
  }, []);

  function handleClear() {
    setFile(null);
    setHeaders([]);
    setRows([]);
    setParseError(null);
    reset();
  }

  function handleStartOver() {
    handleClear();
  }

  const isBusy = stage === "uploading" || stage === "processing";

  return (
    <div className="min-h-screen">
      <Header />

      <main className="mx-auto max-w-6xl px-6 py-10 space-y-6">
        {stage === "idle" || stage === "uploading" || stage === "processing" ? (
          <>
            <Card>
              <CardHeader>
                <CardTitle>Upload a CSV</CardTitle>
                <CardDescription>
                  Facebook lead exports, Google Ads exports, real-estate sheets, sales
                  reports - any structure works. The AI figures out the column mapping.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <FileUpload
                  onFileSelected={handleFileSelected}
                  onClear={handleClear}
                  selectedFile={file}
                  disabled={isBusy}
                />
                {parseError && (
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-danger">
                    <AlertTriangle size={12} /> {parseError}
                  </p>
                )}
              </CardContent>
            </Card>

            {file && rows.length > 0 && stage === "idle" && (
              <Card>
                <CardHeader>
                  <CardTitle>Preview</CardTitle>
                  <CardDescription>
                    {rows.length} rows detected across {headers.length} columns. This is a
                    local preview only - nothing has been sent to the server yet.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <CsvPreviewTable headers={headers} rows={rows} />
                  <div className="mt-5 flex justify-end">
                    <Button onClick={() => file && confirmImport(file)}>
                      Confirm Import <ArrowRight size={16} />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {isBusy && (
              <Card>
                <CardContent className="pt-5">
                  <ProcessingStatus status={status} />
                </CardContent>
              </Card>
            )}
          </>
        ) : stage === "error" ? (
          <Card>
            <CardContent className="flex flex-col items-center gap-4 py-10 text-center pt-5">
              <div className="rounded-full bg-danger-soft p-4">
                <AlertTriangle className="text-danger" size={28} />
              </div>
              <div>
                <p className="font-display text-base font-semibold text-ink">
                  Something went wrong
                </p>
                <p className="mt-1 text-sm text-ink-muted">
                  {errorMessage ?? "The import could not be completed."}
                </p>
              </div>
              <Button variant="secondary" onClick={handleStartOver}>
                <RotateCcw size={14} /> Start over
              </Button>
            </CardContent>
          </Card>
        ) : null}

        {stage === "done" && result && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-semibold text-ink">
                  Import complete
                </h2>
                <p className="text-sm text-ink-muted">
                  {file?.name} - {result.stats.total} rows processed
                </p>
              </div>
              <Button variant="secondary" size="sm" onClick={handleStartOver}>
                <RotateCcw size={14} /> Import another file
              </Button>
            </div>

            <StatsCards
              total={result.stats.total}
              imported={result.stats.imported}
              skipped={result.stats.skipped}
              successRate={result.stats.successRate}
            />

            <Card>
              <CardHeader>
                <CardTitle>CRM Records</CardTitle>
                <CardDescription>
                  {result.stats.duplicatesRemoved > 0 &&
                    `${result.stats.duplicatesRemoved} duplicate record(s) were automatically removed. `}
                  Skipped rows had no email and no phone number to identify the lead.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResultsTable parsed={result.parsed} skipped={result.skipped} />
              </CardContent>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}
