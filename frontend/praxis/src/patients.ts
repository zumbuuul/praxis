export const patientSexLabels = {
  male: "Muški",
  female: "Ženski",
  nonbinary: "Nonbinary",
};

export type PatientDetails = {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  sex: keyof typeof patientSexLabels;
  phone: string;
};

export type Patient = PatientDetails & {
  id: string;
  recordNumber: string;
};

export function parseBirthDate(value: string) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
  if (!match) return null;

  const [, day, month, year] = match;
  const isoDate = `${year}-${month}-${day}`;
  const date = new Date(`${isoDate}T00:00:00Z`);
  if (year === "0000" || Number.isNaN(date.getTime()) || !date.toISOString().startsWith(isoDate)) {
    return null;
  }

  const today = new Date();
  const localToday = [today.getFullYear(), today.getMonth() + 1, today.getDate()]
    .map((part) => String(part).padStart(2, "0"))
    .join("-");

  return isoDate <= localToday ? isoDate : null;
}

export function formatBirthDate(dateOfBirth: string) {
  const [year, month, day] = dateOfBirth.split("-");
  return `${day}/${month}/${year}`;
}
