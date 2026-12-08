import { Field, ModuleForm } from "../components/ModuleForm";
import { Page } from "../components/Page";
import { PatientBackLink } from "./PatientPage";

export function TherapyPage() {
  return (
    <Page title="Provera terapije" context={<PatientBackLink />}>
      <ModuleForm title="Lekovi pacijenta" action="Proveri terapiju">
        <Field id="current-medications" label="Lekovi koje pacijent već koristi" wide>
          <textarea
            id="current-medications"
            name="currentMedications"
            rows={4}
            placeholder="Unesite po jedan lek u svaki red"
            className="aero-input resize-y"
          />
        </Field>
        <Field id="medication-to-check" label="Lek za proveru" wide>
          <input id="medication-to-check" name="medicationToCheck" type="text" required className="aero-input" />
        </Field>
      </ModuleForm>
    </Page>
  );
}
