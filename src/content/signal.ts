import downloads from "./npm-downloads.json";
import stats from "./open-source-stats.json";
import probe from "./repos.probe.json";
import npmPackages from "./npm-packages.json";
import {
  activityCells,
  activitySummary,
  formatThrough,
  githubFigure,
} from "../lib/open-source-stats";
import { publishedRepoCount, publicRepoCount } from "../lib/repo-probe";
import {
  figureFor,
  isRenderable,
  rowById,
  statusOfId,
  UNAVAILABLE,
  valueFor,
  type LedgerStatus,
} from "../lib/signal-ledger";

/**
 * The signal cluster reads only committed snapshots through the generated
 * trace ledger. Nothing here is fetched, guessed or retyped: a figure that
 * its ledger row does not authorise is absent. Structural corruption still
 * throws; a stale, divergent or unavailable row degrades to "unavailable".
 */
export const fmt = (value: number): string => value.toLocaleString("en-US");

export const statusOf = (id: string): LedgerStatus => statusOfId(id);
export const renderable = (id: string): boolean => isRenderable(statusOfId(id));
export const ledgerFigure = (id: string): string => figureFor(id);

const required = (id: string): number => {
  const value = valueFor(id);
  if (value === null) throw new Error(`content/signal.ts: ${id} has no committed value`);
  return value;
};

const allTime = required("npm.lifetime");
const monthRow = rowById("npm.month");
const month = monthRow && monthRow.value !== null ? monthRow.value : null;

const commits = githubFigure(stats, "commits");
const contributions = githubFigure(stats, "contributions");
const pullRequests = githubFigure(stats, "pullRequests");
if (commits === null || contributions === null || pullRequests === null) {
  throw new Error("content/signal.ts: the committed GitHub figures are incomplete");
}

const cells = activityCells(stats);
const snapshotDate = downloads.snapshotDate;
const npmDate = rowById("npm.lifetime")?.sourceDate ?? snapshotDate;
const newestRow = rowById("npm.newest");
const newestDay = newestRow?.sourceDate ?? null;
const githubDate = rowById("github.commits")?.sourceDate ?? stats.github.calendarRange[1];
const githubThrough = formatThrough(githubDate);

export interface SignalPackage {
  name: string;
  /** Null when the committed month measurement is divergent. */
  month: number | null;
  allTime: number;
  daily: number[];
  window: string;
  status: LedgerStatus;
  renderable: boolean;
}

const packages: SignalPackage[] = downloads.packages.map((item) => {
  const id = `npm.package.${item.name}`;
  const row = rowById(id);
  if (!row || row.value === null) {
    throw new Error(`content/signal.ts: no committed ledger row for ${item.name}`);
  }
  const measured = stats.packages.find((entry) => entry.name === item.name);
  return {
    name: item.name,
    month: measured?.month ?? null,
    allTime: row.value,
    daily: item.daily.map((day) => day.downloads),
    window: `${item.daily[0].day} — ${item.daily[item.daily.length - 1].day}`,
    status: statusOfId(id),
    renderable: isRenderable(statusOfId(id)),
  };
});

/** The method as a spec sheet: short imperatives, no lede over one line. */
export const specLines = [
  { key: "INVESTIGATE", value: "code before changing it" },
  { key: "SPEC", value: "written brief, then tests, then review" },
  { key: "RUN", value: "local models beside hosted tools" },
  { key: "BUILD", value: "bounded ways into a real browser" },
  { key: "VERIFY", value: "what the model actually did" },
] as const;

/** Non-figure milestones only: a number here would restate signal's own
 *  daily windows, so the notes name the work, not a count. */
const milestones = [
  "hand-mcp: browser and desktop in one binary",
  "the OpenCode harness, driven daily",
] as const;

export const signal = {
  snapshotDate,
  /** Published repositories: a curated count, not the account's public total. */
  publicRepos: publishedRepoCount(probe),
  publicReposTotal: publicRepoCount(probe),
  repoMeasuredAt: probe.measuredAt,
  /** Names both the UTC source date and the newest npm-reported day. */
  stamp: `npm downloads measured ${formatThrough(npmDate)} (UTC) · newest reported day ${newestDay ? formatThrough(newestDay) : UNAVAILABLE} · GitHub annual through ${githubThrough}`,
  newest: {
    day: newestDay,
    value: newestRow?.value ?? null,
    status: statusOfId("npm.newest"),
  },
  allTime,
  month,
  packages,
  cells,
  activityText: activitySummary(cells),
  github: {
    commits,
    contributions,
    pullRequests,
    range: `${stats.github.calendarRange[0]} — ${stats.github.calendarRange[1]}`,
  },
  repos: probe.repos.length,
  packageCount: npmPackages.length,
  /** One line that fits the wide strip; the chapters carry the rest. */
  ticker: milestones.slice(0, 2),
} as const;
