import { describe, expect, it } from "vitest";
import { applicationsToCsv, csvCell, exportFileName } from "@/lib/application-export";

const base = {
  applied_date: "2026-08-20",
  company: "Example GmbH",
  follow_up_date: null,
  location: "Berlin",
  notes: null,
  role: "Working Student Frontend",
  source: "LinkedIn",
  status: "applied",
  url: "https://example.com/jobs/1",
};

describe("csvCell", () => {
  it("leaves plain text alone and empties null", () => {
    expect(csvCell("Berlin")).toBe("Berlin");
    expect(csvCell(null)).toBe("");
    expect(csvCell("")).toBe("");
  });

  it("quotes commas, quotes and line breaks", () => {
    expect(csvCell("Munich, Bavaria")).toBe('"Munich, Bavaria"');
    expect(csvCell('Said "maybe"')).toBe('"Said ""maybe"""');
    expect(csvCell("line one\nline two")).toBe('"line one\nline two"');
  });

  it.each(["=SUM(A1)", "+49 30 1234", "-1", "@cmd"])("defuses the formula start in %s", (value) => {
    expect(csvCell(value).startsWith("'")).toBe(true);
  });
});

describe("applicationsToCsv", () => {
  it("writes a header and one CRLF row per application", () => {
    const csv = applicationsToCsv([base, { ...base, company: "Second AG", notes: "Call back, Friday" }]);
    const lines = csv.split("\r\n");

    expect(lines[0]).toBe("Company,Role,Status,Applied,Follow-up,Location,Source,URL,Notes");
    expect(lines[1]).toBe(
      "Example GmbH,Working Student Frontend,applied,2026-08-20,,Berlin,LinkedIn,https://example.com/jobs/1,",
    );
    expect(lines[2]).toMatch(/^Second AG,.*,"Call back, Friday"$/);
    expect(lines).toHaveLength(4);
  });

  it("writes only the header for an empty list", () => {
    expect(applicationsToCsv([])).toBe("Company,Role,Status,Applied,Follow-up,Location,Source,URL,Notes\r\n");
  });
});

describe("exportFileName", () => {
  it("dates the file", () => {
    expect(exportFileName(new Date("2026-09-07T18:00:00Z"))).toBe("careeros-applications-2026-09-07.csv");
  });
});
