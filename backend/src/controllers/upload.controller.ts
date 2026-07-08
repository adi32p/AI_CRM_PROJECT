import { Request, Response } from "express";
import { parseCsvBuffer } from "../services/csv.service";
import {
  getJobResult,
  getJobStatus,
  startImportJob,
} from "../jobs/importJob.service";
import { ApiError } from "../middlewares/error.middleware";
import { logger } from "../utils/logger";

/** POST /api/upload - accepts a CSV file, starts an async import job. */
export function uploadCsv(req: Request, res: Response): void {
  if (!req.file) {
    throw new ApiError(400, "No file uploaded. Attach a CSV file as 'file'.");
  }

  const rows = parseCsvBuffer(req.file.buffer);

  if (rows.length === 0) {
    throw new ApiError(400, "The uploaded CSV contains no data rows.");
  }

  const jobId = startImportJob(rows);
  logger.info("Started import job", { jobId, rows: rows.length });

  res.status(202).json({ jobId, totalRows: rows.length });
}

/** GET /api/upload/:jobId/status - polling endpoint for progress. */
export function getStatus(req: Request, res: Response): void {
  const status = getJobStatus(req.params.jobId);
  if (!status) {
    throw new ApiError(404, "Job not found. It may have expired.");
  }
  res.json(status);
}

/** GET /api/upload/:jobId/result - final CRM records once processing is done. */
export function getResult(req: Request, res: Response): void {
  const result = getJobResult(req.params.jobId);
  if (!result) {
    throw new ApiError(404, "Job not found. It may have expired.");
  }
  if (result.status !== "done") {
    throw new ApiError(409, `Job is not finished yet (status: ${result.status}).`);
  }
  res.json(result);
}
