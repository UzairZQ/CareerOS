import { describe, expect, it } from "vitest";
import { isCalendarDate } from "@/lib/calendar-date";
import { createApplicationSchema } from "@/lib/application-validation";
import { workHourLogSchema } from "@/lib/dashboard-validation";

describe("isCalendarDate", () => {
  it.each(["2026-01-01", "2026-02-28", "2028-02-29", "2026-12-31"])("accepts %s", (value) => {
    expect(isCalendarDate(value)).toBe(true);
  });

  it.each(["2026-02-29", "2026-02-31", "2026-04-31", "2026-13-01", "2026-00-10", "2026-01-00"])(
    "rejects the impossible date %s",
    (value) => {
      expect(isCalendarDate(value)).toBe(false);
    },
  );

  it.each(["", "2026-1-01", "01.02.2026", "2026-01-01T00:00:00Z", " 2026-01-01"])(
    "rejects the malformed value %j",
    (value) => {
      expect(isCalendarDate(value)).toBe(false);
    },
  );
});

describe("schemas use the strict date check", () => {
  it("rejects a follow-up date that rolls over", () => {
    const result = createApplicationSchema.safeParse({
      company: "Example GmbH",
      follow_up_date: "2026-02-31",
      role: "Working Student",
      status: "saved",
      url: "",
    });

    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => issue.path[0])).toEqual(["follow_up_date"]);
  });

  it("rejects a work log on 31 April but keeps 30 April", () => {
    const log = {
      day_type: "half",
      employer: "",
      hours: 4,
      notes: "",
      user_id: "11111111-1111-4111-8111-111111111111",
    };

    expect(workHourLogSchema.safeParse({ ...log, work_date: "2026-04-30" }).success).toBe(true);
    expect(workHourLogSchema.safeParse({ ...log, work_date: "2026-04-31" }).success).toBe(false);
  });
});
