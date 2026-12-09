import { Download, FileText, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { Form, useActionData, useLoaderData, useNavigation, useParams, useRevalidator } from "react-router";
import { reportPdfUrl } from "../api/redis/reportApi";
import type { ReportJob } from "../api/redis/reportApi";
import type { changeReportAction, loadReports } from "../api/redis/reportRoutes";
import { Page } from "../components/Page";
import { PatientBackLink } from "./PatientPage";

const reportStates: Record<ReportJob["status"], { label: string; style: string }> = {
  queued: { label: "Na čekanju", style: "border-line bg-panel text-muted" },
  processing: { label: "U obradi", style: "border-sky-200 bg-sky-50 text-brand-strong" },
  ready: { label: "Spreman", style: "border-emerald-200 bg-emerald-50 text-emerald-800" },
  failed: { label: "Neuspešan", style: "border-red-200 bg-red-50 text-red-800" },
};

const reportDate = new Intl.DateTimeFormat("sr-Latn-RS", { dateStyle: "short", timeStyle: "medium" });
const pollIntervalMs = 2500;

export function ReportsPage() {
  const { reports: loadedReports, error } = useLoaderData<typeof loadReports>();
  const { patientId } = useParams();
  const result = useActionData<typeof changeReportAction>();
  const navigation = useNavigation();
  const { revalidate, state: refreshState } = useRevalidator();
  const isSaving = navigation.state !== "idle";
  const isRefreshing = refreshState !== "idle";

  const [lastReports, setLastReports] = useState(loadedReports);
  if (loadedReports && loadedReports !== lastReports) setLastReports(loadedReports);
  const reports = loadedReports ?? lastReports;
  const hasActiveJobs = reports?.some(({ status }) => status === "queued" || status === "processing");

  useEffect(() => {
    if (!hasActiveJobs || isSaving || isRefreshing) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) void revalidate();
    }, pollIntervalMs);
    return () => window.clearInterval(timer);
  }, [hasActiveJobs, isRefreshing, isSaving, revalidate]);

  return (
    <Page title="Izveštaji" context={<PatientBackLink />}>
      <section className="work-panel" aria-labelledby="reports-title">
        <header className="panel-bar flex flex-wrap items-center justify-between gap-3 p-3 sm:px-5">
          <h2 id="reports-title" className="text-base font-semibold text-brand-strong">PDF izveštaji</h2>
          <Form method="post" replace>
            <button
              type="submit"
              name="intent"
              value="create"
              className="aero-button aero-button--primary"
              disabled={isSaving}
            >
              <FileText size={16} aria-hidden="true" />
              {navigation.formData?.get("intent") === "create" ? "Slanje zahteva…" : "Generiši PDF"}
            </button>
          </Form>
        </header>

        {result?.error && (
          <p role="alert" className="border-b border-line px-3 py-3 text-sm text-red-800 sm:px-5">
            {result.error}
          </p>
        )}
        {error && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-3 sm:px-5">
            <p role="alert" className="text-sm text-red-800">{error}</p>
            <button
              type="button"
              className="aero-button"
              onClick={() => void revalidate()}
              disabled={isRefreshing || isSaving}
            >
              <RefreshCw size={15} aria-hidden="true" />
              {isRefreshing ? "Učitavanje…" : "Učitaj ponovo"}
            </button>
          </div>
        )}

        {reports?.length === 0 && !error && (
          <p className="px-3 py-12 text-center text-sm text-muted sm:px-5">
            Za ovog pacijenta još nema PDF izveštaja.
          </p>
        )}

        {!!reports?.length && (
          <ul className="divide-y divide-line/70">
            {reports.map((job) => (
              <li key={job.id} className="flex flex-wrap items-center justify-between gap-3 px-3 py-3 sm:px-5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    <time dateTime={job.createdAt} className="font-semibold text-ink">
                      {reportDate.format(new Date(job.createdAt))}
                    </time>
                    <span role="status" className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${reportStates[job.status].style}`}>
                      {reportStates[job.status].label}
                    </span>
                  </div>
                  {job.status === "failed" && job.error && (
                    <p className="mt-1.5 text-sm text-red-800">{job.error}</p>
                  )}
                </div>
                {(job.status === "ready" || job.status === "failed") && (
                  <Form method="post" replace className="flex flex-wrap items-center gap-2">
                    <input type="hidden" name="jobId" value={job.id} />
                    {job.status === "ready" ? (
                      <a href={reportPdfUrl(patientId!, job.id)} download="izvestaj-o-pacijentu.pdf" className="aero-button">
                        <Download size={15} aria-hidden="true" />
                        Preuzmi PDF
                      </a>
                    ) : (
                      <button type="submit" name="intent" value="retry" className="aero-button" disabled={isSaving}>
                        Ponovi obradu
                      </button>
                    )}
                    <button type="submit" name="intent" value="delete" className="aero-button" disabled={isSaving}>
                      Obriši
                    </button>
                  </Form>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </Page>
  );
}
