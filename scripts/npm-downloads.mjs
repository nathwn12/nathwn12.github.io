import { readFileSync } from "node:fs";
import { mkdir, rename, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const NPM_PACKAGES = Object.freeze(
  JSON.parse(
    readFileSync(
      new URL("../src/content/npm-packages.json", import.meta.url),
      "utf8",
    ),
  ),
);

const DAY_MS = 86_400_000;
const MAX_WINDOW_DAYS = 365;
const DAILY_WINDOW_DAYS = 30;
const DEFAULT_OUTPUT = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../src/content/npm-downloads.json",
);

export const NPM_ENDPOINTS = Object.freeze({
  anchor: "https://api.npmjs.org/downloads/point/last-day",
  registry: "https://registry.npmjs.org/{package}",
  point: "https://api.npmjs.org/downloads/point/{start}:{end}/{package}",
  range: "https://api.npmjs.org/downloads/range/{start}:{end}/{package}",
  month: "https://api.npmjs.org/downloads/point/last-month/{package}",
});

const isoDate = (date) => date.toISOString().slice(0, 10);
const addDays = (date, days) =>
  isoDate(new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS));

export function isCanonicalDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const ms = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(ms) && isoDate(new Date(ms)) === value;
}

function requireDate(value, label) {
  if (!isCanonicalDate(value)) {
    throw new Error(`${label}: invalid npm date ${String(value)}`);
  }
  return value;
}

function requireCount(value, label) {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error(`${label}: invalid npm download count ${String(value)}`);
  }
  return value;
}

