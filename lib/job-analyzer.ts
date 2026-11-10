import type { JobAnalysis, SkillMatch } from "@/lib/analyzer-types";
import { countMatches, unique } from "@/lib/analyzer-utils";

const skillDictionary: Array<Omit<SkillMatch, "requirement" | "hits"> & { aliases: string[] }> = [
  { skill: "HTML", category: "frontend", aliases: ["html", "semantic html"] },
  { skill: "CSS", category: "frontend", aliases: ["css", "scss", "sass", "responsive design"] },
  { skill: "JavaScript", category: "frontend", aliases: ["javascript", "js", "ecmascript"] },
  { skill: "TypeScript", category: "frontend", aliases: ["typescript", "ts"] },
  { skill: "React", category: "frontend", aliases: ["react", "react.js", "reactjs"] },
  { skill: "Next.js", category: "frontend", aliases: ["next.js", "nextjs"] },
  { skill: "Tailwind CSS", category: "frontend", aliases: ["tailwind", "tailwind css"] },
  { skill: "Accessibility", category: "frontend", aliases: ["accessibility", "a11y", "wcag"] },
  { skill: "Node.js", category: "backend", aliases: ["node.js", "nodejs", "node"] },
  { skill: "REST APIs", category: "backend", aliases: ["rest", "rest api", "restful"] },
  { skill: "PostgreSQL", category: "backend", aliases: ["postgresql", "postgres"] },
  { skill: "Supabase", category: "backend", aliases: ["supabase"] },
  { skill: "Authentication", category: "backend", aliases: ["authentication", "auth", "oauth", "login"] },
  { skill: "Python", category: "data", aliases: ["python"] },
  { skill: "SQL", category: "data", aliases: ["sql", "queries", "data analysis"] },
  { skill: "Git", category: "tools", aliases: ["git", "github", "version control"] },
  { skill: "Docker", category: "tools", aliases: ["docker", "container"] },
  { skill: "Testing", category: "tools", aliases: ["testing", "unit test", "integration test", "playwright", "jest"] },
  { skill: "Agile", category: "process", aliases: ["agile", "scrum", "kanban"] },
  { skill: "German", category: "language", aliases: ["german", "deutsch"] },
  { skill: "English", category: "language", aliases: ["english", "englisch"] },
];

export function skillAliases(skill: string) {
  return skillDictionary.find((entry) => entry.skill === skill)?.aliases ?? [skill.toLowerCase()];
}

// One English display name per city, whichever spelling the ad uses.
const cities = [
  { city: "Berlin", names: ["berlin"] },
  { city: "Frankfurt", names: ["frankfurt"] },
  { city: "Munich", names: ["munich", "münchen", "muenchen"] },
  { city: "Hamburg", names: ["hamburg"] },
  { city: "Cologne", names: ["cologne", "köln", "koeln"] },
  { city: "Stuttgart", names: ["stuttgart"] },
];

const requiredSignals = [
  "required",
  "must have",
  "must-have",
  "you have",
  "you bring",
  "requirements",
  "essential",
  "strong knowledge",
  "experience with",
];

const niceSignals = [
  "nice to have",
  "nice-to-have",
  "preferred",
  "bonus",
  "plus",
  "advantage",
  "ideally",
  "optional",
];

export function analyzeJobDescription(jobDescription: string): JobAnalysis {
  const rawText = jobDescription.trim();
  const text = rawText.toLowerCase();

  const skills = skillDictionary
    .map((entry) => {
      const hits = countMatches(text, entry.aliases);
      if (hits === 0) return null;
      return {
        skill: entry.skill,
        category: entry.category,
        requirement: classifyRequirement(text, entry.aliases),
        hits,
      } satisfies SkillMatch;
    })
    .filter((match): match is SkillMatch => Boolean(match))
    .sort((a, b) => b.hits - a.hits || a.skill.localeCompare(b.skill));

  const languageRequirements = unique([
    text.includes("german") || text.includes("deutsch") ? extractLanguageLevel(text, "German") : "",
    text.includes("english") || text.includes("englisch") ? extractLanguageLevel(text, "English") : "",
  ]);

  const locationSignals = unique([
    ...cities.filter(({ names }) => names.some((name) => text.includes(name))).map(({ city }) => city),
    text.includes("germany") || text.includes("deutschland") ? "Germany" : "",
  ]);

  const workMode = text.includes("hybrid")
    ? "Hybrid"
    : text.includes("remote")
      ? "Remote"
      : text.includes("on-site") || text.includes("onsite")
        ? "On-site"
        : "Not specified";

  const roleType = classifyRoleType(text);
  const responsibilities = extractResponsibilities(rawText);
  const requiredSkills = skills.filter((skill) => skill.requirement === "required");
  const niceToHaveSkills = skills.filter((skill) => skill.requirement === "nice-to-have");

  return {
    requiredSkills,
    niceToHaveSkills,
    languageRequirements,
    locationSignals,
    workMode,
    roleType,
    responsibilities,
    fitSummary: buildFitSummary(requiredSkills, niceToHaveSkills, languageRequirements, roleType),
  };
}

