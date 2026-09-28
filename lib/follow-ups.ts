type FollowUpCandidate = {
  company: string;
  follow_up_date: string | null;
  id: string;
  role: string;
  status: "saved" | "applied" | "interview" | "rejected" | "offer";
};

export type FollowUpGroups<T extends FollowUpCandidate> = {
  overdue: T[];
  dueSoon: T[];
};

// Rejected and offer records are finished, so their follow-up dates no longer matter.
const openStatuses = new Set<FollowUpCandidate["status"]>(["saved", "applied", "interview"]);

export function groupFollowUps<T extends FollowUpCandidate>(
  applications: T[],
  today: string,
  windowDays = 7,
): FollowUpGroups<T> {
  const windowEnd = addDays(today, windowDays);
  const open = applications
    .filter((application) => application.follow_up_date && openStatuses.has(application.status))
    .sort((a, b) => a.follow_up_date!.localeCompare(b.follow_up_date!));

  return {
    overdue: open.filter((application) => application.follow_up_date! < today),
    dueSoon: open.filter(
      (application) => application.follow_up_date! >= today && application.follow_up_date! <= windowEnd,
    ),
  };
}

export function daysBetween(from: string, to: string) {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

function addDays(date: string, days: number) {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}
