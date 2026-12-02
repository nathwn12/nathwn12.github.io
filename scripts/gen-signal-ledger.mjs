/**
 * The trace ledger: one generated row per displayed figure and per listed
 * project, naming the committed field, the upstream source, its date and the
 * status that decides whether the row may render as a number.
 *
 *   node scripts/gen-signal-ledger.mjs          regenerate the JSON artifact
 *   node scripts/gen-signal-ledger.mjs --check  fail on drift
 *
 * Nothing here fetches. Figures come only from the committed snapshots, and
 * the output is deterministic so --check compares bytes, not timestamps. The
 * UTC source date and the newest npm-reported day are read from the snapshot;
 * no fixed lag is assumed. A newest day beyond the UTC source date is a
 * provisional backfill, not missing data and never a zero.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

/** Vite rewrites import.meta.url for tests; only a file URL names a real path. */
let scriptDir;
try {
  if (import.meta.url.startsWith("file:")) {
    scriptDir = fileURLToPath(new URL(".", import.meta.url));
  }
} catch {
  scriptDir = undefined;
}
scriptDir ??= resolve(process.cwd(), "scripts");
export const root = process.env.LEDGER_ROOT ? resolve(process.env.LEDGER_ROOT) : resolve(scriptDir, "..");
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const SCHEMA = 1;
const DAY_MS = 86_400_000;

const isCount = (value) => Number.isSafeInteger(value) && value >= 0;
const fmt = (value) => Number(value).toLocaleString("en-US");

/** The anchors the npm counting seam declares; nothing here invents one. */
const ANCHOR_ENDPOINT = "https://api.npmjs.org/downloads/point/last-day";
const REQUIRED_ENDPOINTS = ["anchor", "registry", "point", "range", "month"];
const canonicalDate = (value) =>
  typeof value === "string" &&
  DATE.test(value) &&
  Number.isFinite(Date.parse(`${value}T00:00:00Z`)) &&
  new Date(Date.parse(`${value}T00:00:00Z`)).toISOString().slice(0, 10) === value;
const isoUtc = (value) =>
  typeof value === "string" &&
  Number.isFinite(Date.parse(value)) &&
  new Date(Date.parse(value)).toISOString() === value;

/**
 * A declared coverage or endpoint block must agree with the UTC source date.
 * A snapshot from before those fields were written declares nothing, so it
 * keeps the older contract; a snapshot that declares them is rejected when
 * any anchor, date or endpoint is missing, malformed or divergent.
 */
export function coverageProblem(snapshot) {
  if (!snapshot || typeof snapshot !== "object") return "npm snapshot is missing";
  const declaresCoverage = snapshot.coverage !== undefined;
  const declaresEndpoints = snapshot.endpoints !== undefined;
  if (!declaresCoverage && !declaresEndpoints) return null;
  if (!declaresCoverage || !declaresEndpoints) {
    return "npm snapshot declares coverage or endpoints but not both";
  }
  const coverage = snapshot.coverage;
  if (!coverage || typeof coverage !== "object") return "npm coverage is malformed";
  if (!isoUtc(coverage.asOf)) return "npm coverage.asOf is not an ISO UTC timestamp";
  if (!canonicalDate(coverage.through)) return "npm coverage.through is not a UTC date";
  if (!canonicalDate(snapshot.snapshotDate)) return "npm snapshotDate is not a UTC date";
  if (coverage.through !== snapshot.snapshotDate) {
    return `npm coverage.through ${coverage.through} disagrees with snapshotDate ${snapshot.snapshotDate}`;
  }
  if (
    !coverage.anchor ||
    coverage.anchor.endpoint !== ANCHOR_ENDPOINT ||
    !canonicalDate(coverage.anchor.day) ||
    coverage.anchor.day !== coverage.through
  ) {
    return "npm coverage.anchor disagrees with coverage.through";
  }
  if (typeof coverage.note !== "string" || coverage.note.length === 0) {
    return "npm coverage.note is missing";
  }
  for (const key of REQUIRED_ENDPOINTS) {
    const endpoint = snapshot.endpoints[key];
    if (typeof endpoint !== "string" || endpoint.length === 0) {
      return `npm endpoint ${key} is missing or malformed`;
    }
  }
  for (const item of Array.isArray(snapshot.packages) ? snapshot.packages : []) {
    if (item?.firstBucket !== undefined && item.firstBucket !== item.created) {
      return `npm package ${item.name}.firstBucket disagrees with its creation day`;
    }
    if (item?.lastBucket !== undefined && item.lastBucket !== item.through) {
      return `npm package ${item.name}.lastBucket disagrees with its through day`;
    }
  }
  return null;
}

