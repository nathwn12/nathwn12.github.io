import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ageDays } from "./gen-signal-ledger.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const profile = path.join(root, "public", "llms.txt");
const snapshot = path.join(root, "src", "content", "ai-summaries.json");
const out = path.join(root, "dist", "llms.txt");

const record = JSON.parse(await readFile(snapshot, "utf8"));
const probe = JSON.parse(
  await readFile(path.join(root, "src", "content", "repos.probe.json"), "utf8"),
);
const summaries = [...record.summaries].sort((a, b) => a.repo.localeCompare(b.repo));
if (summaries.length === 0) {
  throw new Error("prerender-llms: committed ai-summaries.json has no summaries");
}

const ledger = JSON.parse(
  await readFile(path.join(root, "src", "content", "signal-ledger.json"), "utf8"),
);

const visible = (row) => {
  if (!row || row.status === "unavailable") return false;
  if (row.status !== "fresh" && row.status !== "provisional") return false;
  const age = ageDays(row.sourceDate);
  return age !== null && age <= 10;
};

function evidenceLines() {
  const row = (id) => ledger.rows.find((item) => item.id === id);
  const cite = (item) =>
    [
      `${item.sourceFile}:${item.sourceField}`,
      item.sourceCommand,
      item.sourceUrl,
      item.sourceDate ? `UTC source date ${item.sourceDate}` : null,
      item.period,
    ]
      .filter(Boolean)
      .join("; ");
  const line = (id, label, extra = "") => {
    const item = row(id);
    if (!item) throw new Error(`prerender-llms: no ledger row for ${id}`);
    return `- ${label}: ${visible(item) ? item.rendered : "unavailable"}${extra} — ${cite(item)}.`;
  };
  const newest = row("npm.newest");
  return [
    "## Measured evidence",
    "",
    line("npm.lifetime", "npm lifetime downloads"),
    line("npm.month", "npm downloads in the newest 30-day window"),
    line(
      "npm.newest",
      "newest npm-reported day",
      newest && newest.sourceDate ? ` on ${newest.sourceDate}` : "",
    ),
    line("github.commits", "GitHub commits, annual window"),
    line("github.contributions", "GitHub contributions, annual window"),
    line("github.pullRequests", "GitHub pull requests, annual window"),
    line("repos.published", "published repositories"),
    "",
  ];
}

const lines = [
  (await readFile(profile, "utf8")).trimEnd(),
  "",
  "## Open source repositories",
  "",
  `> ${probe.publishedRepos} published repositories (${probe.publicRepos} public on the account), each described in its own words. Machine-summary snapshot measured ${record.measuredAt}.`,
  "",
  ...evidenceLines(),
  "",
  ...summaries.map(
    (summary) =>
      `- [${summary.repo}](https://github.com/nathwn12/${summary.repo}): ${summary.one_line} (${summary.stack.join(", ")})`,
  ),
  "",
  // Derived, not hardcoded: the profile date is the committed snapshot's
  // measuredAt (the same freshness source cited in the summary line above,
  // and the family the evidence age gate reads). A build never invents a
  // newer date than its inputs carry.
  `Profile updated ${record.measuredAt}.`,
  "",
];

await writeFile(out, lines.join("\n"), "utf8");
console.log(`OK: prerendered dist/llms.txt with the profile and ${summaries.length} repo links`);
