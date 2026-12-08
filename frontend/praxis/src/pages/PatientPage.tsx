import { Activity, ArrowLeft, ArrowRight, Pill } from "lucide-react";
import { Link, Outlet, useOutletContext, useParams } from "react-router";
import { Page } from "../components/Page";
import { formatBirthDate, patientSexLabels } from "../patients";
import type { Patient } from "../patients";

const patientActions = [
  { path: "terapija", title: "Provera terapije", description: "Unesite lekove za proveru interakcija.", icon: Pill },
  { path: "simptomi", title: "Simptomi i dijagnoze", description: "Unesite simptome za pretragu sličnih slučajeva.", icon: Activity },
];

export function PatientRoute({ patients }: { patients: Patient[] }) {
  const { patientId } = useParams();
  const patient = patients.find(({ id }) => id === patientId);

  if (!patient) {
    return (
      <Page title="Karton nije dostupan">
        <Link to="/" className="aero-button">Nazad na registar pacijenata</Link>
      </Page>
    );
  }

  return <Outlet key={patient.id} context={patient} />;
}

export function PatientPage() {
  const patient = useOutletContext<Patient>();
  const details = [
    { label: "Broj kartona", value: patient.recordNumber },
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
        <dl className="grid grid-cols-2 gap-x-4 gap-y-4 p-4 sm:grid-cols-4 sm:p-5">
          {details.map(({ label, value }) => (
            <div key={label} className="min-w-0">
              <dt className="text-xs font-medium text-muted">{label}</dt>
              <dd className="mt-1 font-semibold wrap-anywhere">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <nav aria-label="Rad sa izabranim pacijentom" className="mt-4 grid gap-3 sm:grid-cols-2">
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
  const patient = useOutletContext<Patient>();

  return (
    <Link
      to={`/pacijenti/${patient.id}`}
      className="flex min-w-0 items-center gap-1.5 font-semibold text-brand hover:underline"
      aria-label={`Nazad na karton pacijenta ${patient.firstName} ${patient.lastName}`}
    >
      <ArrowLeft size={15} className="shrink-0" aria-hidden="true" />
      <span className="truncate">{patient.firstName} {patient.lastName}</span>
    </Link>
  );
}
