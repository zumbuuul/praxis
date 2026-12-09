export type ReportJob = {
  id: string;
  status: "queued" | "processing" | "ready" | "failed";
  createdAt: string;
  updatedAt: string;
  error: string | null;
};

function reportsPath(patientId: string, jobId?: string) {
  const collection = `/api/patients/${encodeURIComponent(patientId)}/reports`;
  return jobId === undefined ? collection : `${collection}/${encodeURIComponent(jobId)}`;
}

export class ReportApiError extends Error {
  readonly status: number;

  constructor(status: number) {
    super(`Report API returned status ${status}`);
    this.status = status;
  }
}

async function requestReports(
  path: string,
  method: "GET" | "POST" | "DELETE",
  signal?: AbortSignal,
) {
  const response = await fetch(path, { method, signal, cache: "no-store" });
  if (!response.ok) throw new ReportApiError(response.status);
  return response;
}

export async function listReports(patientId: string, signal?: AbortSignal): Promise<ReportJob[]> {
  const response = await requestReports(reportsPath(patientId), "GET", signal);
  return response.json();
}

export async function createReport(patientId: string, signal?: AbortSignal): Promise<void> {
  await requestReports(reportsPath(patientId), "POST", signal);
}

export async function retryReport(patientId: string, jobId: string, signal?: AbortSignal): Promise<void> {
  await requestReports(`${reportsPath(patientId, jobId)}/retry`, "POST", signal);
}

export async function deleteReport(patientId: string, jobId: string, signal?: AbortSignal): Promise<void> {
  await requestReports(reportsPath(patientId, jobId), "DELETE", signal);
}

export function reportPdfUrl(patientId: string, jobId: string) {
  return `${reportsPath(patientId, jobId)}/pdf`;
}
