import type { LeadSearch, Stage } from "./types";

const searchStatuses = new Set<LeadSearch["status"]>(["all", "no-site", "social", "outdated", "active"]);
const stages = new Set<Stage>(["found", "generated", "sent", "negotiating", "closed"]);

export function isGooglePlacesConfigured() {
  return Boolean(process.env.GOOGLE_PLACES_API_KEY?.trim());
}

export function isStage(value: unknown): value is Stage {
  return typeof value === "string" && stages.has(value as Stage);
}

export function parseLeadSearch(value: unknown, { allowMissingLocation = false } = {}): LeadSearch | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return;
  const data = value as Record<string, unknown>;
  const niche = typeof data.niche === "string" ? data.niche.trim() : "";
  const location = typeof data.location === "string" ? data.location.trim() : "";
  const rawRadius = data.radius ?? 10;
  const radius = typeof rawRadius === "number" || typeof rawRadius === "string" ? Number(rawRadius) : NaN;
  const status = (data.status ?? "all") as LeadSearch["status"];
  if ((!location && !allowMissingLocation) || location.length > 150 || niche.length > 100) return;
  if (!Number.isFinite(radius) || radius < 0.5 || radius > 100) return;
  if (!searchStatuses.has(status)) return;
  const { minRating } = data;
  if (minRating === undefined) return { niche, location, radius, status };
  if (typeof minRating !== "number" || !Number.isFinite(minRating) || minRating < 1 || minRating > 5) return;
  return { niche, location, radius, status, minRating };
}
