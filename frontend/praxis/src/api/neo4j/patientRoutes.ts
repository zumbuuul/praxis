import { matchPath, redirect } from "react-router";
import type { ActionFunctionArgs, LoaderFunctionArgs, ShouldRevalidateFunctionArgs } from "react-router";
import type { PatientDetails } from "../../patients";
import {
  createPatient,
  deletePatient,
  getPatient,
  listPatients,
  PatientApiError,
  updatePatient,
} from "./patientApi";

function patientPath(patientId: string) {
  return `/pacijenti/${patientId}`;
}

export async function loadPatients({ request }: LoaderFunctionArgs) {
  const patients = await listPatients(request.signal);
  return patients.map(({ patientId, details }) => ({ href: patientPath(patientId), details }));
}

export function loadPatient({ params, request }: LoaderFunctionArgs) {
  return getPatient(params.patientId!, request.signal);
}

export function shouldRevalidatePatient({ currentUrl, nextUrl, defaultShouldRevalidate }: ShouldRevalidateFunctionArgs) {
  if (currentUrl.pathname === nextUrl.pathname && matchPath("/pacijenti/:patientId/izvestaji", nextUrl.pathname)) {
    return false;
  }
  return defaultShouldRevalidate;
}

export async function savePatientAction({ params, request }: ActionFunctionArgs) {
  const details: PatientDetails = await request.json();

  try {
    const { patientId } = params.patientId
      ? await updatePatient(params.patientId, details, request.signal)
      : await createPatient(details, request.signal);
    return redirect(patientPath(patientId));
  } catch (error) {
    if (error instanceof PatientApiError && error.status === 404) throw error;
    if (error instanceof PatientApiError && error.status === 422) {
      return { error: "Proverite podatke u formularu i pokušajte ponovo." };
    }
    return { error: "Karton nije sačuvan. Pokušajte ponovo." };
  }
}

export async function deletePatientAction({ params, request }: ActionFunctionArgs) {
  try {
    await deletePatient(params.patientId!, request.signal);
    return redirect("/");
  } catch (error) {
    if (error instanceof PatientApiError && error.status === 404) return redirect("/");
    return { error: "Karton nije obrisan. Pokušajte ponovo." };
  }
}
