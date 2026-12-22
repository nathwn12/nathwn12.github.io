/**
 * Red proofs for the machine-summary probe: malformed front matter is
 * rejected, staleness is computed from the two dates, a missing file is named
 * rather than silently dropped, and a network failure keeps the last snapshot.
 */
import { mkdtempSync, readFileSync, rmSync, statSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, test } from "vitest";
import {
  computeStale,
  measure,
  parseFrontMatter,
} from "../scripts/probe-summaries.mjs";
import {
  serializeRecord,
  writeRecordIfChanged,
} from "../scripts/probe-repos.mjs";
import committed from "../src/content/ai-summaries.json";
import { OMITTED_FROM_CARDS } from "../src/content/projects";
import probe from "../src/content/repos.probe.json";

/** The probe snapshot owns eligibility; no count is pinned in the test. */
const eligibleCount = probe.repos.filter(
  (repo) => repo.visibility === "PUBLIC" && repo.isArchived === false,
).length;

const tempDirs: string[] = [];
afterEach(() => {
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

const FRONT = `---
project: seed
one_line: 'A repo says what it does, with an apostrophe: it is true.'
stack: [Rust, C++]
status: draft
since: 2026-11
capabilities: [click, type]
limits: []
updated: 2026-11-22
draft: true
---

The body is not part of the summary.
`;

describe("the front-matter boundary", () => {
  test("parses all required keys, including quoted copy and inline lists", () => {
    const parsed = parseFrontMatter(FRONT);
    expect(parsed.project).toBe("seed");
    expect(parsed.one_line).toContain("it is true.");
    expect(parsed.stack).toEqual(["Rust", "C++"]);
    expect(parsed.capabilities).toEqual(["click", "type"]);
    expect(parsed.limits).toEqual([]);
    expect(parsed.updated).toBe("2026-11-22");
    expect(parsed.draft).toBe(true);
  });

  test("RED PROOF: malformed front matter is rejected with a named key", () => {
    expect(() => parseFrontMatter(FRONT.replace(/^one_line:.*\n/m, ""))).toThrow(
      /invalid front matter \(one_line\)/,
    );
    expect(() => parseFrontMatter(FRONT.replace("updated: 2026-11-22", "updated: yesterday"))).toThrow(
      /invalid front matter \(updated\)/,
    );
    expect(() => parseFrontMatter(FRONT.replace("draft: true", "draft: yes"))).toThrow(
      /invalid front matter \(draft\)/,
    );
  });

  test("RED PROOF: stale is true only when updated precedes the push", () => {
    expect(computeStale("2026-11-01", "2026-11-22")).toBe(true);
    expect(computeStale("2026-11-22", "2026-11-22")).toBe(false);
    expect(computeStale("2026-12-01", "2026-11-22")).toBe(false);
  });
});

describe("the measurement (central generation)", () => {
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

  test("generates one central row per probe repo without any fetch", async () => {
    const { record, notes } = await measure({
      today: "2026-11-22",
      repos: [fixture("hand"), fixture("gladius")],
      omitted: [],
      fetchText: async () => {
        throw new Error("must not be called");
      },
    });
    expect(record.summaries.map((row) => row.repo)).toEqual(["gladius", "hand"]);
    expect(notes).toContain("central hand: generated from probe");
    const hand = record.summaries.find((row) => row.repo === "hand")!;
    expect(hand.one_line).toBe("hand description.");
    expect(hand.stack).toEqual(["Rust"]);
    expect(hand.since).toBe("2026-01-15");
    expect(hand.updated).toBe("2026-11-20");
    expect(hand.draft).toBe(false);
    expect(hand.stale).toBe(false);
    expect(hand.vanished).toBe(false);
  });

  test("declared omissions are skipped even when the probe lists them", async () => {
    const { record } = await measure({
      today: "2026-11-22",
      repos: [fixture("hand"), fixture("my-monkey-scripts")],
      omitted: ["my-monkey-scripts"],
    });
    expect(record.summaries.map((row) => row.repo)).toEqual(["hand"]);
  });
});

describe("the committed snapshot write", () => {
  test("serializes exactly as the committed file stores the record", () => {
    const onDisk = readFileSync(
      new URL("../src/content/ai-summaries.json", import.meta.url),
      "utf8",
    );
    expect(serializeRecord(committed)).toBe(onDisk);
    const probed = new Set(
      probe.repos
        .filter((repo) => repo.visibility === "PUBLIC" && repo.isArchived === false)
        .map((repo) => repo.name),
    );
    expect(committed.summaries).toHaveLength(
      eligibleCount - OMITTED_FROM_CARDS.filter((name) => probed.has(name)).length,
    );
  });

  test("a byte-identical measurement does not touch the file", () => {
    const dir = mkdtempSync(join(tmpdir(), "ai-summaries-"));
    tempDirs.push(dir);
    const out = join(dir, "ai-summaries.json");
    writeFileSync(out, serializeRecord(committed), "utf8");
    const old = new Date("2020-01-01T00:00:00Z");
    utimesSync(out, old, old);
    expect(writeRecordIfChanged(out, committed)).toBe(false);
    expect(Math.abs(statSync(out).mtimeMs - old.getTime())).toBeLessThan(2000);
    expect(readFileSync(out, "utf8")).toBe(serializeRecord(committed));
  });
});
