import { JobResultResponse, JobStatusResponse, UploadResponse } from "@/types";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080";

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `Request failed with status ${res.status}`);
  }
  return res.json();
}

export async function uploadCsvFile(file: File): Promise<UploadResponse> {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch(`${API_BASE_URL}/api/upload`, {
    method: "POST",
    body: formData,
  });

  return handleResponse<UploadResponse>(res);
}

export async function fetchJobStatus(jobId: string): Promise<JobStatusResponse> {
  const res = await fetch(`${API_BASE_URL}/api/upload/${jobId}/status`);
  return handleResponse<JobStatusResponse>(res);
}

export async function fetchJobResult(jobId: string): Promise<JobResultResponse> {
  const res = await fetch(`${API_BASE_URL}/api/upload/${jobId}/result`);
  return handleResponse<JobResultResponse>(res);
}
