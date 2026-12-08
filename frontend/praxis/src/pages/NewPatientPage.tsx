import { useRef } from "react";
import { useNavigate } from "react-router";
import { Field, ModuleForm } from "../components/ModuleForm";
import { Page } from "../components/Page";
import { parseBirthDate, patientSexLabels } from "../patients";
import type { PatientDetails } from "../patients";

export function NewPatientPage({
  onCreate,
}: {
  onCreate: (details: PatientDetails) => string;
}) {
  const navigate = useNavigate();
  const birthDateInput = useRef<HTMLInputElement>(null);

  function savePatient(data: FormData) {
    const dateOfBirth = parseBirthDate(String(data.get("dateOfBirth")));
    if (!dateOfBirth) {
      birthDateInput.current?.setCustomValidity(
        "Unesite važeći datum rođenja u formatu DD/MM/GGGG. Datum može biti najkasnije današnji.",
      );
      birthDateInput.current?.reportValidity();
      return;
    }

    const patientId = onCreate({
      firstName: String(data.get("firstName")).trim(),
      lastName: String(data.get("lastName")).trim(),
      dateOfBirth,
      sex: String(data.get("sex")) as PatientDetails["sex"],
      phone: String(data.get("phone")).trim(),
    });

    void navigate(`/pacijenti/${patientId}`, { replace: true });
  }

  return (
    <Page title="Novi pacijent">
      <ModuleForm
        title="Lični podaci pacijenta"
        action="Sačuvaj pacijenta"
        cancelTo="/"
        onSubmit={savePatient}
      >
        <Field id="first-name" label="Ime">
          <input
            id="first-name"
            name="firstName"
            type="text"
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
            defaultValue=""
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
          <input id="phone" name="phone" type="tel" className="aero-input" />
        </Field>
      </ModuleForm>
    </Page>
  );
}
