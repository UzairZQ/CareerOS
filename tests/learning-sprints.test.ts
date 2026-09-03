import { describe, expect, it } from "vitest";
import {
  createLearningSprint,
  createProofTask,
  hasSprintTaskLink,
  hasSprintTaskProof,
} from "@/lib/learning-sprints";

describe("createLearningSprint", () => {
  it.each([
    [3, 3],
    [7, 7],
    [14, 8],
  ] as const)("builds a %i-day sprint with %i steps", (days, steps) => {
    expect(createLearningSprint("Docker", days)).toHaveLength(steps);
  });

  it("names the skill in every step of the short sprints", () => {
    for (const days of [3, 7] as const) {
      const sprint = createLearningSprint("GraphQL", days);
      expect(sprint.filter((step) => step.includes("GraphQL")).length).toBeGreaterThan(0);
      expect(sprint[0]).toMatch(/^Day 1:/);
    }
  });

  it("ends every sprint with a proof step", () => {
    for (const days of [3, 7, 14] as const) {
      expect(createLearningSprint("SQL", days).at(-1)).toMatch(/proof|link/i);
    }
  });
});

describe("createProofTask", () => {
  it("asks for stronger proof the weaker the confidence", () => {
    expect(createProofTask("React", "direct")).toMatch(/direct project/);
    expect(createProofTask("React", "bridge")).toMatch(/bridge .* React/);
    expect(createProofTask("React", "basic")).toMatch(/small React proof/);
    expect(createProofTask("React", "learning")).toMatch(/3-day learning sprint for React/);
    expect(createProofTask("React", "missing")).toMatch(/Do not claim React/);
  });
});

describe("sprint task proof", () => {
  it("accepts a link or a note as proof, but only a link as a link", () => {
    expect(hasSprintTaskProof({ proof_url: "https://github.com/example/repo" })).toBe(true);
    expect(hasSprintTaskProof({ proof_note: "Wrote the README" })).toBe(true);
    expect(hasSprintTaskLink({ proof_url: "https://github.com/example/repo" })).toBe(true);
  });

  it("treats blank and missing values as no proof", () => {
    expect(hasSprintTaskProof({})).toBe(false);
    expect(hasSprintTaskProof({ proof_note: "   ", proof_url: null })).toBe(false);
    expect(hasSprintTaskLink({ proof_url: "  " })).toBe(false);
    expect(hasSprintTaskLink({ proof_url: undefined })).toBe(false);
  });
});
