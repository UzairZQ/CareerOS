import { describe, expect, it } from "vitest";
import { calculateWorkHourStats, effectiveDayType } from "@/lib/work-hours";

describe("work-hour allowance calculations", () => {
  it("combines full and half days against the shared yearly allowance", () => {
    const stats = calculateWorkHourStats(
      [
        ...Array.from({ length: 140 }, (_, index) => ({
          day_type: "full" as const,
          employer: "Employer",
          hours: 4,
          id: `full-${index}`,
          notes: null,
          work_date: "2026-01-01",
        })),
        ...Array.from({ length: 2 }, (_, index) => ({
          day_type: "half" as const,
          employer: "Employer",
          hours: 2,
          id: `half-${index}`,
          notes: null,
          work_date: "2026-01-02",
        })),
      ],
      new Date("2026-07-10T12:00:00.000Z"),
    );

    expect(stats.yearlyEquivalentDays).toBe(141);
    expect(stats.isYearlyCompliant).toBe(false);
    expect(stats.status).toBe("over-limit");
  });

  it("keeps the maximum equivalent allowance compliant", () => {
    const stats = calculateWorkHourStats(
      [
        ...Array.from({ length: 139 }, (_, index) => ({
          day_type: "full" as const,
          employer: "Employer",
          hours: 4,
          id: `full-${index}`,
          notes: null,
          work_date: "2026-01-01",
        })),
        {
          day_type: "half" as const,
          employer: "Employer",
          hours: 2,
          id: "half",
          notes: null,
          work_date: "2026-01-02",
        },
      ],
      new Date("2026-07-10T12:00:00.000Z"),
    );

    expect(stats.yearlyEquivalentDays).toBe(139.5);
    expect(stats.isYearlyCompliant).toBe(true);
  });

  it("counts a half-day record over 4 hours as a full day", () => {
    const stats = calculateWorkHourStats(
      [
        { day_type: "half", employer: null, hours: 4, id: "a", notes: null, work_date: "2026-03-02" },
        { day_type: "half", employer: null, hours: 4.5, id: "b", notes: null, work_date: "2026-03-03" },
      ],
      new Date("2026-07-10T12:00:00.000Z"),
    );

    expect(stats.yearlyHalfDays).toBe(1);
    expect(stats.yearlyFullDays).toBe(1);
    expect(stats.yearlyEquivalentDays).toBe(1.5);
  });
});

describe("effectiveDayType", () => {
  it.each([
    ["half", 3.75, "half"],
    ["half", 4, "half"],
    ["half", 4.25, "full"],
    ["full", 2, "full"],
  ] as const)("treats a %s record of %f hours as %s", (dayType, hours, expected) => {
    expect(effectiveDayType({ day_type: dayType, hours })).toBe(expected);
  });
});
