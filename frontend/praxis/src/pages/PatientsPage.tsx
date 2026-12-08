import { useState } from "react";
import { ClipboardList, Search, UserPlus } from "lucide-react";
import { Link } from "react-router";
import { Page } from "../components/Page";
import { formatBirthDate, patientSexLabels } from "../patients";
import type { Patient } from "../patients";

const columns = [
  { title: "Broj kartona", className: "w-24 sm:w-32" },
  { title: "Ime i prezime" },
  { title: "Datum rođenja", className: "hidden sm:table-cell" },
  { title: "Pol", className: "hidden md:table-cell" },
  { title: "Telefon", className: "hidden md:table-cell" },
];

const patientCount = new Intl.PluralRules("sr-Latn");

function searchable(value: string) {
  return value
    .toLocaleLowerCase("sr-Latn")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replaceAll("đ", "dj");
}

export function PatientsPage({ patients }: { patients: Patient[] }) {
  const [query, setQuery] = useState("");
  const terms = searchable(query).trim().split(/\s+/u).filter(Boolean);
  const visiblePatients = patients.filter(
    ({ firstName, lastName, recordNumber }) => {
      const text = searchable(`${firstName} ${lastName} ${recordNumber}`);
      return terms.every((term) => text.includes(term));
    },
  );

  return (
    <Page title="Registar pacijenata">
      <section className="work-panel" aria-label="Spisak pacijenata">
        <div className="panel-bar flex flex-wrap items-center justify-between gap-3 p-3 sm:px-4">
          <label className="relative block w-full sm:max-w-80">
            <span className="sr-only">Pretraga pacijenata</span>
            <Search
              className="pointer-events-none absolute top-2.5 left-3 text-muted"
              size={16}
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Ime, prezime ili broj kartona"
              className="aero-input pl-9"
            />
          </label>

          <Link
            to="/pacijenti/novi"
            className="aero-button aero-button--primary"
          >
            <UserPlus size={16} aria-hidden="true" />
            Novi pacijent
          </Link>
        </div>

        <table className="w-full text-left">
          <thead className="border-b border-line bg-[#edf6fb] text-xs font-semibold text-brand-strong">
            <tr>
              {columns.map(({ title, className = "" }) => (
                <th
                  key={title}
                  scope="col"
                  className={`px-3 py-2.5 font-semibold sm:px-4 ${className}`}
                >
                  {title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line/70">
            {visiblePatients.map((patient) => (
              <tr
                key={patient.id}
                className="hover:bg-panel focus-within:bg-panel"
              >
                <td className="px-3 py-3 tabular-nums text-muted sm:px-4">
                  {patient.recordNumber}
                </td>
                <th scope="row" className="px-3 py-1.5 sm:px-4">
                  <Link
                    to={`/pacijenti/${patient.id}`}
                    className="block min-h-9 py-2 font-semibold wrap-anywhere text-brand hover:underline"
                  >
                    {patient.firstName} {patient.lastName}
                  </Link>
                </th>
                <td className="hidden px-4 py-3 sm:table-cell">
                  {formatBirthDate(patient.dateOfBirth)}
                </td>
                <td className="hidden px-4 py-3 md:table-cell">
                  {patientSexLabels[patient.sex]}
                </td>
                <td className="hidden px-4 py-3 wrap-anywhere md:table-cell">
                  {patient.phone || "—"}
                </td>
              </tr>
            ))}
            {visiblePatients.length === 0 && (
              <tr>
                <td colSpan={columns.length} className="px-4 py-12 sm:py-15">
                  <div className="flex flex-col items-center gap-2 text-center">
                    <span className="grid size-16 place-items-center rounded-2xl border border-line bg-linear-to-br from-white via-panel to-[#cce9f7] text-brand shadow-[inset_0_1px_0_white,0_3px_8px_#245f781a]">
                      <ClipboardList
                        size={29}
                        strokeWidth={1.6}
                        aria-hidden="true"
                      />
                    </span>
                    <p className="mt-2 text-base font-semibold">
                      {patients.length
                        ? "Nema rezultata pretrage"
                        : "Registar je prazan"}
                    </p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>

        <div
          role="status"
          className="border-t border-line bg-panel px-4 py-2 text-xs text-muted"
        >
          {visiblePatients.length}{" "}
          {patientCount.select(visiblePatients.length) === "one"
            ? "pacijent"
            : "pacijenta"}
        </div>
      </section>
    </Page>
  );
}
