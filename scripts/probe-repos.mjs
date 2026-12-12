
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const root = process.env.LEDGER_ROOT
  ? resolve(process.env.LEDGER_ROOT)
  : resolve(import.meta.dirname, "..");
const OUT = resolve(root, "src", "content", "repos.probe.json");
const CONTENT = resolve(root, "src", "content", "projects.ts");

const FIELDS = [
  "name",
  "isFork",
  "isArchived",
  "visibility",
  "primaryLanguage",
  "createdAt",
  "pushedAt",
  "description",
];

function gh(args) {
  if (process.env.LEDGER_PROBE_OFFLINE === "1") {
    throw new Error("offline: gh is disabled for this refresh");
  }
  return execFileSync("gh", args, {
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
  });
}

export function isPublishedRepo(repo) {
  return repo.visibility === "PUBLIC" && repo.isArchived === false;
}

function measure() {
  const listed = JSON.parse(
    gh(["repo", "list", "nathwn12", "--limit", "200", "--json", FIELDS.join(",")]),
  );
  const live = listed
    .filter(isPublishedRepo)
    .sort((a, b) => a.name.localeCompare(b.name));

  const repos = live.map((repo) => {
    let parent = null;
    if (repo.isFork) {
      const full = gh(["api", `repos/nathwn12/${repo.name}`, "--jq", ".parent.full_name // \"\""]).trim();
      parent = full || null;
    }
    return {
      name: repo.name,
      isArchived: repo.isArchived,
      visibility: repo.visibility,
      isFork: repo.isFork,
      parent,
      primaryLanguage: repo.primaryLanguage?.name ?? null,
      createdAt: repo.createdAt.slice(0, 10),
      pushedAt: repo.pushedAt.slice(0, 10),
      description: repo.description ?? "",
    };
  });

  const rawCount = gh(["api", "users/nathwn12", "--jq", ".public_repos"]).trim();
  const publicRepos = Number(rawCount);
  if (!Number.isInteger(publicRepos) || publicRepos < 0) {
    throw new Error(`probe-repos: invalid public_repos from the account: ${JSON.stringify(rawCount)}`);
  }

  const measuredAt = new Date().toISOString().slice(0, 10);
  return {
    measuredAt,
    command:
      "gh repo list nathwn12 --limit 200 --json " + FIELDS.join(","),
    accountCommand: "gh api users/nathwn12 --jq .public_repos",
    publicRepos,
    publishedRepos: repos.length,
    repos,
  };
}

function contentDirs(text) {
  return [...text.matchAll(/^\s*dir:\s*"([^"]+)"/gm)].map((match) => match[1]);
}

function omittedDirs(text) {
  const match = text.match(
    /export const OMITTED_FROM_CARDS\s*=\s*\[([\s\S]*?)\]/,
  );
  if (!match) return [];
  return [...match[1].matchAll(/"([^"]+)"/g)].map((item) => item[1]);
}

function diff(nameA, nameB, listA, listB) {
  const a = new Set(listA);
  const b = new Set(listB);
  return {
    onlyA: listA.filter((item) => !b.has(item)),
    onlyB: listB.filter((item) => !a.has(item)),
  };
}

function check() {
  const problems = [];
  const record = JSON.parse(readFileSync(OUT, "utf8"));

  if (!Number.isInteger(record.publicRepos) || record.publicRepos < 0) {
    console.error("probe check failed: the record has no valid publicRepos field");
    process.exitCode = 1;
    return;
  }

  const live = measure();
  if (record.publicRepos !== live.publicRepos) {
    problems.push(`publicRepos ${record.publicRepos} -> ${live.publicRepos} on the account`);
  }
  if (record.publishedRepos !== live.publishedRepos) {
    problems.push(`publishedRepos ${record.publishedRepos} -> ${live.publishedRepos} on the account`);
  }
  const drift = diff("record", "live", record.repos.map((r) => r.name), live.repos.map((r) => r.name));
  for (const name of drift.onlyB) problems.push(`public now, missing from the record: ${name}`);
  for (const name of drift.onlyA) problems.push(`in the record, no longer public: ${name}`);

  const recorded = new Map(record.repos.map((repo) => [repo.name, repo]));
  for (const repo of live.repos) {
    const was = recorded.get(repo.name);
    if (!was) continue;
    for (const field of ["isFork", "parent", "primaryLanguage"]) {
      if (was[field] !== repo[field]) {
        problems.push(`${repo.name}: ${field} ${JSON.stringify(was[field])} -> ${JSON.stringify(repo[field])}`);
      }
    }
  }

  const content = readFileSync(CONTENT, "utf8");
  const omitted = omittedDirs(content);
  const dirs = contentDirs(content).concat(omitted);
  const published = live.repos.map((repo) => repo.name);
  const covered = diff("content", "account", dirs, published);
  for (const name of covered.onlyB) problems.push(`published but absent from projects.ts: ${name}`);
  for (const name of covered.onlyA) problems.push(`projects.ts lists a repo the account no longer publishes: ${name}`);

  if (problems.length > 0) {
    console.error(`probe check failed (${problems.length}):`);
    for (const problem of problems) console.error(`  ${problem}`);
    process.exitCode = 1;
    return;
  }
  console.log(
    `probe check ok: account reports ${record.publicRepos} public, ${record.repos.length} measured, ${record.measuredAt}, all covered by projects.ts (${omitted.length} declared omission${omitted.length === 1 ? "" : "s"})`,
  );
}

export function serializeRecord(record) {
  return JSON.stringify(record, null, 2) + "\n";
}

export function writeRecordIfChanged(out, record) {
  const bytes = serializeRecord(record);
  if (existsSync(out) && readFileSync(out, "utf8") === bytes) return false;
  writeFileSync(out, bytes, "utf8");
  return true;
}

const isMain =
  Boolean(process.argv[1]) &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (isMain) {
  if (process.argv.includes("--check")) {
    check();
  } else {
    const record = measure();
    const changed = writeRecordIfChanged(OUT, record);
    console.log(
      `measured ${record.publicRepos} public repositories (${record.repos.length} listed) on ${record.measuredAt}${changed ? " -> src/content/repos.probe.json" : "; snapshot unchanged"}`,
    );
  }
}
