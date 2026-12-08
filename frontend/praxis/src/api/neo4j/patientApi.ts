import type { PatientDetails } from "../../patients";

const patientsPath = "/api/patients";

type PatientResponse = PatientDetails & { id: string };

function toPatientEntry({ id, ...details }: PatientResponse) {
  return { patientId: id, details };
}

export class PatientApiError extends Error {
  readonly status: number;

  constructor(status: number) {
    super(`Patient API returned status ${status}`);
    this.status = status;
  }
}

async function requestPatients(
  path: string,
  { method = "GET", details, signal }: {
    method?: "GET" | "POST" | "PUT" | "DELETE";
    details?: PatientDetails;
    signal?: AbortSignal;
  },
) {
  const response = await fetch(`${patientsPath}${path}`, {
    method,
    signal,
    cache: "no-store",
    headers: details && { "Content-Type": "application/json" },
    body: details && JSON.stringify(details),
  });

  if (!response.ok) throw new PatientApiError(response.status);
  return response;
}

export async function listPatients(signal?: AbortSignal) {
  const response = await requestPatients("", { signal });
  const patients: PatientResponse[] = await response.json();
  return patients.map(toPatientEntry);
}

export async function getPatient(patientId: string, signal?: AbortSignal): Promise<PatientDetails> {
  const response = await requestPatients(`/${encodeURIComponent(patientId)}`, { signal });
  return toPatientEntry(await response.json()).details;
}

export async function createPatient(details: PatientDetails, signal?: AbortSignal) {
  const response = await requestPatients("", { method: "POST", details, signal });
  return toPatientEntry(await response.json());
}

export async function updatePatient(
  patientId: string,
  details: PatientDetails,
  signal?: AbortSignal,
) {
  const response = await requestPatients(`/${encodeURIComponent(patientId)}`, {
    method: "PUT",
    details,
    signal,
  });
  return toPatientEntry(await response.json());
}

export async function deletePatient(patientId: string, signal?: AbortSignal): Promise<void> {
  await requestPatients(`/${encodeURIComponent(patientId)}`, { method: "DELETE", signal });
}
