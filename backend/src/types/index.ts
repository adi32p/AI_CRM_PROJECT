/** The canonical GrowEasy CRM record shape produced by the AI extraction step. */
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
  crm_status: CrmStatus | "";
  crm_note: string;
  data_source: DataSource | "";
  possession_time: string;
  description: string;
}

export type CrmStatus =
  | "GOOD_LEAD_FOLLOW_UP"
  | "DID_NOT_CONNECT"
  | "BAD_LEAD"
  | "SALE_DONE";

export type DataSource =
  | "leads_on_demand"
  | "meridian_tower"
  | "eden_park"
  | "varah_swamy"
  | "sarjapur_plots";

/** Raw CSV row before AI mapping - arbitrary, unknown column names. */
export type RawCsvRow = Record<string, string>;

/** Result returned by Gemini for a single batch. */
export interface BatchExtractionResult {
  parsed: CrmRecord[];
  skipped: RawCsvRow[];
}

export type JobStatus = "queued" | "processing" | "done" | "error";

export interface ImportJob {
  id: string;
  status: JobStatus;
  totalRows: number;
  totalBatches: number;
  currentBatch: number;
  imported: CrmRecord[];
  skipped: RawCsvRow[];
  duplicatesRemoved: number;
  startedAt: number;
  updatedAt: number;
  averageBatchMs: number | null;
  error?: string;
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
