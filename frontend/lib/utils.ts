import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/** Merges conditional class names and resolves Tailwind conflicts. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/** Converts an array of CRM records into a downloadable CSV blob URL. */
export function recordsToCsvBlobUrl<T extends object>(records: T[]): string {
  if (records.length === 0) return "";
  const recordMap = records[0] as Record<string, unknown>;
  const headers = Object.keys(recordMap);
  const escape = (value: unknown) => {
    const str = String(value ?? "");
    return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };
  const rows = records.map((record) => {
    const entry = record as Record<string, unknown>;
    return headers.map((header) => escape(entry[header])).join(",");
  });
  const csv = [headers.join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  return URL.createObjectURL(blob);
}