export function ageDays(sourceDate, now = new Date()) {
  if (typeof sourceDate !== "string" || !DATE.test(sourceDate)) return null;
  const then = Date.parse(`${sourceDate}T00:00:00Z`);
  const today = Date.parse(`${now.toISOString().slice(0, 10)}T00:00:00Z`);
  if (!Number.isFinite(then) || !Number.isFinite(today)) return null;
  return Math.max(0, Math.round((today - then) / DAY_MS));
}

/**
 * The structural status of the committed npm snapshot. A newest daily day
 * later than the UTC source date is a backfill: the lifetime figure is sound,
 * but the newest bucket is provisional. An earlier or inconsistent last day,
 * a broken total or a missing daily series is unavailable — never zero.
 */
export function structuralStatus(snapshot) {
  if (coverageProblem(snapshot) !== null) return "unavailable";
  if (
    !snapshot ||
    snapshot.source !== "npm" ||
    typeof snapshot.snapshotDate !== "string" ||
    !DATE.test(snapshot.snapshotDate) ||
    !isCount(snapshot.total) ||
    !Array.isArray(snapshot.packages) ||
    snapshot.packages.length === 0
  ) {
    return "unavailable";
  }
  const ends = snapshot.packages.map((item) =>
    item && Array.isArray(item.daily) && item.daily.length > 0
      ? item.daily[item.daily.length - 1]?.day ?? null
      : null,
  );
  if (ends.some((day) => day === null || !DATE.test(day)) || new Set(ends).size !== 1) {
    return "unavailable";
  }
  const newest = ends[0];
  if (newest < snapshot.snapshotDate) return "unavailable";
  if (
    snapshot.packages.some(
      (item) =>
        !item ||
        typeof item.name !== "string" ||
        !isCount(item.downloads) ||
        item.through !== snapshot.snapshotDate,
    )
  ) {
    return "unavailable";
  }
  if (snapshot.packages.reduce((sum, item) => sum + item.downloads, 0) !== snapshot.total) {
    return "unavailable";
  }
  return newest === snapshot.snapshotDate ? "fresh" : "provisional";
}

/** The one-month figure only when the whole measurement agrees. */
export function reconcileMonth(stats, snapshot, names) {
  if (!stats || typeof stats !== "object" || !snapshot || !Array.isArray(names)) return null;
  if (coverageProblem(snapshot) !== null) return null;
  if (
    typeof stats.snapshotDate !== "string" ||
    !DATE.test(stats.snapshotDate) ||
    stats.snapshotDate !== snapshot.snapshotDate ||
    !isCount(stats.npmMonth) ||
    !isCount(stats.npmAllTime) ||
    stats.npmAllTime !== snapshot.total ||
    !Array.isArray(stats.packages) ||
    stats.packages.length !== names.length
  ) {
    return null;
  }
  const lifetime = new Map(snapshot.packages.map((item) => [item.name, item.downloads]));
  if (
    stats.packages.some(
      (item, index) =>
        !item ||
        item.name !== names[index] ||
        !isCount(item.month) ||
        !isCount(item.allTime) ||
        lifetime.get(item.name) !== item.allTime,
    )
  ) {
    return null;
  }
  if (stats.packages.reduce((sum, item) => sum + item.month, 0) !== stats.npmMonth) {
    return null;
  }
  const daily = snapshot.packages.reduce(
    (sum, item) =>
      sum + (Array.isArray(item.daily) ? item.daily.reduce((s, day) => s + day.downloads, 0) : 0),
    0,
  );
  if (daily !== stats.npmMonth) return null;
  return stats.npmMonth;
}

/**
 * The newest npm-reported day, counted once across all packages. A duplicate
 * entry for that day, a non-count or inconsistent last days make the bucket
 * unavailable. A zero is a real bucket, and a day after the UTC source date
 * is a provisional backfill — both are counted exactly once.
 */
