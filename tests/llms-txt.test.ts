// @vitest-environment jsdom
/**
 * The site's machine description and the ledger's seeded copy come from the
 * committed snapshots: every eligible published repository is listed exactly
 * once in dist/llms.txt, and no archived or retired repository is advertised.
 * Eligibility is read from the account snapshot, never from a pinned count.
 */
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";
import LedgerPage from "../src/components/LedgerPage";
import { featuredRows, indexRows } from "../src/content/showcase";
import summaries from "../src/content/ai-summaries.json";
import { OMITTED_FROM_CARDS } from "../src/content/projects";
import probe from "../src/content/repos.probe.json";

const root = resolve(import.meta.dirname, "..");
const builtLlms = resolve(root, "dist", "llms.txt");
if (!existsSync(builtLlms)) {
  mkdirSync(resolve(root, "dist"), { recursive: true });
  const built = spawnSync(process.execPath, [resolve(root, "scripts", "prerender-llms.mjs")], {
    cwd: root,
    encoding: "utf8",
  });
  if (built.status !== 0) throw new Error(`prerender-llms failed: ${built.stderr}`);
}
const llms = readFileSync(builtLlms, "utf8");
const lines = llms.split("\n");
const links = lines.filter((line) => line.startsWith("- ["));
const html = renderToStaticMarkup(createElement(LedgerPage));
const allRows = [...featuredRows, ...indexRows];

/** The probe defines "published": public and not archived. */
const eligible = probe.repos
  .filter(
    (repo) =>
      repo.visibility === "PUBLIC" &&
      repo.isArchived === false &&
      !OMITTED_FROM_CARDS.some((name) => name === repo.name),
  )
  .map((repo) => repo.name)
  .sort((a, b) => a.localeCompare(b));

/** Explicit exclusions: retired or archived work stays out of active copy. */
const RETIRED = ["slowburn", "pear-slowed-reverb", "craft-anything"];

type SummaryRow = { repo: string; one_line: string; stack: string[] };

function linkNames(source: string[]): string[] {
  return source
    .filter((line) => line.startsWith("- ["))
    .map((line) => /^- \[([^\]]+)\]/.exec(line)?.[1] ?? "");
}

/** One validator, run against the committed file and against planted fixtures.
 *  It checks the exact eligible set, one link and one summary per name, and
 *  the exclusion of every retired entry — not just a count. */
function linkProblems(
  rows: SummaryRow[],
  source: string[],
  expected: string[] = eligible,
): string[] {
  const problems: string[] = [];
  const want = [...expected].sort((a, b) => a.localeCompare(b));
  const wantSet = new Set(want);
  const names = linkNames(source);
  if (new Set(names).size !== names.length) problems.push("duplicate link lines");
  for (const name of want) if (!names.includes(name)) problems.push(`missing link: ${name}`);
  for (const name of names) if (!wantSet.has(name)) problems.push(`ineligible link: ${name}`);

  const summaryNames = rows.map((row) => row.repo);
  if (new Set(summaryNames).size !== summaryNames.length) problems.push("duplicate summary rows");
  for (const name of want) {
    if (!summaryNames.includes(name)) problems.push(`missing summary: ${name}`);
  }
  for (const name of summaryNames) {
    if (!wantSet.has(name)) problems.push(`ineligible summary: ${name}`);
  }
  for (const name of RETIRED) {
    if (names.includes(name) || summaryNames.includes(name)) {
      problems.push(`retired entry still listed: ${name}`);
    }
  }
  return problems;
}

