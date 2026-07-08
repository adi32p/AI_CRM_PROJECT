"use client";

import { Loader2 } from "lucide-react";
import { Progress } from "./ui/progress";
import { JobStatusResponse } from "@/types";

interface ProcessingStatusProps {
  status: JobStatusResponse | undefined;
}

function formatEta(seconds: number | null): string {
  if (seconds === null) return "Calculating...";
  if (seconds <= 0) return "Almost done";
  if (seconds < 60) return `${seconds}s remaining`;
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${minutes}m ${rest}s remaining`;
}

export function ProcessingStatus({ status }: ProcessingStatusProps) {
  const totalBatches = status?.totalBatches ?? 0;
  const currentBatch = status?.currentBatch ?? 0;
  const progressPct = totalBatches > 0 ? (currentBatch / totalBatches) * 100 : 5;

  return (
    <div className="flex flex-col items-center gap-4 py-10 text-center">
      <div className="rounded-full bg-accent-soft p-4">
        <Loader2 className="animate-spin text-accent" size={28} />
      </div>
      <div>
        <p className="font-display text-base font-semibold text-ink">
          AI is mapping your CSV into CRM records...
        </p>
        <p className="mt-1 text-sm text-ink-muted">
          {totalBatches > 0
            ? `Processing batch ${currentBatch} of ${totalBatches}`
            : "Starting up..."}
        </p>
      </div>
      <div className="w-full max-w-sm">
        <Progress value={progressPct} />
        <div className="mt-2 flex justify-between text-xs text-ink-muted">
          <span>{Math.round(progressPct)}%</span>
          <span>{formatEta(status?.estimatedSecondsRemaining ?? null)}</span>
        </div>
      </div>
      {status && (
        <div className="flex gap-6 text-xs text-ink-muted">
          <span>
            Imported so far: <span className="text-accent font-medium">{status.importedSoFar}</span>
          </span>
          <span>
            Skipped so far: <span className="text-warn font-medium">{status.skippedSoFar}</span>
          </span>
        </div>
      )}
    </div>
  );
}