export function newestBucket(snapshot) {
  if (coverageProblem(snapshot) !== null) {
    return { day: null, value: null, status: "unavailable" };
  }
  if (!snapshot || !Array.isArray(snapshot.packages) || snapshot.packages.length === 0) {
    return { day: null, value: null, status: "unavailable" };
  }
  const ends = snapshot.packages.map((item) =>
    item && Array.isArray(item.daily) && item.daily.length > 0
      ? item.daily[item.daily.length - 1]?.day ?? null
      : null,
  );
  if (ends.some((day) => day === null || !DATE.test(day)) || new Set(ends).size !== 1) {
    return { day: null, value: null, status: "unavailable" };
  }
  const day = ends[0];
  let value = 0;
  for (const item of snapshot.packages) {
    const buckets = item.daily.filter((entry) => entry.day === day);
    if (buckets.length !== 1 || !isCount(buckets[0].downloads)) {
      return { day: null, value: null, status: "unavailable" };
    }
    value += buckets[0].downloads;
  }
  return { day, value, status: "provisional" };
}

export function loadSources(base = root) {
  const read = (name) => JSON.parse(readFileSync(resolve(base, "src", "content", name), "utf8"));
  return {
    downloads: read("npm-downloads.json"),
    stats: read("open-source-stats.json"),
    packages: read("npm-packages.json"),
    probe: read("repos.probe.json"),
    summaries: read("ai-summaries.json"),
  };
}

const npmUrl = (snapshot) =>
  `https://api.npmjs.org/downloads/point/2000-01-01:${snapshot.snapshotDate}/<package>`;
const githubUrl = "https://docs.github.com/en/graphql";
const reposUrl = "https://github.com/nathwn12?tab=repositories";
const npmCommand = "node scripts/npm-downloads.mjs";
const statsCommand = "node scripts/open-source-stats.mjs";

const githubStatus = (stats) =>
  stats && typeof stats.snapshotDate === "string" && DATE.test(stats.snapshotDate)
    ? "fresh"
    : "unavailable";
const repoStatus = (probe) =>
  probe && typeof probe.measuredAt === "string" && DATE.test(probe.measuredAt)
    ? "fresh"
    : "unavailable";

