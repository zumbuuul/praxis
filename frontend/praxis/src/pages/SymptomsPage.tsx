import { Field, ModuleForm } from "../components/ModuleForm";
import { Page } from "../components/Page";
import { PatientBackLink } from "./PatientPage";

export function SymptomsPage() {
  return (
    <Page title="Simptomi i dijagnoze" context={<PatientBackLink />}>
      <ModuleForm title="Simptomi pacijenta" action="Pretraži slučajeve">
        <Field id="symptoms" label="Opis simptoma" wide>
          <textarea id="symptoms" name="symptoms" rows={5} required className="aero-input resize-y" />
        </Field>
        <Field id="duration" label="Trajanje simptoma" optional>
          <input
            id="duration"
            name="duration"
            type="text"
            placeholder="Npr. tri dana"
            className="aero-input"
          />
        </Field>
      </ModuleForm>
    </Page>
  );
}
