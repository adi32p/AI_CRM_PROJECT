import Papa from "papaparse";
import { CrmRecord, RawCsvRow } from "../types";
import { logger } from "../utils/logger";

/**
 * Parses a raw CSV buffer into an array of row objects.
 * Works with any column structure - the AI layer is responsible for
 * understanding the meaning of each column, not this service.
 */
export function parseCsvBuffer(buffer: Buffer): RawCsvRow[] {
  const text = buffer.toString("utf-8");

  const result = Papa.parse<RawCsvRow>(text, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (header) => header.trim(),
    transform: (value) => value.trim(),
  });

  if (result.errors.length > 0) {
    logger.warn("CSV parsing reported non-fatal errors", {
      count: result.errors.length,
      sample: result.errors.slice(0, 3),
    });
  }

  // Drop fully-empty rows (all columns blank)
  return result.data.filter((row) =>
    Object.values(row).some((value) => value && value.length > 0)
  );
}

/**
 * Removes duplicate CRM records based on normalized email or mobile number.
 * Returns the deduplicated list and a count of how many were dropped.
 */
export function deduplicateRecords(records: CrmRecord[]): {
  unique: CrmRecord[];
  duplicatesRemoved: number;
} {
  const seen = new Set<string>();
  const unique: CrmRecord[] = [];
  let duplicatesRemoved = 0;

  for (const record of records) {
    const emailKey = record.email?.trim().toLowerCase();
    const mobileKey = record.mobile_without_country_code?.trim();
    const key = emailKey || mobileKey;

    if (!key) {
      unique.push(record);
      continue;
    }

    if (seen.has(key)) {
      duplicatesRemoved += 1;
      continue;
    }

    seen.add(key);
    unique.push(record);
  }

  return { unique, duplicatesRemoved };
}