describe("the site's machine description", () => {
  test("opens with an H1 and the candidate profile, then the repo index", () => {
    expect(lines[0]).toMatch(/^# /);
    expect(llms).toContain("## Open source repositories");
    const index = lines.indexOf("## Open source repositories");
    const summaryLine = lines.slice(index).find((line) => line.startsWith("> "));
    expect(summaryLine).toBeDefined();
    expect(summaryLine).toContain(summaries.measuredAt);
    expect(eligible.length).toBeGreaterThan(0);
    expect(linkProblems(summaries.summaries, lines)).toEqual([]);
    expect(links).toHaveLength(eligible.length);
  });

  test("every eligible repo has one summary with its own one-liner and stack", () => {
    expect(summaries.summaries).toHaveLength(eligible.length);
    expect(summaries.summaries.map((row) => row.repo).sort((a, b) => a.localeCompare(b))).toEqual(
      eligible,
    );
    for (const summary of summaries.summaries) {
      expect(summary.one_line.length).toBeGreaterThan(10);
      const line = links.find((item) => item.startsWith(`- [${summary.repo}]`));
      expect(line).toBeDefined();
      expect(line).toContain(`https://github.com/nathwn12/${summary.repo}`);
      expect(line).toContain(summary.one_line);
      for (const tech of summary.stack) expect(line).toContain(tech);
    }
  });

  test("the page ships llms.txt at the root and adds no star counts", () => {
    expect(llms).not.toMatch(/stars?\b/i);
    expect(readFileSync(resolve(root, "dist", "llms.txt"), "utf8")).toBe(llms);
  });
});

describe("the ledger in each repo's own words", () => {
  test("every repo row with a summary uses its one_line as the claim", () => {
    const byRepo = new Map(summaries.summaries.map((summary) => [summary.repo, summary]));
    const seeded = allRows.filter((row) => byRepo.has(row.dir));
    expect(seeded).toHaveLength(11);
    expect(allRows.filter((row) => row.seeded)).toHaveLength(11);
    for (const row of seeded) {
      const oneLine = byRepo.get(row.dir)!.one_line;
      expect(row.claim).toContain(oneLine);
      // The seeded copy replaces the authored claim, not the name or figures.
      expect(html).toContain(row.name);
      const escaped = oneLine
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/'/g, "&#x27;")
        .replace(/"/g, "&quot;");
      expect(html).toContain(escaped);
      if (row.lifetime !== null) {
        expect(html).toContain(row.lifetime.toLocaleString("en-US"));
      }
    }
  });

  test("central summaries are never seeds or stale, and no row outlives the probe", () => {
    // Central generation derives every row from the probe at refresh
    // time, so draft/stale tokens can never appear on a claim again.
    for (const row of allRows) {
      expect(row.seed).toBe(false);
      expect(row.stale).toBe(false);
      expect(row.claim).not.toContain("seed");
      expect(row.claim).not.toContain("stale");
    }
    // No row may be authored past the probe: every card is a published repo.
    for (const row of allRows) {
      expect(probe.repos.map((repo) => repo.name)).toContain(row.dir);
    }
  });
});

describe("RED PROOF: the eligibility guard rejects stale or missing links", () => {
  test("an archived or retired repo is named, in either the snapshot or the links", () => {
    const plantedRow: SummaryRow = {
      repo: "slowburn",
      one_line: "A retired app that must not be advertised.",
      stack: ["TypeScript"],
    };
    expect(linkProblems([...summaries.summaries, plantedRow], lines)).toContain(
      "ineligible summary: slowburn",
    );
    const plantedLines = [
      ...lines,
      "- [slowburn](https://github.com/nathwn12/slowburn): A retired app (TypeScript)",
    ];
    expect(linkProblems(summaries.summaries, plantedLines)).toContain(
      "ineligible link: slowburn",
    );
  });

  test("a missing live link is named", () => {
    const dropped = eligible[0]!;
    const without = lines.filter((line) => !line.startsWith(`- [${dropped}]`));
    expect(linkProblems(summaries.summaries, without)).toContain(`missing link: ${dropped}`);
  });
});

describe("the machine description carries no unsourced figure", () => {
  const profile = readFileSync(resolve(root, "public", "llms.txt"), "utf8");
  const ledger = JSON.parse(
    readFileSync(resolve(root, "src", "content", "signal-ledger.json"), "utf8"),
  );
  const lifetime = ledger.rows.find((row) => row.id === "npm.lifetime");

  test("retired npm and tool counts are absent from the profile", () => {
    for (const stale of [
      "41,996",
      "46,818",
      "40,000+",
      "12 tracked packages",
      "44 tools",
      "7 desktop tools",
      "into 0.6.1",
      "1,182 commits across 17 repositories",
    ]) {
      expect(profile, stale).not.toContain(stale);
    }
  });

  test("the generated evidence names its row, source date and command", () => {
    expect(llms).toContain("## Measured evidence");
    expect(llms).toContain(lifetime.rendered);
    expect(llms).toContain(lifetime.sourceFile);
    expect(llms).toContain(lifetime.sourceDate);
    expect(llms).toContain("UTC source date");
    expect(llms).toContain("provisional");
    expect(llms).toContain(`${probe.publishedRepos} published repositories`);
    expect(llms).toContain(`${probe.publicRepos} public on the account`);
    expect(linkProblems(summaries.summaries, lines)).toEqual([]);
  });
});
