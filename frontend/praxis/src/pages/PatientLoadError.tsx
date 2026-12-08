import { Link, useRevalidator, useRouteError } from "react-router";
import { PatientApiError } from "../api/neo4j/patientApi";
import { Page } from "../components/Page";

export function PatientLoadError({ register = false }: { register?: boolean }) {
  const error = useRouteError();
  const revalidator = useRevalidator();
  const missing = error instanceof PatientApiError && [404, 422].includes(error.status);

  return (
    <Page title={register ? "Registar pacijenata" : "Karton pacijenta"}>
      <div className="work-panel space-y-3 p-4 sm:p-5">
        <p role="alert" className="font-semibold">
          {missing ? "Karton nije pronađen." : "Podaci o pacijentima trenutno nisu dostupni."}
        </p>
        {register && (
          <button
            type="button"
            className="aero-button"
            disabled={revalidator.state !== "idle"}
            onClick={() => void revalidator.revalidate()}
          >
            Pokušaj ponovo
          </button>
        )}
        {!register && <Link to="/" className="aero-button">Nazad na registar pacijenata</Link>}
      </div>
    </Page>
  );
}
