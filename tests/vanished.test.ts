/**
 * Central summaries, automatic removal. Rows are generated from the
 * probe at refresh time: a repo that leaves the public account (or is
 * archived, which the probe excludes) simply has no row — no fetch,
 * no tombstone, no kept stale copy. The legacy --prune path remains
 * as a no-op guard for any hand-edited snapshot carrying old marks.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, test } from "vitest";
import { measure } from "../scripts/probe-summaries.mjs";

const root = resolve(import.meta.dirname, "..");
const script = resolve(root, "scripts", "refresh-repos.mjs");
const tempDirs: string[] = [];
afterEach(() => {
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

const fixture = (name, over = {}) => ({
  name,
  description: `${name} description.`,
  primaryLanguage: "Rust",
  createdAt: "2026-01-15",
  pushedAt: "2026-11-20",
  visibility: "PUBLIC",
  isArchived: false,
  isFork: false,
  ...over,
});

describe("central summaries remove gone repos automatically", () => {
  test("a repo absent from the probe gets no row, even with a previous row", async () => {
    const { record, notes } = await measure({
      today: "2026-11-22",
      repos: [fixture("gladius")],
      omitted: [],
      previous: {
        measuredAt: "2026-11-01",
        summaries: [
          { repo: "hand", one_line: "old line", updated: "2026-11-01", vanished: true },
        ],
      },
      fetchText: async () => {
        throw new Error("must not be called");
      },
    });
    expect(record.summaries.map((row) => row.repo)).toEqual(["gladius"]);
    expect(notes).not.toContain("vanished hand");
    expect(record.summaries[0].vanished).toBe(false);
    expect(record.summaries[0].stale).toBe(false);
    expect(record.summaries[0].draft).toBe(false);
  });

  test("declared omissions get no row and nothing is ever marked stale or draft", async () => {
    const { record } = await measure({
      today: "2026-11-22",
      repos: [fixture("hand"), fixture("my-monkey-scripts")],
      omitted: ["my-monkey-scripts"],
    });
    expect(record.summaries.map((row) => row.repo)).toEqual(["hand"]);
    const row = record.summaries[0];
    expect(row.updated).toBe(row.pushedAt);
    expect(row.one_line).toBe("hand description.");
  });

  test("the showcase renders only probe-published projects, ranked by lifetime", () => {
    const showcase = readFileSync(resolve(root, "src", "content", "showcase.ts"), "utf8");
    expect(showcase).toContain("byRepo.has(project.dir)");
    expect(showcase).toContain("(b.lifetime ?? -1) - (a.lifetime ?? -1)");
  });
});

describe("pruning needs an explicit --yes", () => {
  const priorRow = (over = {}) => ({
    repo: "hand",
    one_line: "The last known line about this repo.",
    stack: ["Rust"],
    updated: "2026-11-01",
    pushedAt: "2026-11-01",
    draft: true,
    stale: false,
    vanished: false,
    lastSeen: null,
    ...over,
  });

  function pruneFixture() {
    const dir = mkdtempSync(join(tmpdir(), "prune-policy-"));
    tempDirs.push(dir);
    const content = join(dir, "src", "content");
    mkdirSync(content, { recursive: true });
    writeFileSync(
      join(content, "repos.probe.json"),
      JSON.stringify({ measuredAt: "2026-11-22", publicRepos: 16, publishedRepos: 15, repos: [] }),
      "utf8",
    );
    const snapshot = {
      measuredAt: "2026-11-22",
      summaries: [
        priorRow({ repo: "gone", lastSeen: "2026-11-15", vanished: true }),
        priorRow({ repo: "hand", vanished: false, lastSeen: null }),
      ],
    };
    writeFileSync(join(content, "ai-summaries.json"), JSON.stringify(snapshot, null, 2) + "\n");
    return { dir, file: join(content, "ai-summaries.json") };
  }

  function prune(dir, args) {
    return spawnSync(process.execPath, [script, ...args], {
      cwd: root,
      encoding: "utf8",
      env: {
        ...process.env,
        LEDGER_ROOT: dir,
        LEDGER_TODAY: "2026-11-22",
        LEDGER_PROBE_OFFLINE: "1",
      },
    });
  }

  test("--prune names the rows and makes no change without --yes", () => {
    const { dir, file } = pruneFixture();
    const before = readFileSync(file, "utf8");
    const result = prune(dir, ["--prune"]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("prune would remove 1 row(s):");
    expect(result.stdout).toContain("gone (unavailable since 2026-11-15)");
    expect(result.stdout).toContain("no change; re-run with --prune --yes");
    expect(readFileSync(file, "utf8")).toBe(before);
  });

  test("--prune --yes removes only the named rows", () => {
    const { dir, file } = pruneFixture();
    const result = prune(dir, ["--prune", "--yes"]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("prune: removed 1 named row(s)");
    const after = JSON.parse(readFileSync(file, "utf8"));
    expect(after.summaries.map((row) => row.repo)).toEqual(["hand"]);
    expect(after.summaries.some((row) => row.vanished)).toBe(false);
  });
});