export function buildLedger({ downloads, stats, packages, probe, summaries }) {
  const problem = coverageProblem(downloads);
  if (problem !== null) throw new Error(`gen-signal-ledger: ${problem}`);
  const npmStatus = structuralStatus(downloads);
  const month = reconcileMonth(stats, downloads, packages);
  const bucket = newestBucket(downloads);
  const gStatus = githubStatus(stats);
  const rStatus = repoStatus(probe);
  const npmDate = downloads?.snapshotDate ?? null;
  const statsDate = stats?.snapshotDate ?? null;
  const summaryByRepo = new Map((summaries?.summaries ?? []).map((row) => [row.repo, row]));
  const rows = [];

  const add = (row) => {
    const rendered = row.value === null ? "unavailable" : fmt(row.value);
    rows.push({ ...row, rendered });
  };

  add({
    id: "npm.lifetime",
    label: "npm lifetime downloads",
    sourceFile: "src/content/npm-downloads.json",
    sourceField: "total",
    sourceUrl: npmUrl(downloads),
    sourceCommand: npmCommand,
    sourceDate: npmDate,
    period: downloads?.period ?? null,
    status: npmStatus,
    value: npmStatus === "unavailable" ? null : downloads.total,
  });
  add({
    id: "npm.month",
    label: "npm downloads in the newest 30-day window",
    sourceFile: "src/content/open-source-stats.json",
    sourceField: "npmMonth",
    sourceUrl: npmUrl(downloads),
    sourceCommand: statsCommand,
    sourceDate: statsDate,
    period: `30 days through ${statsDate ?? "unavailable"}`,
    status: month === null ? "unavailable" : npmStatus,
    value: month,
  });
  add({
    id: "npm.newest",
    label: "newest npm-reported day",
    sourceFile: "src/content/npm-downloads.json",
    sourceField: "packages[].daily[last]",
    sourceUrl: npmUrl(downloads),
    sourceCommand: npmCommand,
    sourceDate: bucket.day,
    period: "one UTC day, provisional while npm settles it",
    status: bucket.status,
    value: bucket.value,
  });
  add({
    id: "npm.packages",
    label: "tracked npm packages",
    sourceFile: "src/content/npm-packages.json",
    sourceField: "length",
    sourceUrl: npmUrl(downloads),
    sourceCommand: npmCommand,
    sourceDate: npmDate,
    period: null,
    status: Array.isArray(packages) && packages.length > 0 ? "fresh" : "unavailable",
    value: Array.isArray(packages) ? packages.length : null,
  });

  for (const item of downloads?.packages ?? []) {
    add({
      id: `npm.package.${item.name}`,
      label: `lifetime downloads for ${item.name}`,
      sourceFile: "src/content/npm-downloads.json",
      sourceField: `packages[name=${item.name}].downloads`,
      sourceUrl: npmUrl(downloads),
      sourceCommand: npmCommand,
      sourceDate: item.through ?? npmDate,
      period: downloads?.period ?? null,
      status: npmStatus,
      value: npmStatus === "unavailable" ? null : item.downloads,
    });
  }

  for (const key of ["commits", "contributions", "pullRequests"]) {
    add({
      id: `github.${key}`,
      label: `GitHub ${key} in the committed annual window`,
      sourceFile: "src/content/open-source-stats.json",
      sourceField: `github.${key}`,
      sourceUrl: githubUrl,
      sourceCommand: statsCommand,
      sourceDate: stats?.github?.calendarRange?.[1] ?? statsDate,
      period: `annual through ${stats?.github?.calendarRange?.[1] ?? "unavailable"}`,
      status: gStatus,
      value: gStatus === "unavailable" || !isCount(stats?.github?.[key]) ? null : stats.github[key],
    });
  }
  const activeDays = (stats?.activity ?? []).filter((day) => isCount(day.value) && day.value > 0).length;
  add({
    id: "github.activity",
    label: "active days in the committed strip",
    sourceFile: "src/content/open-source-stats.json",
    sourceField: "activity[].value",
    sourceUrl: githubUrl,
    sourceCommand: statsCommand,
    sourceDate: statsDate,
    period: `through ${stats?.github?.calendarRange?.[1] ?? "unavailable"}`,
    status: gStatus,
    value: gStatus === "unavailable" || activeDays === 0 ? null : activeDays,
  });

  for (const [id, field, value] of [
    ["repos.public", "publicRepos", probe?.publicRepos],
    ["repos.published", "publishedRepos", probe?.publishedRepos],
    ["repos.shown", "repos.length", probe?.repos?.length],
  ]) {
    add({
      id,
      label: id.replace("repos.", "repositories "),
      sourceFile: "src/content/repos.probe.json",
      sourceField: field,
      sourceUrl: reposUrl,
      sourceCommand: probe?.accountCommand ?? "node scripts/probe-repos.mjs",
      sourceDate: probe?.measuredAt ?? null,
      period: null,
      status: rStatus,
      value: rStatus === "unavailable" || !isCount(value) ? null : value,
    });
  }

  for (const repo of probe?.repos ?? []) {
    const summary = summaryByRepo.get(repo.name);
    const status = summary?.vanished && !repo ? "unavailable" : summary?.stale ? "stale" : summary?.draft ? "provisional" : "fresh";
    rows.push({
      id: `project.${repo.name}`,
      label: `listed project ${repo.name}`,
      sourceFile: "src/content/repos.probe.json",
      sourceField: `repos[name=${repo.name}]`,
      sourceUrl: `https://github.com/nathwn12/${repo.name}`,
      sourceCommand: probe?.command ?? "node scripts/probe-repos.mjs",
      sourceDate: repo.pushedAt ?? probe?.measuredAt ?? null,
      period: null,
      status,
      value: null,
      rendered: repo.description ?? "",
    });
  }

  rows.sort((a, b) => a.id.localeCompare(b.id));
  return { schemaVersion: SCHEMA, generatedFrom: [
    "src/content/npm-downloads.json",
    "src/content/open-source-stats.json",
    "src/content/npm-packages.json",
    "src/content/repos.probe.json",
    "src/content/ai-summaries.json",
  ], rows };
}

export function ledgerText(ledger) {
  return `${JSON.stringify(ledger, null, 2)}
`;
}

const artifact = resolve(root, "src", "content", "signal-ledger.json");
const invokedDirectly =
  process.argv[1] && resolve(process.argv[1]) === resolve(scriptDir, "gen-signal-ledger.mjs");

if (invokedDirectly) {
  try {
    const text = ledgerText(buildLedger(loadSources()));
    if (process.argv.includes("--check")) {
      const committed = existsSync(artifact) ? readFileSync(artifact, "utf8") : "";
      if (committed !== text) {
        console.error(
          "FAIL: src/content/signal-ledger.json is stale; regenerate with node scripts/gen-signal-ledger.mjs",
        );
        process.exit(1);
      }
      console.log(`OK: signal ledger matches its committed sources (${JSON.parse(text).rows.length} rows)`);
    } else {
      writeFileSync(artifact, text, "utf8");
      console.log(`OK: wrote src/content/signal-ledger.json (${JSON.parse(text).rows.length} rows)`);
    }
  } catch (error) {
    console.error(`FAIL: ${error.message}`);
    process.exit(1);
  }
}
