export interface CrmRecord {
  created_at: string;
  name: string;
  email: string;
  country_code: string;
  mobile_without_country_code: string;
  company: string;
  city: string;
  state: string;
  country: string;
  lead_owner: string;
  crm_status: string;
  crm_note: string;
  data_source: string;
  possession_time: string;
  description: string;
}

export type RawCsvRow = Record<string, string>;

export type JobStatus = "queued" | "processing" | "done" | "error";

export interface UploadResponse {
  jobId: string;
  totalRows: number;
}

export interface JobStatusResponse {
  jobId: string;
  status: JobStatus;
  totalBatches: number;
  currentBatch: number;
  importedSoFar: number;
  skippedSoFar: number;
  estimatedSecondsRemaining: number | null;
  error?: string;
}

export interface JobResultResponse {
  jobId: string;
  status: JobStatus;
  stats: {
    total: number;
    imported: number;
    skipped: number;
    duplicatesRemoved: number;
    successRate: number;
  };
  parsed: CrmRecord[];
  skipped: RawCsvRow[];
}
