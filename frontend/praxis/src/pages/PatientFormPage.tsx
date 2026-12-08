import { useRef } from "react";
import { useActionData, useNavigation, useOutletContext, useSubmit } from "react-router";
import type { savePatientAction } from "../api/neo4j/patientRoutes";
import { Field, ModuleForm } from "../components/ModuleForm";
import { Page } from "../components/Page";
import { formatBirthDate, parseBirthDate, patientSexLabels } from "../patients";
import type { PatientDetails } from "../patients";

export function PatientFormPage() {
  const patient = useOutletContext<PatientDetails | null>();
  const submit = useSubmit();
  const navigation = useNavigation();
  const result = useActionData<typeof savePatientAction>();
  const birthDateInput = useRef<HTMLInputElement>(null);
  const saving = navigation.state !== "idle";

  function savePatient(data: FormData) {
    if (saving) return;

    const dateOfBirth = parseBirthDate(String(data.get("dateOfBirth")));
    if (!dateOfBirth) {
      birthDateInput.current?.setCustomValidity(
        "Unesite važeći datum rođenja u formatu DD/MM/GGGG. Datum može biti najkasnije današnji.",
      );
      birthDateInput.current?.reportValidity();
      return;
    }

    const details: PatientDetails = {
      firstName: String(data.get("firstName")).trim(),
      lastName: String(data.get("lastName")).trim(),
      dateOfBirth,
      sex: String(data.get("sex")) as PatientDetails["sex"],
      phone: String(data.get("phone")).trim(),
    };

    void submit(details, { method: "post", encType: "application/json", replace: true });
  }

  return (
    <Page title={patient ? "Izmena kartona pacijenta" : "Novi pacijent"}>
      <ModuleForm
        title="Lični podaci pacijenta"
        action={saving ? "Čuvanje…" : patient ? "Sačuvaj izmene" : "Sačuvaj pacijenta"}
        cancelTo={patient ? ".." : "/"}
        pending={saving}
        onSubmit={savePatient}
      >
        {result?.error && <p role="alert" className="text-sm text-red-800 sm:col-span-2">{result.error}</p>}
        <Field id="first-name" label="Ime">
          <input
            id="first-name"
            name="firstName"
            type="text"
            defaultValue={patient?.firstName}
            maxLength={100}
            required
            pattern={".*\\S.*"}
            className="aero-input"
          />
        </Field>
        <Field id="last-name" label="Prezime">
          <input
            id="last-name"
            name="lastName"
            type="text"
            defaultValue={patient?.lastName}
            maxLength={100}
            required
            pattern={".*\\S.*"}
            className="aero-input"
          />
        </Field>
        <Field id="date-of-birth" label="Datum rođenja">
          <input
            ref={birthDateInput}
            id="date-of-birth"
            name="dateOfBirth"
            type="text"
            defaultValue={patient ? formatBirthDate(patient.dateOfBirth) : undefined}
            placeholder="DD/MM/GGGG"
            aria-describedby="birth-date-format"
            onInput={(event) => event.currentTarget.setCustomValidity("")}
            required
            className="aero-input"
          />
          <span id="birth-date-format" className="sr-only">
            Dve cifre za dan, dve za mesec i četiri za godinu, odvojene kosom
            crtom.
          </span>
        </Field>
        <Field id="sex" label="Pol">
          <select
            id="sex"
            name="sex"
            defaultValue={patient?.sex ?? ""}
            required
            className="aero-input"
          >
            <option value="" disabled hidden>
              Izaberite pol
            </option>
            {Object.entries(patientSexLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <Field id="phone" label="Telefon" optional>
          <input id="phone" name="phone" type="tel" defaultValue={patient?.phone} maxLength={64} className="aero-input" />
        </Field>
      </ModuleForm>
    </Page>
  );
}
