
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { z } from "zod";
import { writeRecordIfChanged } from "./probe-repos.mjs";

const root = process.env.LEDGER_ROOT
  ? resolve(process.env.LEDGER_ROOT)
  : resolve(import.meta.dirname, "..");
export const OUT = resolve(root, "src", "content", "ai-summaries.json");
const REPOS = resolve(root, "src", "content", "repos.probe.json");
const RAW = (repo) =>
  `https://raw.githubusercontent.com/nathwn12/${repo}/HEAD/ai/llms.txt`;

export const frontMatterSchema = z.object({
  project: z.string().min(1),
  one_line: z.string().min(1),
  stack: z.array(z.string().min(1)),
  status: z.string().min(1),
  since: z.string().min(1),
  capabilities: z.array(z.string()),
  limits: z.array(z.string()),
  updated: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "expected YYYY-MM-DD"),
  draft: z.boolean(),
});

const unquote = (value) => {
  if (value.startsWith("'") && value.endsWith("'")) {
    return value.slice(1, -1).replace(/''/g, "'");
  }
  if (value.startsWith('"') && value.endsWith('"')) return value.slice(1, -1);
  return value;
};

function parseScalar(raw) {
  if (raw.startsWith("[") && raw.endsWith("]")) {
    const inner = raw.slice(1, -1).trim();
    return inner ? inner.split(",").map((item) => unquote(item.trim())) : [];
  }
  if (raw === "true") return true;
  if (raw === "false") return false;
  return unquote(raw);
}

export function parseFrontMatter(text) {
  const lines = String(text).replace(/\r\n?/g, "\n").split("\n");
  if (lines[0]?.trim() !== "---") {
    throw new Error("ai/llms.txt: no opening front-matter fence");
  }
  const end = lines.indexOf("---", 1);
  if (end < 0) throw new Error("ai/llms.txt: no closing front-matter fence");
  const data = {};
  for (const line of lines.slice(1, end)) {
    if (!line.trim()) continue;
    const at = line.indexOf(":");
    if (at <= 0) throw new Error(`ai/llms.txt: bad front-matter line: ${line}`);
    data[line.slice(0, at).trim()] = parseScalar(line.slice(at + 1).trim());
  }
  const parsed = frontMatterSchema.safeParse(data);
  if (!parsed.success) {
    const keys = parsed.error.issues
      .map((issue) => issue.path.join(".") || "root")
      .join(", ");
    throw new Error(`ai/llms.txt: invalid front matter (${keys})`);
  }
  return parsed.data;
}

export function computeStale(updated, pushedAt) {
  const date = /^\d{4}-\d{2}-\d{2}$/;
  if (!date.test(updated) || !date.test(pushedAt || "")) return false;
  return updated < pushedAt;
}

export async function defaultFetchText(repo) {
  if (process.env.LEDGER_PROBE_OFFLINE === "1") {
    throw new Error("offline: fetch is disabled for this refresh");
  }
  const response = await fetch(RAW(repo), {
    headers: { "user-agent": "nathwn12-portfolio-summary-probe" },
  });
  if (response.status === 404) return { status: 404, text: "" };
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return { status: 200, text: await response.text() };
}

export function isoDate(today = new Date()) {
  return today.toISOString().slice(0, 10);
}

export function normalizeRow(row) {
  return {
    ...row,
    pushedAt: row.pushedAt ?? "",
    vanished: row.vanished ?? false,
    lastSeen: row.lastSeen ?? null,
  };
}

function keepLast(row, today) {
  return {
    ...row,
    vanished: true,
    lastSeen: row.vanished ? row.lastSeen : today,
  };
}

/* Central generation (retired per-repo planting): summaries are
   derived from the committed probe + projects data already on this
   site instead of fetching ai/llms.txt from every repo. The planted
   files were stale/draft on every row and one live file was rejected
   by the bespoke parser, while one_line duplicated the probe
   description. Rows exist exactly for the probe's published repos
   minus the declared omissions: a repo that leaves the account (or
   is archived, which the probe already excludes) simply has no row
   and no card — removal is automatic, never a kept tombstone. */
export function omittedNames() {
  try {
    const text = readFileSync(resolve(root, "src", "content", "projects.ts"), "utf8");
    const match = text.match(/OMITTED_FROM_CARDS\s*=\s*\[([\s\S]*?)\]/);
    if (!match) return [];
    return [...match[1].matchAll(/"([^"]+)"/g)].map((item) => item[1]);
  } catch {
    return [];
  }
}

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

export function centralRow(repo, today = isoDate()) {
  const pushedAt = DATE_ONLY.test(repo.pushedAt ?? "") ? repo.pushedAt : today;
  return {
    repo: repo.name,
    project: repo.name,
    one_line: repo.description?.trim() ? repo.description.trim() : repo.name,
    stack: repo.primaryLanguage ? [repo.primaryLanguage] : [],
    status: "active",
    since: DATE_ONLY.test(repo.createdAt ?? "") ? repo.createdAt : today,
    capabilities: [],
    limits: [],
    updated: pushedAt,
    draft: false,
    pushedAt,
    stale: false,
    vanished: false,
    lastSeen: null,
  };
}

export async function measure({
  today = isoDate(),
  repos,
  omitted,
  previous = null,
  fetchText = null,
} = {}) {
  void previous;
  void fetchText;
  const source = repos ?? JSON.parse(readFileSync(REPOS, "utf8")).repos;
  const skip = new Set(omitted ?? omittedNames());
  const summaries = source
    .filter((repo) => !skip.has(repo.name))
    .map((repo) => centralRow(repo, today))
    .sort((a, b) => a.repo.localeCompare(b.repo));
  return {
    record: { measuredAt: today, summaries },
    notes: summaries.map((row) => `central ${row.repo}: generated from probe`),
  };
}

export function readCommitted() {
  if (!existsSync(OUT)) return null;
  return JSON.parse(readFileSync(OUT, "utf8"));
}

const isMain =
  Boolean(process.argv[1]) &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (isMain) {
  const committed = readCommitted();
  try {
    const { record, notes } = await measure({ previous: committed });
    for (const note of notes) console.log(`probe-summaries: ${note}`);
    const changed = writeRecordIfChanged(OUT, record);
    console.log(
      `measured ${record.summaries.length} machine summaries on ${record.measuredAt}${changed ? ` -> ${OUT}` : "; snapshot unchanged"}`,
    );
  } catch (error) {
    const reason = String(error.message || error).trim().split("\n")[0];
    const date = committed?.measuredAt ?? "no committed snapshot";
    console.warn(
      `probe-summaries: fetch failed (${reason}); keeping committed snapshot measured ${date}`,
    );
  }
}
