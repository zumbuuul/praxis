import { Activity, ArrowLeft, ArrowRight, FileText, Pill } from "lucide-react";
import { Form, Link, Outlet, useActionData, useLoaderData, useNavigation, useOutletContext, useParams } from "react-router";
import type { deletePatientAction, loadPatient } from "../api/neo4j/patientRoutes";
import { Page } from "../components/Page";
import { formatBirthDate, patientSexLabels } from "../patients";
import type { PatientDetails } from "../patients";

const patientActions = [
  { path: "terapija", title: "Provera terapije", description: "Unesite lekove za proveru interakcija.", icon: Pill },
  { path: "simptomi", title: "Simptomi i dijagnoze", description: "Unesite simptome za pretragu sličnih slučajeva.", icon: Activity },
  { path: "izvestaji", title: "Izveštaji", description: "Generišite i preuzmite PDF izveštaje.", icon: FileText },
];

export function PatientRoute() {
  const patient = useLoaderData<typeof loadPatient>();
  const { patientId } = useParams();
  return <Outlet key={patientId} context={patient} />;
}

export function PatientPage() {
  const patient = useOutletContext<PatientDetails>();
  const result = useActionData<typeof deletePatientAction>();
  const navigation = useNavigation();
  const details = [
    { label: "Datum rođenja", value: formatBirthDate(patient.dateOfBirth) },
    { label: "Pol", value: patientSexLabels[patient.sex] },
    { label: "Telefon", value: patient.phone || "—" },
  ];

  return (
    <Page
      title="Karton pacijenta"
      context={
        <Link to="/" className="inline-flex max-w-full items-center gap-1.5 font-semibold text-brand hover:underline">
          <ArrowLeft size={15} className="shrink-0" aria-hidden="true" />
          Registar pacijenata
        </Link>
      }
    >
      <section className="work-panel" aria-labelledby="patient-name">
        <h2 id="patient-name" className="panel-bar px-4 py-3 text-lg font-semibold wrap-anywhere sm:px-5">
          {patient.firstName} {patient.lastName}
        </h2>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-4 p-4 sm:grid-cols-3 sm:p-5">
          {details.map(({ label, value }) => (
            <div key={label} className="min-w-0">
              <dt className="text-xs font-medium text-muted">{label}</dt>
              <dd className="mt-1 font-semibold wrap-anywhere">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-wrap items-center gap-2 border-t border-line bg-panel px-4 py-3 sm:px-5">
          <Link to="izmena" className="aero-button">Izmeni podatke</Link>
          <Form
            method="post"
            onSubmit={(event) => {
              if (!window.confirm(`Obrisati karton za pacijenta ${patient.firstName} ${patient.lastName}?`)) {
                event.preventDefault();
              }
            }}
          >
            <button type="submit" disabled={navigation.state !== "idle"} className="aero-button">
              Obriši karton
            </button>
          </Form>
          {result?.error && <p role="alert" className="w-full text-sm text-red-800">{result.error}</p>}
        </div>
      </section>

      <nav aria-label="Rad sa izabranim pacijentom" className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {patientActions.map(({ path, title, description, icon: Icon }) => (
          <Link
            key={path}
            to={path}
            className="work-panel group flex min-h-20 items-center gap-3 p-4 hover:border-control-line hover:bg-panel sm:gap-4"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-panel border border-line bg-linear-to-b from-white to-[#d5ebf6] text-brand">
              <Icon size={20} aria-hidden="true" />
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="text-base font-semibold text-brand-strong group-hover:underline">{title}</span>
              <span className="text-sm text-muted">{description}</span>
            </span>
            <ArrowRight size={18} className="shrink-0 text-brand" aria-hidden="true" />
          </Link>
        ))}
      </nav>
    </Page>
  );
}

export function PatientBackLink() {
  const patient = useOutletContext<PatientDetails>();

  return (
    <Link
      to=".."
      className="flex min-w-0 items-center gap-1.5 font-semibold text-brand hover:underline"
      aria-label={`Nazad na karton pacijenta ${patient.firstName} ${patient.lastName}`}
    >
      <ArrowLeft size={15} className="shrink-0" aria-hidden="true" />
      <span className="truncate">{patient.firstName} {patient.lastName}</span>
    </Link>
  );
}
