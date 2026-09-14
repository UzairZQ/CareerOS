// Pure helpers for keeping the open dashboard module in the URL hash,
// so a reload or a shared link lands on the same module.
export const dashboardModules = [
  "overview",
  "applications",
  "work-hours",
  "skill-gap",
  "cv-check",
  "assistant",
  "profile",
  "ai-insights",
] as const;

export type DashboardModuleId = (typeof dashboardModules)[number];

export function moduleFromHash(hash: string): DashboardModuleId {
  let value: string;
  try {
    value = decodeURIComponent(hash.replace(/^#/, "")).trim().toLowerCase();
  } catch {
    return "overview";
  }
  return (dashboardModules as readonly string[]).includes(value)
    ? (value as DashboardModuleId)
    : "overview";
}

export function hashForModule(module: DashboardModuleId) {
  return module === "overview" ? "" : `#${module}`;
}