export function validatePackageNames(names) {
  if (!Array.isArray(names) || names.length === 0) {
    throw new Error("npm package inventory must be a non-empty array");
  }
  const seen = new Set();
  for (const name of names) {
    if (
      typeof name !== "string" ||
      !/^(?:@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*$/i.test(name)
    ) {
      throw new Error(`invalid npm package name: ${String(name)}`);
    }
    if (seen.has(name)) throw new Error(`duplicate npm package: ${name}`);
    seen.add(name);
  }
  return [...names];
}

export function buildDateWindows(start, end) {
  requireDate(start, "npm download period start");
  requireDate(end, "npm download period end");
  if (start > end) {
    throw new Error(`invalid npm download period: ${start} through ${end}`);
  }
  const windows = [];
  let cursor = start;
  while (cursor <= end) {
    const capped = addDays(cursor, MAX_WINDOW_DAYS - 1);
    const windowEnd = capped < end ? capped : end;
    windows.push({ start: cursor, end: windowEnd });
    cursor = addDays(windowEnd, 1);
  }
  return windows;
}

async function readJson(fetcher, url) {
  const response = await fetcher(url, {
    headers: { accept: "application/json" },
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`${response.status} fetching ${url}`);
  return response.json();
}

export async function fetchNpmThrough(fetcher = fetch, now = new Date()) {
  const body = await readJson(fetcher, NPM_ENDPOINTS.anchor);
  if (
    body?.start !== body?.end ||
    !isCanonicalDate(body?.end) ||
    body.end > isoDate(now)
  ) {
    throw new Error(`npm last-day anchor is invalid: ${JSON.stringify(body)}`);
  }
  requireCount(body.downloads, "npm last-day anchor");
  return { day: body.end, downloads: body.downloads };
}

export async function fetchPackageDownloads(name, through, fetcher = fetch) {
  const packageName = validatePackageNames([name])[0];
  requireDate(through, "npm download anchor");
  const metadata = await readJson(
    fetcher,
    NPM_ENDPOINTS.registry.replace("{package}", encodeURIComponent(packageName)),
  );
  if (
    metadata?.name !== packageName ||
    typeof metadata?.time?.created !== "string" ||
    !metadata.maintainers?.some((maintainer) => maintainer?.name === "nathwn12")
  ) {
    throw new Error(`npm registry metadata is incomplete for ${packageName}`);
  }
  const created = requireDate(
    metadata.time.created.slice(0, 10),
    `${packageName} creation day`,
  );
  if (created > through) {
    throw new Error(
      `${packageName} was created ${created}, after npm's newest reported day ${through}`,
    );
  }
  const windows = buildDateWindows(created, through);
  let downloads = 0;

  for (const { start, end } of windows) {
    const range = `${start}:${end}`;
    const statsUrl = NPM_ENDPOINTS.point
      .replace("{start}", start)
      .replace("{end}", end)
      .replace("{package}", encodeURIComponent(packageName));
    const result = await readJson(fetcher, statsUrl);
    if (
      result?.package !== packageName ||
      result.start !== start ||
      result.end !== end
    ) {
      throw new Error(`npm returned an incomplete download range for ${packageName}: ${range}`);
    }
    downloads += requireCount(result.downloads, `${packageName} ${range}`);
    if (!Number.isSafeInteger(downloads)) {
      throw new Error(`npm download total exceeds safe integer range for ${packageName}`);
    }
  }

  return {
    name: packageName,
    created,
    through,
    downloads,
    firstBucket: windows[0].start,
    lastBucket: windows.at(-1).end,
  };
}

export async function fetchPackageDaily(name, through, fetcher = fetch) {
  const packageName = validatePackageNames([name])[0];
  requireDate(through, "npm download anchor");
  const start = addDays(through, -(DAILY_WINDOW_DAYS - 1));
  const url = NPM_ENDPOINTS.range
    .replace("{start}", start)
    .replace("{end}", through)
    .replace("{package}", encodeURIComponent(packageName));
  const body = await readJson(fetcher, url);
  if (
    body?.package !== packageName ||
    body.start !== start ||
    body.end !== through ||
    !Array.isArray(body.downloads) ||
    body.downloads.length !== DAILY_WINDOW_DAYS
  ) {
    throw new Error(`npm returned no complete 30-day window for ${packageName}`);
  }
  let previous = null;
  const days = body.downloads.map((item) => {
    const day = requireDate(item?.day, `${packageName} daily bucket`);
    requireCount(item.downloads, `${packageName} ${day}`);
    if (previous && addDays(previous, 1) !== day) {
      throw new Error(`npm 30-day window for ${packageName} is missing a day`);
    }
    previous = day;
    return { day, downloads: item.downloads };
  });
  if (days[0].day !== start || days.at(-1).day !== through) {
    throw new Error(`npm 30-day window edges disagree for ${packageName}`);
  }
  const total = days.reduce((sum, item) => sum + item.downloads, 0);
  if (!Number.isSafeInteger(total)) {
    throw new Error(`npm 30-day total exceeds safe integer range for ${packageName}`);
  }
  return { name: packageName, start, end: through, days, total };
}

export async function collectDownloads(
  { names = NPM_PACKAGES, now = new Date(), fetcher = fetch } = {},
) {
  const packages = validatePackageNames(names);
  const anchor = await fetchNpmThrough(fetcher, now);
  const through = anchor.day;
  const asOf = now.toISOString();
  const results = [];
  for (const name of packages) {
    const allTime = await fetchPackageDownloads(name, through, fetcher);
    const daily = await fetchPackageDaily(name, through, fetcher);
    results.push({ ...allTime, downloads: allTime.downloads, daily: daily.days });
  }
  const total = results.reduce((sum, item) => sum + item.downloads, 0);
  if (!Number.isSafeInteger(total)) {
    throw new Error("combined npm download total exceeds safe integer range");
  }
  return {
    source: "npm",
    period:
      "every npm-reported daily download bucket from each package's creation day through npm's newest reported UTC day",
    endpoints: { ...NPM_ENDPOINTS },
    coverage: {
      asOf,
      through,
      anchor: { endpoint: NPM_ENDPOINTS.anchor, day: through },
      note: `npm's newest reported UTC day is ${through} as of ${asOf}. Later days are provisional and unrepresented in npm's API, so they are not counted; a later read counts each one exactly once when npm reports it.`,
    },
    snapshotDate: through,
    total,
    packages: results,
  };
}

export const NPM_OWNER = "nathwn12";

/* Live inventory discovery: every package the npm registry search
   attributes to the owner, verified against registry metadata
   (maintainers must include the owner). Search alone is fuzzy, so
   discovery is never trusted without the metadata check. */
export async function discoverPackages(fetcher = fetch) {
  const found = [];
  for (let from = 0; ; from += 250) {
    const url = `https://registry.npmjs.org/-/v1/search?text=maintainer:${NPM_OWNER}&size=250&from=${from}`;
    const body = await readJson(fetcher, url);
    const objects = Array.isArray(body?.objects) ? body.objects : [];
    for (const entry of objects) {
      const name = entry?.package?.name;
      if (typeof name === "string" && name.length > 0) found.push(name);
    }
    const total = body?.total;
    if (
      !Number.isSafeInteger(total) ||
      objects.length === 0 ||
      from + objects.length >= total
    ) {
      break;
    }
  }
  const unique = validatePackageNames([...new Set(found)]);
  const owned = [];
  for (const name of unique) {
    const metadata = await readJson(
      fetcher,
      NPM_ENDPOINTS.registry.replace("{package}", encodeURIComponent(name)),
    );
    if (
      metadata?.name === name &&
      metadata.maintainers?.some((maintainer) => maintainer?.name === NPM_OWNER)
    ) {
      owned.push(name);
    }
  }
  if (owned.length === 0) {
    throw new Error(`npm discovery found no packages maintained by ${NPM_OWNER}`);
  }
  return owned;
}

/* Rank snapshot packages by lifetime downloads, name as tie-break. */
export function rankByDownloads(packages) {
  return [...packages].sort(
    (a, b) => b.downloads - a.downloads || a.name.localeCompare(b.name),
  );
}

export async function updateSnapshot({
  outputPath = DEFAULT_OUTPUT,
  names = NPM_PACKAGES,
  now = new Date(),
  fetcher = fetch,
} = {}) {
  const data = await collectDownloads({ names, now, fetcher });
  const target = resolve(outputPath);
  const temp = `${target}.tmp`;
  await mkdir(dirname(target), { recursive: true });
  await writeFile(temp, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  await rename(temp, target);
  return data;
}

async function writeJsonAtomic(target, data) {
  const temp = `${target}.tmp`;
  await mkdir(dirname(target), { recursive: true });
  await writeFile(temp, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  await rename(temp, target);
}

/* Discovery path (standalone refresh): find every owned package live,
   measure in discovery order, then persist the snapshot ranked by
   lifetime downloads and rewrite the committed inventory in the same
   ranked order, so the site always lists exactly what npm returns. */
export async function updateDiscoveredSnapshot({
  outputPath = DEFAULT_OUTPUT,
  now = new Date(),
  fetcher = fetch,
} = {}) {
  const discovered = await discoverPackages(fetcher);
  const measured = await collectDownloads({ names: discovered, now, fetcher });
  const ranked = rankByDownloads(measured.packages);
  const data = { ...measured, packages: ranked };
  const target = resolve(outputPath);
  await writeJsonAtomic(target, data);
  await writeJsonAtomic(
    resolve(dirname(target), "npm-packages.json"),
    ranked.map((item) => item.name),
  );
  return data;
}

export async function updateOrKeepSnapshot(options = {}) {
  const result =
    options.names !== undefined
      ? await updateSnapshot(options)
      : await updateDiscoveredSnapshot(options);
  console.log(
    `npm downloads updated: ${result.total.toLocaleString("en-US")} through ${result.snapshotDate}`,
  );
  return { updated: true, data: result };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await updateOrKeepSnapshot();
}
