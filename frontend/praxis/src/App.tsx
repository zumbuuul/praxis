import { createBrowserRouter, createRoutesFromElements, Link, Route } from "react-router";
import { RouterProvider } from "react-router/dom";
import { deletePatientAction, loadPatient, loadPatients, savePatientAction, shouldRevalidatePatient } from "./api/neo4j/patientRoutes";
import { changeReportAction, loadReports } from "./api/redis/reportRoutes";
import { AppLayout } from "./components/AppLayout";
import { Page } from "./components/Page";
import { PatientFormPage } from "./pages/PatientFormPage";
import { PatientLoadError } from "./pages/PatientLoadError";
import { PatientPage, PatientRoute } from "./pages/PatientPage";
import { PatientsPage } from "./pages/PatientsPage";
import { ReportsPage } from "./pages/ReportsPage";
import { SymptomsPage } from "./pages/SymptomsPage";
import { TherapyPage } from "./pages/TherapyPage";

function PatientLoading({ title }: { title: string }) {
  return <Page title={title}><p role="status">Učitavanje…</p></Page>;
}

const router = createBrowserRouter(
  createRoutesFromElements(
    <Route element={<AppLayout />}>
      <Route
        index
        element={<PatientsPage />}
        loader={loadPatients}
        hydrateFallbackElement={<PatientLoading title="Registar pacijenata" />}
        errorElement={<PatientLoadError register />}
      />
      <Route path="pacijenti/novi" element={<PatientFormPage />} action={savePatientAction} />
      <Route
        path="pacijenti/:patientId"
        element={<PatientRoute />}
        loader={loadPatient}
        shouldRevalidate={shouldRevalidatePatient}
        hydrateFallbackElement={<PatientLoading title="Karton pacijenta" />}
        errorElement={<PatientLoadError />}
      >
        <Route index element={<PatientPage />} action={deletePatientAction} />
        <Route path="izmena" element={<PatientFormPage />} action={savePatientAction} />
        <Route path="terapija" element={<TherapyPage />} />
        <Route path="simptomi" element={<SymptomsPage />} />
        <Route path="izvestaji" element={<ReportsPage />} loader={loadReports} action={changeReportAction} />
      </Route>
      <Route
        path="*"
        element={
          <Page title="Stranica nije pronađena">
            <Link to="/" className="aero-button">Nazad na registar pacijenata</Link>
          </Page>
        }
      />
    </Route>,
  ),
);

export default function App() {
  return <RouterProvider router={router} />;
}
