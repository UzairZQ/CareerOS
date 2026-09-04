import { describe, expect, it } from "vitest";
import { generateApplicationAssistantSuggestions } from "@/lib/application-assistant";
import type { AssistantEvidenceInput } from "@/lib/analyzer-types";

const jobDescription = `
Frontend Working Student
Requirements: React, TypeScript and Git are required.
You will build reusable UI components and review pull requests.
`;

function evidence(skill: string, confidence: AssistantEvidenceInput["confidence"], summary = "Built a demo") {
  return { confidence, evidence_summary: summary, proof_url: null, skill };
}

describe("generateApplicationAssistantSuggestions", () => {
  it("matches evidence to required skills regardless of case and spacing", () => {
    const result = generateApplicationAssistantSuggestions({
      company: "Example GmbH",
      evidence: [evidence(" react ", "direct"), evidence("typescript", "bridge")],
      jobDescription,
      role: "Frontend Working Student",
    });

    expect(result.proofWarnings.join(" ")).not.toMatch(/React|TypeScript/);
    expect(result.evidenceBackedSkills).toEqual(["react", "typescript"]);
  });

  it("lists each backed skill once", () => {
    const result = generateApplicationAssistantSuggestions({
      company: "",
      evidence: [evidence("React", "direct"), evidence("react", "basic")],
      jobDescription,
      role: "",
    });

    expect(result.evidenceBackedSkills).toEqual(["React"]);
  });

  it("ignores learning, missing and empty-summary rows as evidence", () => {
    const result = generateApplicationAssistantSuggestions({
      company: "Example GmbH",
      evidence: [evidence("React", "learning"), evidence("Git", "missing"), evidence("TypeScript", "direct", "  ")],
      jobDescription,
      role: "Frontend Working Student",
    });

    expect(result.evidenceBackedSkills).toEqual([]);
    expect(result.subtitle).toMatch(/building proof/);
  });

  it("falls back to the detected role and a neutral employer for blank labels", () => {
    const result = generateApplicationAssistantSuggestions({
      company: "   ",
      evidence: [evidence("React", "direct")],
      jobDescription,
      role: "   ",
    });

    expect(result.subtitle.startsWith(" ")).toBe(false);
    expect(result.coverLetterUsp).toMatch(/^For this employer,/);
  });
});