function classifyRequirement(text: string, aliases: string[]) {
  const segments = text
    .split(/[\n.;]+/)
    .map((segment) => segment.trim())
    .filter(Boolean);
  const matchingSegments = segments.filter((segment) =>
    aliases.some((alias) => countMatches(segment, [alias]) > 0),
  );
  const hasNiceSignal = matchingSegments.some((segment) =>
    niceSignals.some((signal) => segment.includes(signal)),
  );
  const hasRequiredSignal = matchingSegments.some((segment) =>
    requiredSignals.some((signal) => segment.includes(signal)),
  );

  if (hasNiceSignal) return "nice-to-have";
  if (hasRequiredSignal) return "required";
  return "required";
}

function extractLanguageLevel(text: string, language: "German" | "English") {
  // Allows a word ending and a short gap of punctuation or filler, so
  // "German (B2)", "German: C1", "Deutschkenntnisse auf C1-Niveau" and
  // "B2 level German" all read. No commas, so the level of the next
  // language in a list ("English, B2 German") is not borrowed.
  const name = language === "German" ? "(?:german|deutsch)" : "(?:english|englisch)";
  const level = "\\b(a1|a2|b1|b2|c1|c2)\\b";
  const gap = "[a-zäöüß]*[\\s:(–-]*(?:level\\s*|auf\\s*|at\\s*)?";
  const languagePattern = new RegExp(`${name}${gap}${level}|${level}[\\s-]*(?:level\\s*|niveau\\s*)?${name}`, "i");
  const levelMatch = text.match(languagePattern);
  const found = levelMatch?.[1] ?? levelMatch?.[2];
  return found ? `${language} ${found.toUpperCase()}` : language;
}

function classifyRoleType(text: string) {
  // German ads say Werkstudent(in) and Praktikum / Praktikant(in).
  if (text.includes("working student") || text.includes("werkstudent")) return "Working student";
  // Word boundaries: "international" and "internal" are not internships.
  if (/\b(?:intern|internship|interns)\b/.test(text) || /praktik(?:um|ant)/.test(text)) return "Internship";
  if (text.includes("frontend") || text.includes("react")) return "Frontend development";
  if (text.includes("full stack") || text.includes("fullstack")) return "Full-stack development";
  if (text.includes("data analyst") || text.includes("analytics")) return "Data analytics";
  if (text.includes("ui/ux") || text.includes("product designer")) return "Product design";
  return "Early-career tech role";
}

function extractResponsibilities(rawText: string) {
  const lines = rawText
    .split(/\n|•|-/)
    .map((line) => line.trim())
    .filter((line) => line.length >= 32 && line.length <= 180);

  const responsibilityLines = lines.filter((line) =>
    /build|develop|implement|support|maintain|collaborate|analy[sz]e|design|improve|document|test/i.test(line),
  );

  return unique(responsibilityLines).slice(0, 5);
}

function buildFitSummary(
  requiredSkills: SkillMatch[],
  niceToHaveSkills: SkillMatch[],
  languageRequirements: string[],
  roleType: string,
) {
  const topRequired = requiredSkills.slice(0, 4).map((skill) => skill.skill);
  const topNice = niceToHaveSkills.slice(0, 2).map((skill) => skill.skill);
  const languageText =
    languageRequirements.length > 0
      ? ` Language signal: ${languageRequirements.join(", ")}.`
      : " No explicit language level was detected.";

  if (topRequired.length === 0) {
    return `This looks like a ${roleType.toLowerCase()} but the parser did not find enough known skills yet. Add more JD text or extend the dictionary.`;
  }

  return `This ${roleType.toLowerCase()} mainly asks for ${topRequired.join(", ")}.${
    topNice.length ? ` Nice-to-have signals include ${topNice.join(", ")}.` : ""
  }${languageText} Map every required skill to proof before using it in a CV bullet.`;
}
