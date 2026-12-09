import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { createReport, deleteReport, listReports, ReportApiError, retryReport } from "./reportApi";

function reportErrorMessage(error: unknown, fallback: string) {
  if (error instanceof ReportApiError) {
    if (error.status === 404) return "Karton pacijenta ili izveštaj nije pronađen.";
    if (error.status === 409) return "Stanje izveštaja se promenilo. Proverite trenutni status.";
    if (error.status === 503) return "Usluga za izveštaje je privremeno nedostupna.";
  }
  return fallback;
}

export async function loadReports({ params, request }: LoaderFunctionArgs) {
  try {
    const reports = await listReports(params.patientId!, request.signal);
    return { reports, error: null };
  } catch (error) {
    if (request.signal.aborted) throw error;
    return { reports: null, error: reportErrorMessage(error, "Izveštaji nisu učitani.") };
  }
}

export async function changeReportAction({ params, request }: ActionFunctionArgs) {
  const form = await request.formData();
  const intent = form.get("intent");
  const jobId = form.get("jobId");
  const patientId = params.patientId!;

  try {
    if (intent === "create") {
      await createReport(patientId, request.signal);
    } else if (typeof jobId === "string" && intent === "retry") {
      await retryReport(patientId, jobId, request.signal);
    } else if (typeof jobId === "string" && intent === "delete") {
      await deleteReport(patientId, jobId, request.signal);
    } else {
      return { error: "Izaberite važeću radnju nad izveštajem." };
    }
    return { error: null };
  } catch (error) {
    if (request.signal.aborted) throw error;
    return { error: reportErrorMessage(error, "Zahtev za izveštaj nije izvršen. Pokušajte ponovo.") };
  }
}
