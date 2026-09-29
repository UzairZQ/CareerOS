import { describe, expect, it } from "vitest";
import { daysBetween, groupFollowUps } from "@/lib/follow-ups";

type Status = "saved" | "applied" | "interview" | "rejected" | "offer";

function app(id: string, follow_up_date: string | null, status: Status = "applied") {
  return { company: `Company ${id}`, follow_up_date, id, role: "Working Student", status };
}

describe("groupFollowUps", () => {
  const today = "2026-09-28";

  it("splits open follow-ups into overdue and due within a week", () => {
    const groups = groupFollowUps(
      [app("a", "2026-09-20"), app("b", "2026-09-28"), app("c", "2026-10-05"), app("d", "2026-10-06")],
      today,
    );

    expect(groups.overdue.map((item) => item.id)).toEqual(["a"]);
    expect(groups.dueSoon.map((item) => item.id)).toEqual(["b", "c"]);
  });

  it("sorts each group by date, oldest first", () => {
    const groups = groupFollowUps([app("late", "2026-09-27"), app("early", "2026-09-01")], today);
    expect(groups.overdue.map((item) => item.id)).toEqual(["early", "late"]);
  });

  it("skips finished records and records without a date", () => {
    const groups = groupFollowUps(
      [app("r", "2026-09-20", "rejected"), app("o", "2026-09-29", "offer"), app("n", null)],
      today,
    );

    expect(groups).toEqual({ dueSoon: [], overdue: [] });
  });

  it("crosses month and year ends", () => {
    const groups = groupFollowUps([app("a", "2027-01-03")], "2026-12-30");
    expect(groups.dueSoon).toHaveLength(1);
  });

  it("does not reorder the caller's list", () => {
    const list = [app("b", "2026-09-27"), app("a", "2026-09-01")];
    groupFollowUps(list, today);
    expect(list.map((item) => item.id)).toEqual(["b", "a"]);
  });
});

describe("daysBetween", () => {
  it("counts whole days in both directions", () => {
    expect(daysBetween("2026-09-28", "2026-10-01")).toBe(3);
    expect(daysBetween("2026-09-28", "2026-09-20")).toBe(-8);
  });
});
