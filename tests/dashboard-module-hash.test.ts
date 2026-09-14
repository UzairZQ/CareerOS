import { describe, expect, it } from "vitest";
import { dashboardModules, hashForModule, moduleFromHash } from "@/lib/dashboard-module-hash";
import { navItems } from "@/components/dashboard-navigation";

describe("dashboard module hash", () => {
  it("round-trips every module", () => {
    for (const id of dashboardModules) {
      expect(moduleFromHash(hashForModule(id))).toBe(id);
    }
  });

  it("keeps the overview out of the URL", () => {
    expect(hashForModule("overview")).toBe("");
    expect(moduleFromHash("")).toBe("overview");
  });

  it("reads hashes with or without the #, in any case", () => {
    expect(moduleFromHash("#cv-check")).toBe("cv-check");
    expect(moduleFromHash("work-hours")).toBe("work-hours");
    expect(moduleFromHash("#Applications")).toBe("applications");
  });

  it("falls back to the overview for unknown hashes", () => {
    expect(moduleFromHash("#settings")).toBe("overview");
    expect(moduleFromHash("#constructor")).toBe("overview");
    expect(moduleFromHash("#%E0%A4%A")).toBe("overview");
  });

  it("lists the same modules as the navigation", () => {
    expect(navItems.map((item) => item.module).sort()).toEqual([...dashboardModules].sort());
  });
});
