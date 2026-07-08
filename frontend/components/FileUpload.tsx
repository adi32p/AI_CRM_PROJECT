"use client";

import { FileSpreadsheet, UploadCloud, X } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";

interface FileUploadProps {
  onFileSelected: (file: File) => void;
  onClear: () => void;
  selectedFile: File | null;
  disabled?: boolean;
}

const MAX_SIZE_BYTES = 25 * 1024 * 1024;

export function FileUpload({
  onFileSelected,
  onClear,
  selectedFile,
  disabled,
}: FileUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const validateAndSet = useCallback(
    (file: File | undefined) => {
      if (!file) return;
      const isCsv =
        file.type === "text/csv" ||
        file.type === "application/vnd.ms-excel" ||
        file.name.toLowerCase().endsWith(".csv");

      if (!isCsv) {
        setError("Only .csv files are supported.");
        return;
      }
      if (file.size > MAX_SIZE_BYTES) {
        setError("File is too large. Maximum size is 25MB.");
        return;
      }
      setError(null);
      onFileSelected(file);
    },
    [onFileSelected]
  );

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    validateAndSet(e.dataTransfer.files?.[0]);
  }

  if (selectedFile) {
    return (
      <div className="flex items-center justify-between rounded-lg border border-border bg-bg-alt px-4 py-3">
        <div className="flex items-center gap-3 min-w-0">
          <FileSpreadsheet className="text-accent shrink-0" size={20} />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-ink">{selectedFile.name}</p>
            <p className="text-xs text-ink-muted">
              {(selectedFile.size / 1024).toFixed(1)} KB
            </p>
          </div>
        </div>
        {!disabled && (
          <Button variant="ghost" size="sm" onClick={onClear} aria-label="Remove file">
            <X size={16} />
          </Button>
        )}
      </div>
    );
  }

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => !disabled && inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") inputRef.current?.click();
        }}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-6 py-12 text-center transition-colors",
          isDragging
            ? "border-accent bg-accent-soft"
            : "border-border bg-bg-alt/40 hover:border-accent/50",
          disabled && "cursor-not-allowed opacity-50"
        )}
      >
        <div className="rounded-full bg-accent-soft p-3">
          <UploadCloud className="text-accent" size={24} />
        </div>
        <div>
          <p className="text-sm font-medium text-ink">
            Drag &amp; drop your CSV here, or{" "}
            <span className="text-accent underline underline-offset-2">browse</span>
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            Any CSV structure works - AI maps the columns for you. Max 25MB.
          </p>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          disabled={disabled}
          onChange={(e) => validateAndSet(e.target.files?.[0])}
        />
      </div>
      {error && <p className="mt-2 text-xs text-danger">{error}</p>}
    </div>
  );
}
