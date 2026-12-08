import { useState } from "react";
import { Link, Route, Routes } from "react-router";
import { AppLayout } from "./components/AppLayout";
import { Page } from "./components/Page";
import { NewPatientPage } from "./pages/NewPatientPage";
import { PatientPage, PatientRoute } from "./pages/PatientPage";
import { PatientsPage } from "./pages/PatientsPage";
import { SymptomsPage } from "./pages/SymptomsPage";
import { TherapyPage } from "./pages/TherapyPage";
import type { Patient, PatientDetails } from "./patients";

export default function App() {
  const [patients, setPatients] = useState<Patient[]>([]);

  function addPatient(details: PatientDetails) {
    const id = crypto.getRandomValues(new Uint32Array(4)).join("-");
    setPatients((current) => [
      ...current,
      { ...details, id, recordNumber: String(current.length + 1).padStart(4, "0") },
    ]);
    return id;
  }

  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<PatientsPage patients={patients} />} />
        <Route path="pacijenti/novi" element={<NewPatientPage onCreate={addPatient} />} />
        <Route path="pacijenti/:patientId" element={<PatientRoute patients={patients} />}>
          <Route index element={<PatientPage />} />
          <Route path="terapija" element={<TherapyPage />} />
          <Route path="simptomi" element={<SymptomsPage />} />
        </Route>
        <Route
          path="*"
          element={
            <Page title="Stranica nije pronađena">
              <Link to="/" className="aero-button">Nazad na registar pacijenata</Link>
            </Page>
          }
        />
      </Route>
    </Routes>
  );
}
