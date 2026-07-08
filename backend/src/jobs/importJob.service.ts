import { v4 as uuid } from "uuid";
import { env } from "../config/env";
import { deduplicateRecords } from "../services/csv.service";
import { extractBatchWithAI } from "../services/ai.service";
import { chunkArray } from "../utils/batch";
import { logger } from "../utils/logger";
import {
  ImportJob,
  JobResultResponse,
  JobStatusResponse,
  RawCsvRow,
} from "../types";

/**
 * Simple in-memory job store.
 * Good enough for a single-instance deployment / assignment scope.
 * For horizontal scaling this would move to Redis or a database.
 */
const jobs = new Map<string, ImportJob>();

const JOB_TTL_MS = 30 * 60 * 1000; // 30 minutes

function createJob(totalRows: number, totalBatches: number): ImportJob {
  const job: ImportJob = {
    id: uuid(),
    status: "queued",
    totalRows,
    totalBatches,
    currentBatch: 0,
    imported: [],
    skipped: [],
    duplicatesRemoved: 0,
    startedAt: Date.now(),
    updatedAt: Date.now(),
    averageBatchMs: null,
  };
  jobs.set(job.id, job);
  scheduleCleanup(job.id);
  return job;
}

function scheduleCleanup(jobId: string): void {
  setTimeout(() => jobs.delete(jobId), JOB_TTL_MS).unref();
}

/**
 * Kicks off asynchronous batch processing for a parsed CSV and returns
 * the job id immediately so the frontend can poll for progress.
 */
export function startImportJob(rows: RawCsvRow[]): string {
  const batches = chunkArray(rows, env.processing.batchSize);
  const job = createJob(rows.length, batches.length);

  // Fire and forget - progress is exposed via getJobStatus/getJobResult.
  processBatches(job.id, batches).catch((error) => {
    const failedJob = jobs.get(job.id);
    if (failedJob) {
      failedJob.status = "error";
      failedJob.error = error instanceof Error ? error.message : "Unknown error";
      failedJob.updatedAt = Date.now();
    }
    logger.error(`Import job ${job.id} failed unexpectedly`, { error });
  });

  return job.id;
}

async function processBatches(jobId: string, batches: RawCsvRow[][]): Promise<void> {
  const job = jobs.get(jobId);
  if (!job) return;

  job.status = "processing";

  const batchDurations: number[] = [];

  for (let i = 0; i < batches.length; i += 1) {
    const start = Date.now();
    const result = await extractBatchWithAI(batches[i], i + 1);
    const durationMs = Date.now() - start;
    batchDurations.push(durationMs);

    job.imported.push(...result.parsed);
    job.skipped.push(...result.skipped);
    job.currentBatch = i + 1;
    job.averageBatchMs =
      batchDurations.reduce((sum, d) => sum + d, 0) / batchDurations.length;
    job.updatedAt = Date.now();
  }

  const { unique, duplicatesRemoved } = deduplicateRecords(job.imported);
  job.imported = unique;
  job.duplicatesRemoved = duplicatesRemoved;
  job.status = "done";
  job.updatedAt = Date.now();

  logger.info(`Import job ${jobId} completed`, {
    imported: job.imported.length,
    skipped: job.skipped.length,
    duplicatesRemoved,
  });
}

export function getJobStatus(jobId: string): JobStatusResponse | null {
  const job = jobs.get(jobId);
  if (!job) return null;

  const remainingBatches = job.totalBatches - job.currentBatch;
  const estimatedSecondsRemaining =
    job.averageBatchMs !== null && remainingBatches > 0
      ? Math.round((job.averageBatchMs * remainingBatches) / 1000)
      : job.status === "done"
      ? 0
      : null;

  return {
    jobId: job.id,
    status: job.status,
    totalBatches: job.totalBatches,
    currentBatch: job.currentBatch,
    importedSoFar: job.imported.length,
    skippedSoFar: job.skipped.length,
    estimatedSecondsRemaining,
    error: job.error,
  };
}

export function getJobResult(jobId: string): JobResultResponse | null {
  const job = jobs.get(jobId);
  if (!job) return null;

  const total = job.totalRows;
  const imported = job.imported.length;
  const skipped = job.skipped.length;

  return {
    jobId: job.id,
    status: job.status,
    stats: {
      total,
      imported,
      skipped,
      duplicatesRemoved: job.duplicatesRemoved,
      successRate: total > 0 ? Math.round((imported / total) * 1000) / 10 : 0,
    },
    parsed: job.imported,
    skipped: job.skipped,
  };
}
