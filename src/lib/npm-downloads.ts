export interface NpmPackageDownload {
  name: string;
  created: string;
  through: string;
  firstBucket: string;
  lastBucket: string;
  downloads: number;
  /** The anchored 30-day series; its last day must be the snapshot day. */
  daily?: { day: string; downloads: number }[];
}

export interface NpmCoverage {
  asOf: string;
  through: string;
  anchor: { endpoint: string; day: string };
  note: string;
}

export interface NpmDownloadSnapshot {
  source: "npm";
  period: string;
  endpoints: Record<string, string>;
  coverage: NpmCoverage;
  snapshotDate: string;
  total: number;
  packages: NpmPackageDownload[];
}

export type SnapshotFreshness =
  | { status: "fresh"; ageDays: number }
  | { status: "stale"; ageDays: number }
  | { status: "unavailable"; ageDays: null };

const DAY_MS = 86_400_000;
const DAILY_DAYS = 30;
const MAX_FRESH_DAYS = 10;
const ANCHOR_ENDPOINT = "https://api.npmjs.org/downloads/point/last-day";
const REQUIRED_ENDPOINTS = ["anchor", "registry", "point", "range", "month"];

const canonicalDate = (value: unknown): value is string => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const ms = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === value;
};

const isoUtc = (value: unknown): value is string => {
  if (typeof value !== "string") return false;
  const ms = Date.parse(value);
  return Number.isFinite(ms) && new Date(ms).toISOString() === value;
};

const isCount = (value: unknown): value is number =>
  Number.isSafeInteger(value) && (value as number) >= 0;

const nextDate = (date: string, days: number) =>
  new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS)
    .toISOString()
    .slice(0, 10);

const coverageAgrees = (value: unknown): boolean => {
  if (!value || typeof value !== "object") return false;
  const coverage = value as Partial<NpmCoverage>;
  return (
    isoUtc(coverage.asOf) &&
    canonicalDate(coverage.through) &&
    coverage.anchor?.endpoint === ANCHOR_ENDPOINT &&
    coverage.anchor.day === coverage.through &&
    typeof coverage.note === "string" &&
    coverage.note.length > 0
  );
};

const endpointsDeclared = (value: unknown): boolean =>
  Boolean(
    value &&
      typeof value === "object" &&
      REQUIRED_ENDPOINTS.every(
        (key) =>
          typeof (value as Record<string, unknown>)[key] === "string" &&
          ((value as Record<string, unknown>)[key] as string).length > 0,
      ),
  );

/** A committed npm snapshot counts only when its anchor, coverage, package
    windows and sum all agree. A broken snapshot is unavailable, never a stale
    or fresh figure that a readout could present as current. */
export function downloadSnapshotFreshness(
  value: unknown,
  now = new Date(),
  expectedNames?: readonly string[],
): SnapshotFreshness {
  if (!value || typeof value !== "object") {
    return { status: "unavailable", ageDays: null };
  }
  const snapshot = value as Partial<NpmDownloadSnapshot>;
  if (
    snapshot.source !== "npm" ||
    !canonicalDate(snapshot.snapshotDate) ||
    !isCount(snapshot.total) ||
    !endpointsDeclared(snapshot.endpoints) ||
    !coverageAgrees(snapshot.coverage) ||
    snapshot.coverage!.through !== snapshot.snapshotDate ||
    !Array.isArray(snapshot.packages) ||
    snapshot.packages.length === 0 ||
    new Set(snapshot.packages.map((item) => item?.name)).size !==
      snapshot.packages.length ||
    (expectedNames !== undefined &&
      (snapshot.packages.length !== expectedNames.length ||
        expectedNames.some(
          (name) => !snapshot.packages!.some((item) => item.name === name),
        ))) ||
    snapshot.packages.some((item) => {
      if (
        !item ||
        typeof item.name !== "string" ||
        !canonicalDate(item.created) ||
        !canonicalDate(item.through) ||
        !canonicalDate(item.firstBucket) ||
        !canonicalDate(item.lastBucket) ||
        item.created > item.through ||
        item.firstBucket !== item.created ||
        item.lastBucket !== item.through ||
        item.through !== snapshot.snapshotDate ||
        !isCount(item.downloads)
      ) {
        return true;
      }
      if (item.daily === undefined) return false;
      const series = item.daily;
      return (
        !Array.isArray(series) ||
        series.length !== DAILY_DAYS ||
        series.some(
          (day) =>
            !day ||
            !canonicalDate(day.day) ||
            !isCount(day.downloads),
        ) ||
        series[0]!.day !== nextDate(snapshot.snapshotDate!, -(DAILY_DAYS - 1)) ||
        series[series.length - 1]!.day !== snapshot.snapshotDate ||
        series.some((day, index) =>
          index === 0 ? false : nextDate(series[index - 1]!.day, 1) !== day.day,
        )
      );
    })
  ) {
    return { status: "unavailable", ageDays: null };
  }
  const sum = snapshot.packages.reduce((total, item) => total + item.downloads, 0);
  if (!Number.isSafeInteger(sum) || sum !== snapshot.total) {
    return { status: "unavailable", ageDays: null };
  }
  const snapshotMs = Date.parse(`${snapshot.snapshotDate}T00:00:00Z`);
  const todayMs = Date.parse(`${now.toISOString().slice(0, 10)}T00:00:00Z`);
  if (
    !Number.isFinite(snapshotMs) ||
    new Date(snapshotMs).toISOString().slice(0, 10) !== snapshot.snapshotDate ||
    snapshotMs > todayMs
  ) {
    return { status: "unavailable", ageDays: null };
  }
  const ageDays = (todayMs - snapshotMs) / DAY_MS;
  return {
    status: ageDays <= MAX_FRESH_DAYS ? "fresh" : "stale",
    ageDays,
  };
}
