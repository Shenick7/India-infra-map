export const INTEL_API_BASE = "https://india-intel-worker.darshancalendar.workers.dev";

export type FeedStatusKind = "ok" | "degraded" | "unconfigured" | "disabled";

export interface IntelFeedSummary {
  id: string;
  name: string;
  status: FeedStatusKind;
  stale: boolean;
  count: number;
  fetchedAtIST: string | null;
  sourceUpdatedAtIST: string | null;
  licence: string;
  attribution: string;
  commercialUse: boolean;
  url: string;
  note?: string;
  lastError?: string;
}

export interface IntelStatusDoc {
  service: string;
  version: string;
  checkedAtUTC: string;
  checkedAtIST: string;
  cronSchedule: string;
  feeds: IntelFeedSummary[];
}

export interface UsgsQuake {
  id: string;
  magnitude: number;
  place: string;
  lat: number;
  lon: number;
  depthKm: number;
  timeUTC: string;
  timeIST: string;
  url: string;
  severity: "minor" | "light" | "moderate" | "strong";
}

export interface QuakesEnvelope {
  source: {
    id: string;
    name: string;
    url: string;
    licence: string;
    attribution: string;
  };
  status: FeedStatusKind;
  stale: boolean;
  fetchedAtIST: string;
  sourceUpdatedAtIST: string | null;
  count: number;
  data: UsgsQuake[];
}

export function quakeSeverityLabel(severity: UsgsQuake["severity"]): string {
  switch (severity) {
    case "strong":
      return "STRONG";
    case "moderate":
      return "MODERATE";
    case "light":
      return "LIGHT";
    default:
      return "MINOR";
  }
}

export function overallHealthBadge(status: IntelStatusDoc | null, failed: boolean): {
  label: string;
  tone: "ok" | "warn" | "muted";
} {
  if (failed && !status) return { label: "Offline", tone: "warn" };
  if (!status) return { label: "Checking…", tone: "muted" };
  const active = status.feeds.filter((f) => f.status === "ok" || f.status === "degraded");
  if (active.some((f) => f.status === "degraded" || f.stale)) {
    return { label: "Degraded", tone: "warn" };
  }
  return { label: "Live", tone: "ok" };
}

async function getJson<T>(path: string, timeoutMs = 7000): Promise<T> {
  const ctrl = new AbortController();
  const id = window.setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const resp = await fetch(`${INTEL_API_BASE}${path}`, { signal: ctrl.signal });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    return (await resp.json()) as T;
  } finally {
    window.clearTimeout(id);
  }
}

export function fetchIntelStatus(): Promise<IntelStatusDoc> {
  return getJson<IntelStatusDoc>("/v1/status?format=json");
}

export function fetchIndiaQuakes(): Promise<QuakesEnvelope> {
  return getJson<QuakesEnvelope>("/v1/public/quakes");
}
