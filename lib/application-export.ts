export type ExportableApplication = {
  applied_date: string | null;
  company: string;
  follow_up_date: string | null;
  location: string | null;
  notes: string | null;
  role: string;
  source: string | null;
  status: string;
  url: string | null;
};

const columns: Array<[keyof ExportableApplication, string]> = [
  ["company", "Company"],
  ["role", "Role"],
  ["status", "Status"],
  ["applied_date", "Applied"],
  ["follow_up_date", "Follow-up"],
  ["location", "Location"],
  ["source", "Source"],
  ["url", "URL"],
  ["notes", "Notes"],
];

// Spreadsheet apps run a cell that starts with one of these as a formula.
const formulaStart = /^[=+\-@\t\r]/;

export function csvCell(value: string | null) {
  if (!value) return "";
  const safe = formulaStart.test(value) ? `'${value}` : value;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function applicationsToCsv(applications: ExportableApplication[]) {
  const header = columns.map(([, label]) => label).join(",");
  const rows = applications.map((application) =>
    columns.map(([key]) => csvCell(application[key])).join(","),
  );
  return [header, ...rows].join("\r\n") + "\r\n";
}

export function exportFileName(today: Date) {
  return `careeros-applications-${today.toISOString().slice(0, 10)}.csv`;
}
