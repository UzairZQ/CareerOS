"use client";

import { BellRing } from "lucide-react";
import { useEffect, useState } from "react";
import { daysBetween, groupFollowUps } from "@/lib/follow-ups";

type ReminderApplication = Parameters<typeof groupFollowUps>[0][number];

function localToday() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export function FollowUpReminders({ applications }: { applications: ReminderApplication[] }) {
  // "Today" comes from the browser after hydration so the server's time zone never decides it.
  const [today, setToday] = useState<string | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setToday(localToday());
  }, []);

  if (!today) return null;

  const { overdue, dueSoon } = groupFollowUps(applications, today);
  if (overdue.length === 0 && dueSoon.length === 0) return null;

  return (
    <section
      aria-label="Follow-up reminders"
      className="rounded-[20px] border border-[#C77D2E]/35 bg-[#C77D2E]/10 p-4 md:p-5"
    >
      <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.12em] text-[#FFD8B0]">
        <BellRing aria-hidden="true" size={16} />
        Follow-ups
      </h2>
      <ul className="grid gap-2 text-sm text-white/84">
        {[...overdue, ...dueSoon].map((application) => {
          const days = daysBetween(today, application.follow_up_date!);
          const when =
            days < 0 ? `${-days} day${days === -1 ? "" : "s"} overdue` : days === 0 ? "today" : `in ${days} day${days === 1 ? "" : "s"}`;
          return (
            <li className="flex flex-wrap items-baseline justify-between gap-2" key={application.id}>
              <span>
                {application.company} · {application.role}
              </span>
              <span className={`font-mono text-xs ${days < 0 ? "text-[#FFB27A]" : "text-white/64"}`}>{when}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
