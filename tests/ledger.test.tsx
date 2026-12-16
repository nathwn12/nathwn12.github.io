// @vitest-environment jsdom
/**
 * The event-horizon floor: one rail navigation (plus the phone dock),
 * four chapters in consequence order, committed data, and a document
 * with no committed design law. Anatomy pins target the shipped CSS
 * (base + horizon + chapters) and the live tokens — never old values
 * carried in prose.
 */
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";
import LedgerPage from "../src/components/LedgerPage";
import { aiPractice, consequenceHeadline, consequenceLede, contactBlock, displayName, figures, heroRoleLine, name, proofRows, spineStamp, standfirst, statusLine, systemArea, teamSize, teamWord, workBand, workFacts } from "../src/content/ledger";
import { employer, experience, formerRoleLine, provenance, spineDate, teamLine, tenureSpan } from "../src/content/experience";
import { projects } from "../src/content/projects";
import { signal, specLines } from "../src/content/signal";
import { featuredRows, indexRows, metaOf, workShelfIntro } from "../src/content/showcase";
import probe from "../src/content/repos.probe.json";
import { CONTACT_EMAIL } from "../src/lib/contact";
import { UNAVAILABLE, rowById, valueOfRow } from "../src/lib/signal-ledger";
import { publishedRepoCount, publicRepoCount } from "../src/lib/repo-probe";
import { coldRead, coordinates, ossCoordinate } from "../src/content/coordinates";

const root = resolve(import.meta.dirname, "..");
const read = (rel: string) => readFileSync(resolve(root, rel), "utf8");

const html = renderToStaticMarkup(createElement(LedgerPage));
const indexHtml = read("index.html");
const ORDER = ["work", "oss", "method", "contact"];
// Every shipped stylesheet, in import order — anatomy pins read the
// live CSS text, so a deleted rule fails here instead of passing stale.
const css = [
  read("src/styles/base.css"),
  read("src/styles/horizon.css"),
  read("src/styles/chapters.css"),
].join("\n");

describe("one rail, four chapters in consequence order", () => {
  test("the rail lists the four stages in consequence order", () => {
    expect(html.match(/<nav\b/g) ?? []).toHaveLength(2);
    const nav = html.match(/<nav class="rail-links"[\s\S]*?<\/nav>/)?.[0] ?? "";
    const links = [...nav.matchAll(/href="#([a-z]+)"/g)].map((match) => match[1]);
    expect(links).toEqual(ORDER);
    for (const [id, num, label] of [
      ["work", "01", "Work"], ["oss", "02", "Open Source"],
      ["method", "03", "Approach"], ["contact", "04", "Contact"],
    ]) {
      expect(nav).toContain(`href="#${id}"`);
      expect(nav).toContain(`<span aria-hidden="true">${num}</span>`);
      expect(nav).toContain(`<span class="rail-label">${label}</span>`);
    }
  });

  test("the sections render after the hero in the same order", () => {
    expect(html.match(/<main\b/g) ?? []).toHaveLength(1);
    expect(html.match(/<header\b/g) ?? []).toHaveLength(1);
    expect(html.indexOf("skip-link")).toBeLessThan(html.indexOf("site-rail"));
    const ids = [...html.matchAll(/<section id="([a-z]+)"/g)].map((match) => match[1]);
    expect(ids.slice(0, 5)).toEqual(["horizon", ...ORDER]);
    for (const id of ORDER) {
      expect(html).toContain(`aria-labelledby="${id}-title"`);
    }
  });

  test("the scroll-spy marks the last chapter active at the page end", () => {
    const src = read("src/components/LedgerPage.tsx");
    expect(src).toMatch(/const atEnd = \(\) =>/);
    expect(src).toMatch(/window\.addEventListener\("scroll", onScroll/);
    expect(src).toMatch(/if \(atEnd\(\) && lastId\) setActive\(lastId\)/);
  });

  test("the footer debris strip is not a second nav", () => {
    const footer = html.slice(html.indexOf('<footer class="site-footer">'));
    expect(footer).toContain('class="footer-strip"');
    expect(footer).not.toContain("<nav");
    expect(footer.match(/<a /g) ?? []).toHaveLength(6);
    expect(footer).toContain('href="/llms.txt"');
    expect(footer).toContain("NNL / event horizon / 2026");
  });

  test("the ticker is a visible strip in Open Source, not hidden chrome", () => {
    expect(html).toContain(`<p class="ticker-strip">${signal.ticker.join(" · ")}</p>`);
    expect(html).not.toContain("nav-ticker");
    expect(html).toContain(`class="ticker-strip"`);
    const oss = html.slice(html.indexOf('id="oss"'), html.indexOf('id="method"'));
    expect(oss.indexOf('class="ticker-strip"')).toBeLessThan(
      oss.indexOf('class="oss-intro"'),
    );
  });

  test("the masthead uses the owned glyph once as a token-scaled imprint", () => {
    expect(html.match(/<img[^>]*brand\/signature-glyph\.svg/g) ?? []).toHaveLength(1);
    expect(html).toMatch(/<img[^>]*brand\/signature-glyph\.svg[^>]*width="300"[^>]*height="252"/);
    expect(css).toMatch(/\.site-rail \.brand-mark img\s*\{[^}]*width:\s*4\.5rem/);
  });

  test("the final labels are visible with stable ids", () => {
    for (const [id, label] of [
      ["work", "Work"], ["oss", "Open Source"],
      ["method", "Approach"], ["contact", "Contact"],
    ]) {
      expect(html).toContain(`id="${id}"`);
      expect(html).toContain(`>${label}</h2>`);
    }
  });

  // W5b repair: at #horizon no chapter is current — the initial
  // scrollspy state is none (was a hardcoded "work"), so the
  // prerendered document carries no aria-current in either nav.
  test("no chapter is active at the horizon in either navigation", () => {
    expect(html.match(/aria-current="true"/g) ?? []).toHaveLength(0);
  });

  test("the field is fluid from phone to native", () => {
    const tokens = read("src/styles/tokens.css");
    expect(tokens).toMatch(/--gutter:\s*clamp\(20px,\s*4vw,\s*72px\)/);
    expect(tokens).not.toContain("--index-rail");
    expect(css).toMatch(/\.chapter \{[^}]*padding-inline:\s*var\(--gutter\)/);
    expect(css).toMatch(/\.chapter-inner \{[^}]*max-width:\s*1680px[^}]*margin-inline:\s*auto/);
    expect(css).toMatch(/\.hero-plate \{[^}]*inset-inline-start:\s*var\(--gutter\)/);
  });

  test("the rail is fixed on desktop, a top strip on tablet, hidden on phone", () => {
    expect(css).toMatch(/\.site-rail \{[^}]*position:\s*fixed[^}]*width:\s*11rem/);
    expect(css).toMatch(/main,\s*\.site-footer \{[^}]*margin-inline-start:\s*11rem/);
    expect(css).toMatch(/@media \(min-width: 700px\) and \(max-width: 1099px\)[\s\S]*?\.site-rail \{[^}]*border-block-end:\s*1px solid var\(--color-rule-strong\)/);
    expect(css).toMatch(/\.rail-link \.rail-label \{[^}]*opacity:\s*0/);
    expect(css).toMatch(/\.rail-link\[aria-current="true"\] \.rail-label \{[^}]*opacity:\s*1/);
    expect(css).toMatch(/@media \(min-width: 700px\) and \(max-width: 1099px\)[\s\S]*?\.rail-link \.rail-label \{[^}]*opacity:\s*1/);
  });

  test("the ticker notes are figure-free readout text", () => {
    expect(html.match(/class="ticker-strip"/g) ?? []).toHaveLength(1);
    expect(signal.ticker.length).toBeLessThanOrEqual(2);
    for (const note of signal.ticker) {
      expect(note).not.toMatch(/\d/);
    }
  });

  test("sparklines are stroked rules, never black fills", () => {
    expect(css).toMatch(/\.spark polyline\s*\{[^}]*fill:\s*none/);
    expect(css).toMatch(/\.spark\.measure polyline/);
    expect(css).toContain("font-variant-numeric: tabular-nums");
    expect(html.match(/class="ticker-run"/g) ?? []).toHaveLength(0);
  });
});

describe("the content survives the strip", () => {
  test("every committed package draws one streak", () => {
    expect(html.match(/class="streak"/g) ?? []).toHaveLength(
      signal.packages.length,
    );
    expect(signal.packages.length).toBeGreaterThanOrEqual(9);
    expect(html).toContain(signal.allTime.toLocaleString("en-US"));
  });

  test("Open Source carries the npm evidence in the approved shells", () => {
    const ossSection = html.slice(
      html.indexOf('id="oss"'),
      html.indexOf('id="method"'),
    );
    expect(ossSection).toContain('class="lifetime-block"');
    expect(ossSection).toContain('class="counters-strip"');
    expect(ossSection).toContain('class="streaks"');
    expect(ossSection).toContain('class="heat-block"');
    expect(ossSection).toContain('class="oss-stamp"');
    // The evidence follows the intro; the counters sit above the heatmap.
    expect(ossSection.indexOf('class="oss-intro"')).toBeLessThan(
      ossSection.indexOf('class="lifetime-block"'),
    );
    expect(ossSection.indexOf('class="counters-strip"')).toBeLessThan(
      ossSection.indexOf('class="heat-block"'),
    );
  });

  test("the heat strip wraps at narrow widths instead of widening the page", () => {
    expect(css).toMatch(/\.heatmap \{[^}]*display:\s*flex[^}]*flex-wrap:\s*wrap/);
    expect(css).toMatch(/\.streak \{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)/);
  });

  test("package streaks are full-width rows that stack on phone", () => {
    expect(css).toMatch(/\.streak \{[^}]*display:\s*grid/);
    expect(css).toMatch(/\.streak \.pval \{[^}]*white-space:\s*nowrap/);
    expect(css).toMatch(/@media \(max-width: 699px\)[\s\S]*?\.streak \{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\) auto/);
    expect(css).not.toMatch(/auto-fit/);
  });

  test("the activity strip is thirty measured cells with a text alternative", () => {
    expect(html.match(/class="heat-cell"/g) ?? []).toHaveLength(30);
    expect(html).toContain("active days from");
    expect(html).toContain('class="vh heat-dates"');
    expect(html).toContain(`${signal.cells[0]!.date}: activity level ${signal.cells[0]!.level}`);
  });

  test("the bake date is visible in micro-type", () => {
    expect(html).toContain(signal.stamp);
    expect(html).toContain(signal.snapshotDate);
  });

  test("the ledger has three featured rows and the rest as index rows", () => {
    expect(featuredRows).toHaveLength(3);
    expect(html.match(/class="featured-row"/g) ?? []).toHaveLength(3);
    expect(html.match(/class="index-row"/g) ?? []).toHaveLength(indexRows.length);
    expect(html.match(/class="card"/g) ?? []).toHaveLength(0);
    expect(html.match(/class="item"/g) ?? []).toHaveLength(0);
  });

  test("the shelf intro and card detail come from content", () => {
    for (const row of featuredRows) {
      expect(row.detail.length).toBeGreaterThan(60);
      expect(row.detail).not.toBe(row.claim);
    }
    expect(html).toContain(workShelfIntro);
    const intro = read("src/content/showcase.ts");
    expect(intro).toContain("export const workShelfIntro");
  });

  test("the cards keep lifetime downloads and language in the foot", () => {
    const work = html.slice(html.indexOf('id="oss"'), html.indexOf('id="method"'));
    for (const row of featuredRows) {
      expect(work).toContain(row.lifetime!.toLocaleString("en-US"));
      expect(work).toContain(row.language);
    }
    // The evidenced count is 44 in projects.ts, not the lead's suggested 40.
    const toolCount = projects
      .find((project) => project.dir === "hand")
      ?.stats.find((stat) => stat.label === "tools")?.value;
    expect(toolCount).toBeTruthy();
    expect(featuredRows.find((row) => row.dir === "hand")!.detail).toContain(toolCount!);
    expect(work).not.toContain("40 MCP tools");
  });

  test("Work carries the commit record; the npm evidence stays in Open Source", () => {
    const work = html.slice(html.indexOf('id="work"'), html.indexOf('id="oss"'));
    const lifetime = [
      signal.allTime.toLocaleString("en-US"),
      ...signal.packages.map((item) => item.allTime.toLocaleString("en-US")),
    ];
    for (const figure of lifetime) {
      expect(work).not.toContain(figure);
    }
    expect(work).not.toContain('class="spark');
    expect(work).toContain(figures.commits!);

    const oss = html.slice(html.indexOf('id="oss"'), html.indexOf('id="method"'));
    for (const figure of lifetime) {
      expect(oss).toContain(figure);
    }
    expect(oss).toContain("lifetime");
    expect(oss).toContain("What this counts");
    expect(oss).not.toContain("30-day trajectory");
    expect(oss).not.toContain("last 30 days");
    expect(oss).toMatch(/class="spark\b/);
  });

  test("the shelf keeps every real repository link", () => {
    const work = html.slice(html.indexOf('id="oss"'), html.indexOf('id="method"'));
    expect(work.match(/target="_blank"/g) ?? []).toHaveLength(featuredRows.length + indexRows.length);
    // Every card must point at a repository the account still publishes: the
    // harness went private, so its card is gone rather than a 404.
    const published = new Set(probe.repos.map((repo) => repo.name));
    for (const row of [...featuredRows, ...indexRows]) {
      expect(published.has(row.dir)).toBe(true);
    }
    expect(work).not.toContain("opencode-harness");
  });

  test("the shelf is full-width streaks, never boxed cards", () => {
    expect(css).toMatch(/\.featured-list \{[^}]*border-block-start:\s*1px solid/);
    expect(css).toMatch(/\.featured-row \{[^}]*border-block-end:\s*1px solid/);
    expect(css).not.toMatch(/\.featured-row \{[^}]*background:/);
    expect(css).toMatch(/\.featured-row \{[^}]*padding-block:\s*var\(--space-24\)/);
    expect(css).toMatch(/\.index-list \{[^}]*columns:\s*2/);
    expect(read("DESIGN.md")).toContain("full-width streaks");
  });

  test("featured rows are whole-row links named by their visible text; index rows link only the name", () => {
    const work = html.slice(html.indexOf('id="oss"'), html.indexOf('id="method"'));
    const anchors = work.match(/<a class="featured-row"[^>]*>[\s\S]*?<\/a>/g) ?? [];
    expect(anchors).toHaveLength(featuredRows.length);
    for (const row of featuredRows) {
      const anchor = anchors.find((part) => part.includes(row.name)) ?? "";
      expect(anchor).toContain(row.claim);
      expect(anchor).toContain(row.detail);
      expect(anchor).toContain(row.tech[0]!);
      expect(anchor).toContain(row.language);
      // No aria-label override: the accessible name is the visible
      // composite name + claim + detail, never the name alone.
      expect(anchor).not.toContain("aria-label=");
      expect(anchor.match(/<a /g) ?? []).toHaveLength(1);
    }
    for (const row of indexRows) {
      const lines = work.match(/<div class="index-row">[\s\S]*?<\/div>/g) ?? [];
      const entry = lines.find((part) => part.includes(row.name)) ?? "";
      expect(entry).toContain(
        `<a href="${row.url}" target="_blank" rel="noreferrer">${row.name}</a>`,
      );
      expect(entry).toContain(` · ${row.claim}`);
      expect(entry).toContain(`<span class="index-meta">${metaOf(row)}</span>`);
    }
  });

  test("the built page has no placeholder-only cells", () => {
    const built = read("dist/index.html");
    const work = built.slice(built.indexOf('id="oss"'), built.indexOf('id="method"'));
    const text = work.replace(/<[^>]*>/g, " ").toLowerCase();
    for (const banned of ["no package", "n/a", "unknown"]) {
      expect(text).not.toContain(banned);
    }
    const placeholders = (built.match(/<(span|div|p)\b[^>]*>([^<]*)<\/\1>/g) ?? [])
      .map((cell) => cell.replace(/<[^>]*>/g, "").trim())
      .filter((inner) => ["—", "–", "-", "N/A", "unknown", "no package"].includes(inner));
    expect(placeholders).toEqual([]);
  });

  test("the proof figures survive the stream composition", () => {
    expect(html).toContain("−98%");
    expect(html).not.toContain("−40%+");
    expect(html).toContain("−40%");
    expect(html).toContain("over 40%");
    expect(figures.commits).toBe("1,182");
    expect(html).toContain(figures.commits!);
  });

  test("Work stream rows carry date, stamp, name, outcome and texture", () => {
    expect(css).toMatch(/\.stream \{[^}]*display:\s*grid[^}]*gap:\s*var\(--space-48\)/);
    expect(css).toMatch(/\.stream-row \.stream-date \{[^}]*font-family:\s*var\(--font-data\)/);
    expect(css).toMatch(/@media \(min-width: 1100px\)[\s\S]*?\.stream-row:nth-child\(2\) \{[^}]*margin-inline-start:\s*24px/);
    expect(css).toMatch(/@media \(min-width: 1100px\)[\s\S]*?\.stream-row:nth-child\(3\) \{[^}]*margin-inline-start:\s*48px/);
  });

  test("the Work band and stream derive from the measured record", () => {
    const work = html.slice(html.indexOf('id="work"'), html.indexOf('id="oss"'));
    expect(work).toContain('class="work-band"');
    expect(work).toContain('class="stream"');
    expect(work.match(/class="stream-row"/g) ?? []).toHaveLength(experience.length);
    for (const item of workBand) {
      expect(work).toContain(item.figure);
      expect(work).toContain(item.label);
    }
    expect(work.match(/class="stream-stamp"/g) ?? []).toHaveLength(2);
    for (const entry of experience) {
      expect(work).toContain(spineDate(entry.date));
      expect(work).toContain(entry.name);
      expect(work).toContain(entry.outcome);
      expect(work).toContain(entry.texture.replace(/'/g, "&#x27;"));
    }
  });

  test("Approach is prose, facts line, spec list and readouts below", () => {
    const from = html.indexOf('id="method"');
    const to = html.indexOf('id="contact"');
    const method = html.slice(from, to);
    expect(method).toContain('class="method-prose"');
    expect(method.match(/<p>/g) ?? []).toHaveLength(aiPractice.sentences.length);
    for (const sentence of aiPractice.sentences) {
      expect(method).toContain(sentence);
    }
    expect(method).toContain(aiPractice.facts.join(" · "));
    expect(method.match(/class="spec-key"/g) ?? []).toHaveLength(specLines.length);
    expect(method.match(/class="spec-value"/g) ?? []).toHaveLength(specLines.length);
    expect(method).toContain('class="spec-list"');
    expect(method).toContain('class="readouts"');
    expect(method).toContain(figures.tenure!);
    expect(method).toContain(employer.period);
  });

  test("the contact is a mailto, with no form", () => {
    expect(html).toContain(`mailto:${CONTACT_EMAIL}`);
    expect(html).not.toContain("<form");
  });

  test("display statements carry their type tokens", () => {
    expect(css).toMatch(/\.contact-line \{[^}]*font-size:\s*var\(--text-lede\)/);
    expect(css).toMatch(/\.method-prose \{[^}]*max-width:\s*56ch/);
    const tokens = read("src/styles/tokens.css");
    expect(tokens).toMatch(/--measure-wide:\s*68ch/);
  });

  test("Contact is the email address itself, with the next step beneath", () => {
    const contact = html.slice(html.indexOf('id="contact"'), html.indexOf('<footer class="site-footer">'));
    expect(contact).toContain('class="contact-line"');
    expect(contact).toContain('class="email-link"');
    expect(contact).toContain(`href="mailto:${CONTACT_EMAIL}?subject=`);
    expect(contact).toContain(contactBlock.nextStep);
    expect(contact.match(new RegExp(contactBlock.nextStep.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g")) ?? []).toHaveLength(1);
    expect(contact.indexOf('class="email-link"')).toBeLessThan(
      contact.indexOf('class="contact-next-step"'),
    );
    expect(css).toMatch(/\.email-link \{[^}]*padding-block:\s*var\(--space-12\)[^}]*font-family:\s*var\(--font-display\)/);
    expect(css).toMatch(/\.email-link \{[^}]*text-decoration:\s*none/);
  });

  test("all four chapters share one field, type scale and rhythm", () => {
    const tokens = read("src/styles/tokens.css");
    // One fluid field per chapter: gutter padding + centred inner cap.
    expect(css).toMatch(/\.chapter \{[^}]*padding-inline:\s*var\(--gutter\)/);
    expect(css).toMatch(/\.chapter-inner \{[^}]*max-width:\s*1680px/);
    expect(html.match(/class="chapter-inner"/g) ?? []).toHaveLength(4);
    expect(html.match(/class="ghost-numeral" aria-hidden="true"/g) ?? []).toHaveLength(4);
    // One type scale: the same roles across all four chapters.
    expect(css).toMatch(/\.consequence \{[^}]*font-size:\s*var\(--text-lede\)/);
    expect(css).toMatch(/\.consequence-lede \{[^}]*font-size:\s*var\(--text-body\)/);
    expect(css).toMatch(/\.stream-row \.stream-outcome \{[^}]*font-size:\s*var\(--text-outcome\)/);
    expect(css).toMatch(/\.streak \.pval \{[^}]*font-size:\s*var\(--text-data\)/);
    expect(css).toMatch(/\.index-row \{[^}]*font-size:\s*var\(--text-body\)/);
    expect(css).toMatch(/\.stream-row \.stream-texture \{[^}]*font-size:\s*var\(--text-body\)/);
    expect(css).toMatch(/\.flabel \{[^}]*font-size:\s*var\(--text-data\)/);
    expect(css).toMatch(/\.debris-coordinate \{[^}]*font-size:\s*var\(--text-data\)/);
    // The npm evidence figures and the Work band share one display token.
    expect(css).toMatch(/\.lifetime-figure \{[^}]*font-size:\s*var\(--text-figure\)/);
    expect(css).toMatch(/\.work-figure \{[^}]*font-size:\s*var\(--text-figure\)/);
    expect(css).toMatch(/\.work-band \{[^}]*flex-wrap:\s*wrap/);
    // Contact email uses the display scale, not a lab clamp.
    expect(css).toMatch(/\.email-link \{[^}]*font-size:\s*clamp\(1\.75rem,\s*6vw,\s*5\.5rem\)/);
    expect(tokens).toMatch(/--gutter:\s*clamp\(20px,\s*4vw,\s*72px\)/);
    expect(tokens).toMatch(/--orbit-2:\s*clamp\(96px,\s*13vw,\s*192px\)/);
  });

  test("the stats workflow calls a script that exists", () => {
    const pkg = JSON.parse(read("package.json"));
    expect(pkg.scripts["check:refresh"]).toContain("vitest run");
    expect(read(".github/workflows/open-source-stats.yml")).toContain(
      "bun run check:refresh",
    );
  });

  test("the og card depicts the singularity from the law and the record", () => {
    const script = read("scripts/gen-og.mjs");
    expect(script).toContain("src/styles/tokens.css");
    expect(script).toContain("DESIGN.md");
    expect(script).toContain("src/content/ledger.ts");
    expect(script).toContain("horizon-poster-desktop.webp");
    expect(script).toContain("archivo-latin-var.woff2");
    expect(script).toContain("jetbrains-mono-latin-var.woff2");
    expect(script).not.toContain("libre-bodoni");
    expect(script).not.toContain("ibm-plex");
    expect(indexHtml).not.toContain("og-image-2026-11-21-singularity.png");
    expect(indexHtml).toContain("og-image-2026-11-22-singularity.png");
    expect(existsSync(resolve(root, "public/og-image-2026-11-22-singularity.png"))).toBe(true);
  });
});

describe("the orbital field law", () => {
  test("every chapter shares one centred inner field inside the gutter", () => {
    expect(html.match(/class="chapter-inner"/g) ?? []).toHaveLength(4);
    expect(html).toMatch(/<header class="site-rail" aria-label="Site">/);
    expect(html).toMatch(/<footer class="site-footer">/);
    for (const id of ORDER) {
      const at = html.indexOf(`id="${id}"`);
      expect(html.slice(at, at + 900)).toContain('class="chapter-inner"');
    }
    expect(css).toMatch(/\.chapter-inner \{[^}]*max-width:\s*1680px[^}]*margin-inline:\s*auto/);
    expect(css).toMatch(/\.chapter \{[^}]*position:\s*relative/);
  });

  test("sections carry orbital block padding and contain their bleeds", () => {
    expect(css).toMatch(/\.chapter \{[^}]*overflow:\s*hidden[^}]*padding-block:\s*var\(--orbit-2\)/);
    expect(css).toMatch(/\.chapter \{[^}]*overflow:\s*hidden/);
    expect(css).toMatch(/\.chapter-work \{[^}]*padding-block:\s*var\(--orbit-1\)/);
    expect(css).toMatch(/\.chapter-contact \{[^}]*padding-block:\s*var\(--orbit-4\)/);
    expect(css).toMatch(/@media \(min-width: 1600px\)[\s\S]*?\.lifetime-figure \{[^}]*margin-inline-end:\s*calc\(-1 \* var\(--space-64\)\)/);
    expect(css).toMatch(/\.hero \{[^}]*overflow:\s*hidden/);
  });

  test("the retired ledger anatomy is gone and the live islands remain", () => {
    for (const dead of [
      ".lab-nav", ".ch-coordinate", ".hud-", ".colophon-links",
      ".zero-seal", ".tier-a", ".tier-b", ".witness-", "nav.spine",
      ".field {", ".band {", ".ledger {", ".spine {", ".node {",
    ]) {
      expect(css, dead).not.toContain(dead);
    }
    for (const live of [
      ".spark {", ".spark polyline {", ".spark.measure polyline {",
      ".heatmap {", ".heat-cell {", ".oss-stamp {", ".featured-row {",
      ".site-rail {", ".phone-dock {", ".ghost-numeral {", ".disc {",
    ]) {
      expect(css).toContain(live);
    }
    expect(css).not.toContain("--spine-rail:");
    expect(css).not.toContain("--index-rail");
  });
});

describe("the coordinate and margin lines", () => {
  const stamps = [
    ["work", "01", "Work", `${experience.length} ENGAGEMENTS`],
    ["oss", "02", "Open Source", `${probe.publishedRepos} REPOS`],
    ["method", "03", "Approach", `${specLines.length} STEPS`],
    ["contact", "04", "Contact", "OPEN"],
  ] as const;

  test("each chapter carries one debris coordinate line with derived values", () => {
    for (const [id, num, label, value] of stamps) {
      const at = html.indexOf(`id="${id}"`);
      const next = html.indexOf('<section id="', at + 8);
      const section = html.slice(at, next === -1 ? undefined : next);
      expect(section.match(/class="debris-coordinate"/g) ?? []).toHaveLength(1);
      const line = section.match(/<p class="debris-coordinate">([\s\S]*?)<\/p>/)?.[1] ?? "";
      const text = line.replace(/<[^>]+>/g, "");
      const date = coordinates[id].date;
      expect(text).toBe(
        date
          ? `${num} / ${label.toUpperCase()} / ${value} / ${date}`
          : `${num} / ${label.toUpperCase()} / ${value}`,
      );
      expect(coordinates[id].value).toBe(value);
      expect(coordinates[id].date).toBe(
        id === "work"
          ? spineDate(tenureSpan)
          : id === "oss"
            ? probe.measuredAt
            : "",
      );
    }
    expect(html).not.toContain('class="ch-coordinate"');
    expect(html).not.toContain('class="ch-index"');
  });

  test("each coordinate date comes from its own source, not the npm snapshot", () => {
    expect(coordinates.work.date).toBe(spineDate(tenureSpan));
    expect(coordinates.work.date).not.toBe(signal.snapshotDate);
    expect(coordinates.oss.date).toBe(probe.measuredAt);
    expect(coordinates.method.date).toBe("");
    expect(coordinates.contact.date).toBe("");
    for (const id of ["work", "method", "contact"] as const) {
      const at = html.indexOf(`id="${id}"`);
      const next = html.indexOf('<section id="', at + 8);
      const section = html.slice(at, next === -1 ? undefined : next);
      expect(section).not.toContain(signal.snapshotDate);
    }
  });

  test("the Open Source coordinate is the account's public repo count", () => {
    expect(publishedRepoCount(probe)).toBe(probe.publishedRepos);
    expect(coordinates.oss.value).toBe(`${probe.publishedRepos} REPOS`);
    expect(coordinates.oss.date).toBe(probe.measuredAt);
  });

  test("a missing probe field fails instead of rendering a guess", () => {
    expect(() => publicRepoCount({ measuredAt: probe.measuredAt, repos: probe.repos })).toThrow(
      /publicRepos is missing or invalid/,
    );
    expect(publicRepoCount(probe)).toBe(probe.publicRepos);
    expect(() => publicRepoCount({ ...probe, publicRepos: -1 })).toThrow(
      /publicRepos is missing or invalid/,
    );
    expect(() => publishedRepoCount({ ...probe, publishedRepos: -1 })).toThrow(
      /publishedRepos is missing or invalid/,
    );
  });

  test("the coordinate role is mono data, uppercase, visible at every width", () => {
    expect(css).toMatch(/\.debris-coordinate \{[^}]*font-family:\s*var\(--font-data\)/);
    expect(css).toMatch(/\.debris-coordinate \{[^}]*font-size:\s*var\(--text-data\)/);
    expect(css).toMatch(/\.debris-coordinate \{[^}]*text-transform:\s*uppercase/);
    expect(css).toMatch(/\.debris-coordinate \{[^}]*color:\s*var\(--color-ink-muted\)/);
    expect(css).not.toMatch(/\.debris-coordinate \{[^}]*display:\s*none/);
    expect(html.match(/class="ghost-numeral" aria-hidden="true"/g) ?? []).toHaveLength(4);
    expect(css).toMatch(/\.ghost-numeral \{[^}]*color:\s*var\(--color-rule\)/);
  });

  test("qualifying notes render in their homes at every width", () => {
    // Work: short and long margin forms together in the head.
    expect(html).toContain(`<p class="debris-sub">${coordinates.work.margin} · ${coordinates.work.marginLong}</p>`);
    // Open Source: coverage caveat + cron in the footnote under the figure.
    expect(html).toContain('class="coverage-footnote"');
    expect(html).toContain(coordinates.oss.margin);
    // Contact: next-step line directly under the email link.
    expect(html).toContain(`<p class="contact-next-step">${coordinates.contact.margin}</p>`);
    // Method is intentionally bare of head notes; its facts line carries it.
    expect(coordinates.method.margin).toBe("");
    const method = html.slice(html.indexOf('id="method"'), html.indexOf('id="contact"'));
    expect(method).not.toContain("debris-sub");
    expect(coordinates.work.margin).toContain("Xentra");
    expect(coordinates.contact.margin).toBe(contactBlock.nextStep);
  });

  test("the Open Source caveat names the committed snapshot cron", () => {
    expect(coordinates.oss.cron).toBe("0 */6 * * *");
    expect(html).toContain('<span class="cron-value">0 */6 * * *</span>');
    expect(read(".github/workflows/open-source-stats.yml")).toMatch(
      /cron:\s*'0 \*\/6 \* \* \*/,
    );
  });

  test("notes are in-flow text blocks, never aside furniture", () => {
    expect(css).toMatch(/\.coverage-footnote \{[^}]*font-family:\s*var\(--font-data\)/);
    expect(css).toMatch(/\.debris-sub \{[^}]*margin-block-start:\s*var\(--space-4\)/);
    expect(css).toMatch(/\.contact-next-step \{[^}]*margin-block-start:\s*var\(--space-16\)/);
    expect(css).not.toContain("chapter-margin");
    expect(html).not.toContain("chapter-margin");
  });
});

describe("the Open Source coordinate freshness gate", () => {
  // These cases pass an explicit clock to the helper that builds
  // coordinates.oss.value. Fixture row states test the validator only;
  // the live path is asserted against the rendered page above.
  const measuredAt = new Date("2026-12-02T00:00:00Z");
  const agedAt = new Date(Date.parse(`${probe.measuredAt}T00:00:00Z`) + 18 * 86_400_000);

  test("a fresh ledger row keeps the exact REPOS token on the live path", () => {
    expect(ossCoordinate(measuredAt)).toBe(`${probe.publishedRepos} REPOS`);
    expect(ossCoordinate(measuredAt)).toBe(coordinates.oss.value);
    expect(ossCoordinate(measuredAt)).toMatch(/^\d+ REPOS$/);
    expect(html).toContain(coordinates.oss.value);
  });

  test("an aged ledger row renders no number at all", () => {
    const degraded = ossCoordinate(agedAt);
    expect(degraded).toBe(UNAVAILABLE);
    expect(degraded).not.toMatch(/\d/);
    expect(degraded).not.toContain("REPOS");
  });

  test("provisional row state renders, unavailable and null-valued rows do not", () => {
    const published = rowById("repos.published")!;
    expect(valueOfRow({ ...published, status: "provisional" }, measuredAt)).toBe(published.value);
    expect(valueOfRow({ ...published, status: "unavailable" }, measuredAt)).toBeNull();
    expect(valueOfRow({ ...published, value: null }, measuredAt)).toBeNull();
  });
});

describe("the corrected record", () => {
  test("the cold read opens on shipped work, not an installs headline", () => {
    const [proposition] = standfirst.split(/(?<=\.)\s+/);
    expect(proposition!).toContain("Hire a backend engineer who ships");
    expect(proposition!).toContain("payments, cash management, and access control");
    expect(proposition!).toContain("C#/.NET");
    expect(standfirst).toContain(figures.commits!);
    expect(standfirst).toContain(figures.repositories!);
    for (const banned of [
      "40,000+", "nearly a year", "retrieval index", "three MCP servers",
    ]) {
      expect(html).not.toContain(banned);
    }
    for (const banned of [
      "40,000+", "installs", "nearly a year", "retrieval index", "three MCP servers",
    ]) {
      expect(coldRead.join(" ")).not.toContain(banned);
      expect(standfirst).not.toContain(banned);
    }
    const delivered = [
      ...experience.flatMap((entry) => [entry.outcome, entry.description]),
      provenance,
    ];
    for (const sentence of standfirst.split(/(?<=\.)\s+/)) {
      for (const line of delivered) expect(sentence).not.toBe(line);
    }
  });

  test("derived data uses the committed casing", () => {
    expect(signal.stamp).toContain("GitHub annual");
    expect(signal.stamp).not.toContain("github annual");
    expect(workBand[1].label).toBe("high or critical Snyk findings");
    expect(html).toContain(signal.stamp);
    expect(html).toContain("high or critical Snyk findings");
  });

  test("Open Source speaks in the first person and names its rows", () => {
    expect(workShelfIntro).toContain("each in its own words");
    expect(workShelfIntro).not.toContain("one line each");
    expect(workShelfIntro).not.toContain("case notes");
    expect(html).toContain(workShelfIntro);
    expect(html).not.toContain("his own harness");
    expect(html).toContain("my own harness");
    expect(html).not.toContain("opencode-harness");
  });

  test("the Work dates and prose use typographic punctuation", () => {
    expect(spineDate("June 2024 – May 2026")).toBe("JUN 2024 – MAY 2026");
    expect(html).toContain("JUN 2024 – MAY 2026");
    expect(html).not.toContain("JUN 2024 — MAY 2026");
    expect(html).toContain("team’s review workflow");
    expect(html).not.toContain("team's review workflow");
  });

  test("the redirect stubs point at live chapters", () => {
    const stubs = read("scripts/prerender-routes.mjs");
    expect(stubs).not.toContain("#record");
    for (const target of ["/#work", "/#oss", "/#method", "/#contact"]) {
      expect(stubs).toContain(`"${target}"`);
    }
    expect(stubs).toContain("chapter 01.");
    expect(stubs).toContain("chapter 04.");
  });
});

describe("the data layer", () => {
  test("mono data reads one 12px token and one tracking value", () => {
    const tokens = read("src/styles/tokens.css");
    expect(tokens).toMatch(/--text-data:\s*0\.75rem/);
    expect(tokens).not.toContain("--text-mono");
    expect(css).not.toMatch(/letter-spacing:\s*0(?:\.\d+)?em/);
    expect(css.match(/letter-spacing:\s*var\(--tracking-data\)/g)?.length).toBeGreaterThan(10);
    expect(css).toMatch(/\.debris-coordinate \{[^}]*line-height:\s*var\(--leading-data\)/);
    expect(css).toMatch(/\.debris-eyebrow \{[^}]*font-family:\s*var\(--font-data\)/);
    // Mono tracking belongs to labels, not the display figures.
    expect(css).toMatch(/\.counter \.count-up \{[^}]*font-family:\s*var\(--font-display\)/);
  });

  test("the Work headline is a lede step, not a display clamp", () => {
    expect(css).toMatch(/\.consequence \{[^}]*font-size:\s*var\(--text-lede\)/);
    expect(html).toContain(`<p class="consequence">${consequenceHeadline}</p>`);
  });
});

describe("the Work consequence", () => {
  test("the headline is parsed from the newest outcome, not retyped", () => {
    expect(experience[0]!.outcome).toContain(
      "from about 60 seconds to under one second",
    );
    expect(consequenceHeadline).toBe("60 seconds → under 1 second");
  });

  test("the chapter opens with the outcome, then the lede, then the band", () => {
    const work = html.slice(html.indexOf('id="work"'), html.indexOf('id="oss"'));
    expect(work).toContain(`<p class="consequence">${consequenceHeadline}</p>`);
    expect(work).toContain(`<p class="consequence-lede">${consequenceLede}</p>`);
    expect(work.indexOf('class="consequence"')).toBeLessThan(
      work.indexOf('class="consequence-lede"'),
    );
    expect(work.indexOf('class="consequence-lede"')).toBeLessThan(
      work.indexOf('class="work-band"'),
    );
    for (const part of [
      formerRoleLine,
      "payments, cash management, and access control",
      `a team of ${teamWord(teamLine)}`,
      "C#/.NET", "EF Core", "Dapper", "Redis",
    ]) {
      expect(consequenceLede).toContain(part);
    }
    expect(teamLine).toContain(`Team of ${teamWord(teamLine)}`);
    expect(consequenceLede.endsWith(".")).toBe(true);
    // The facts row follows the Approach pattern, with all three values read
    // from committed strings — none of them typed into the component.
    expect(workFacts).toEqual([
      `team ${teamSize(teamLine)}`,
      "tenure 3 yrs 2 mos",
      "systems 3",
    ]);
    expect(work).toContain(`<div class="facts-line">${workFacts.join(" · ")}</div>`);
    expect(work.indexOf('class="stream"')).toBeLessThan(
      work.indexOf('class="facts-line"'),
    );
    // The internship keeps its text and date but no longer stands as a peer row.
    expect(work.match(/class="stream-row" data-closing="true"/g) ?? []).toHaveLength(1);
    expect(work).toContain("MAR 2023 – JUN 2023");
    expect(work).toContain("Scoped ASP.NET Core and MySQL fixes");
  });

  test("the stated team size equals the sum of the role breakdown", () => {
    const counts = [...teamLine.matchAll(/(\d+)\s+[A-Za-z]+/g)].map((match) =>
      Number(match[1]),
    );
    const sum = counts.reduce((total, count) => total + count, 0);
    expect(Number(teamSize(teamLine))).toBe(sum);
  });

  test("the hero role names the work and keeps the status line", () => {
    expect(systemArea).toBe("payment and cash-management services");
    expect(heroRoleLine).toBe("AI Forward Engineer · agentic systems");
    expect(html).toContain(`<p class="debris-line">${heroRoleLine}</p>`);
    expect(html).not.toContain("Backend systems, then the tools around them.");
    expect(html).toContain(statusLine);
    expect(html).toContain(`${employer.period}`);
  });
});

describe("the Work disc successor", () => {
  test("the band pairs the commit figure with the disc", () => {
    const work = html.slice(html.indexOf('id="work"'), html.indexOf('id="oss"'));
    expect(work).toContain(workBand[0].figure!);
    expect(work).toContain('class="disc"');
    expect(work.indexOf(workBand[0].figure!)).toBeLessThan(
      work.indexOf('class="disc"'),
    );
    expect(css).toMatch(/\.work-band \{[^}]*display:\s*flex[^}]*flex-wrap:\s*wrap/);
  });

  test("the disc figure, label and stamp are real text, no role=img", () => {
    const work = html.slice(html.indexOf('id="work"'), html.indexOf('id="oss"'));
    expect(work).toContain(`<span class="disc-figure">${workBand[1].figure}</span>`);
    expect(work).toContain(`<span class="disc-label">${workBand[1].label}</span>`);
    expect(work).toContain(spineStamp("03")!);
    expect(work).toContain(`<span class="disc-stamp">${spineStamp("03")}</span>`);
    expect(work).not.toContain('role="img"');
    expect(css).toMatch(/\.disc \{[^}]*border-radius:\s*50%/);
    expect(css).toMatch(/\.disc \.disc-figure \{[^}]*color:\s*var\(--color-signal\)/);
    expect(css).not.toContain("seal-zero");
    expect(css).not.toContain("zero-seal");
  });

  test("both band captions ship in the DOM, swapped by width", () => {
    expect(workBand[0].label).toContain("commits · ");
    expect(workBand[0].labelLong).toContain("commits recovered · ");
    expect(html).toContain(`class="work-caption">${workBand[0].label}</span>`);
    expect(html).toContain(`class="work-caption-long">${workBand[0].labelLong}</span>`);
    expect(css).toMatch(/\.work-caption-long \{[^}]*display:\s*none/);
    expect(css).toMatch(/@media \(min-width: 700px\)[\s\S]*?\.work-caption \{[^}]*display:\s*none/);
    expect(css).toMatch(/@media \(min-width: 700px\)[\s\S]*?\.work-caption-long \{[^}]*display:\s*block/);
  });
});

describe("chapter placement on the field", () => {
  test("Open Source stacks the lifetime figure, then the counters, then streaks", () => {
    expect(css).toMatch(/\.lifetime-block \{[^}]*text-align:\s*end/);
    expect(css).toMatch(/@media \(max-width: 699px\)[\s\S]*?\.lifetime-block \{[^}]*text-align:\s*start/);
    const ossSection = html.slice(
      html.indexOf('id="oss"'),
      html.indexOf('id="method"'),
    );
    // The lifetime npm figure stays singular; the 30-day figure is gone.
    expect(ossSection.match(/class="count-up lifetime-figure"/g) ?? []).toHaveLength(1);
    expect(ossSection.indexOf('class="lifetime-block"')).toBeLessThan(
      ossSection.indexOf('class="counters-strip"'),
    );
    expect(ossSection.indexOf('class="counters-strip"')).toBeLessThan(
      ossSection.indexOf('class="streaks"'),
    );
  });

  test("Approach puts prose first, then facts, spec list and readouts", () => {
    const method = html.slice(html.indexOf('id="method"'), html.indexOf('id="contact"'));
    expect(method.indexOf('class="method-prose"')).toBeLessThan(method.indexOf('class="facts-line"'));
    expect(method.indexOf('class="facts-line"')).toBeLessThan(method.indexOf('class="spec-list"'));
    expect(method.indexOf('class="spec-list"')).toBeLessThan(method.indexOf('class="readouts"'));
    expect(css).toMatch(/\.spec-list \{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\) minmax\(0,\s*2fr\)/);
  });

  test("Contact asks and mails full-width; the next step follows the email", () => {
    const contact = html.slice(html.indexOf('id="contact"'), html.indexOf('<footer class="site-footer">'));
    expect(contact).not.toContain('class="next"');
    expect(contact).toMatch(/<p class="contact-next-step">The address opens a message in your mail app\.<\/p>/);
    expect(css).toMatch(/\.email-link \{[^}]*overflow-wrap:\s*anywhere/);
  });

  test("the narrow field keeps headlines readable and the indent at zero", () => {
    expect(css).toMatch(/@media \(max-width: 699px\)[\s\S]*?\.consequence,\s*\.consequence-lede \{[^}]*max-width:\s*none/);
    expect(css).toMatch(/@media \(max-width: 699px\)[\s\S]*?\.chapter \{[^}]*padding-inline:\s*var\(--space-16\)/);
    expect(css).toMatch(/@media \(max-width: 699px\)[\s\S]*?\.index-list \{[^}]*columns:\s*1/);
  });
});

describe("one-time motion", () => {
  test("the cold read arms at 0.35, reveals on any sliver, and always lands", () => {
    const src = read("src/components/LedgerPage.tsx");
    expect(src).toContain('classList.add("is-armed")');
    expect(src).toContain('classList.add("is-shown")');
    expect(src).toContain("observer.disconnect()");
    expect(src).toContain("prefers-reduced-motion: reduce");
    expect(src).toMatch(/threshold:\s*0[^}]*rootMargin:\s*"-10% 0px -10% 0px"/s);
    expect(src).toContain("setTimeout(show, 1500)");
    expect(src).toContain("0.95 * window.innerHeight");
    expect(css).toMatch(/\.cold-read\.is-armed \{[^}]*opacity:\s*0\.35/);
    expect(css).toMatch(/\.cold-read\.is-armed \{[^}]*transform:\s*translateY\(24px\) scale\(1\.03\)[^}]*transition:[^}]*var\(--motion-infall\)/);
    expect(css).toMatch(/\.cold-read\.is-armed\.is-shown \{[^}]*opacity:\s*1[^}]*transform:\s*none/);
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.cold-read\.is-armed \{[^}]*opacity:\s*1[^}]*transform:\s*none/);
    // Never fully invisible while armed: no opacity-0 armed state exists.
    expect(css).not.toMatch(/\.cold-read\.is-armed \{[^}]*opacity:\s*0(?![\d.])/);
    // The prerendered DOM bakes `is-armed`; with scripting off the noscript
    // override keeps the beat in the static document.
    expect(indexHtml).toContain(".cold-read.is-armed{opacity:1!important;transform:none!important}");
  });

  // W5b repair: the armed scale(1.03) on full-bleed chapters pushed
  // their boxes past the viewport at every width (scrollWidth >
  // innerWidth); the settle is translateY only now.
  test("chapters settle once with the infall token, never per-frame loops", () => {
    expect(css).toMatch(/\.chapter\.is-armed \{[^}]*transform:\s*translateY\(24px\)[^}]*transition:\s*transform var\(--motion-infall\)/);
    expect(css).not.toMatch(/\.chapter\.is-armed \{[^}]*scale\(/);
    expect(css).toMatch(/\.chapter\.is-armed\.is-settled \{[^}]*transform:\s*none/);
    expect(css).not.toMatch(/@keyframes/);
  });
});

describe("the space law", () => {
  test("DESIGN.md declares one scale and the proximity rules", () => {
    const design = read("DESIGN.md");
    expect(design).toContain("### Space law");
    expect(design).toMatch(/4 \/ 8 \/ 12 \/ 16 \/ 24 \/ 32 \/ 48 \/ 64 \/ 96 \/ 128 \//);
    expect(design).toContain("orbital block padding");
  });

  test("chapter and group spacing comes from tokens", () => {
    expect(css).toMatch(/\.chapter \{[^}]*padding-block:\s*var\(--orbit-2\)/);
    expect(css).toMatch(/\.chapter-head \{[^}]*margin-block-end:\s*var\(--space-48\)/);
    expect(css).toMatch(/\.featured-row \{[^}]*padding-block:\s*var\(--space-24\)/);
    expect(css).toMatch(/\.stream \{[^}]*gap:\s*var\(--space-48\)/);
    expect(css).toMatch(/\.email-link \{[^}]*margin-block-start:\s*var\(--space-32\)/);
  });
});

describe("work placement", () => {
  test("Work's head holds outcome, lede, then the figure pair", () => {
    const work = html.slice(html.indexOf('id="work"'), html.indexOf('id="oss"'));
    expect(work).toContain('class="consequence"');
    expect(work).toContain('class="work-band"');
    expect(work.indexOf('class="chapter-head"')).toBeLessThan(work.indexOf('class="consequence"'));
    expect(css).toMatch(/\.consequence \{[^}]*max-width:\s*62%/);
  });

  test("Open Source sets the lifetime figure end-aligned above the streaks", () => {
    expect(css).toMatch(/\.lifetime-figure \{[^}]*font-size:\s*var\(--text-figure\)/);
    expect(css).toMatch(/\.lifetime-block \{[^}]*text-align:\s*end/);
  });

  test("Approach spreads its three readouts on one baseline", () => {
    expect(css).toMatch(/\.readouts \{[^}]*display:\s*flex[^}]*flex-wrap:\s*wrap/);
    expect(css).toMatch(/\.credentials-list a \{[^}]*min-height:\s*44px/);
  });

  test("the phone band stacks and the dock is opaque", () => {
    expect(css).toMatch(/\.phone-dock \{[^}]*background-color:\s*var\(--color-ground\)[^}]*border-block-start:\s*1px solid var\(--color-rule-strong\)/);
    expect(css).toMatch(/\.work-band \{[^}]*flex-wrap:\s*wrap/);
    expect(css).toMatch(/\.disc \.disc-label \{[^}]*text-align:\s*center|\.disc \{[^}]*text-align:\s*center/);
  });
});

describe("the clear rail and readable notes", () => {
  test("the hero fills the viewport without losing the fold", () => {
    expect(css).toMatch(/\.hero-stage \{[^}]*min-height:\s*100svh/);
    expect(css).toMatch(/\.hero-plate \{[^}]*background-color:\s*var\(--plate\)/);
    const tokens = read("src/styles/tokens.css");
    expect(tokens).toContain("--plate: rgb(0 0 0 / 0.85)");
  });

  test("notes read as blocks in flow at every width", () => {
    expect(css).toMatch(/\.coverage-footnote \{[^}]*font-family:\s*var\(--font-data\)/);
    expect(css).not.toMatch(/\.coverage-footnote \{[^}]*display:\s*none/);
    expect(css).not.toMatch(/\.debris-coordinate \{[^}]*display:\s*none/);
  });
});

describe("the restored rail and band pair", () => {
  test("the rail sits on the content axis with 44px targets", () => {
    expect(css).toMatch(/\.site-rail \{[^}]*inset-inline-start:\s*0[^}]*width:\s*11rem/);
    expect(css).toMatch(/\.rail-link \{[^}]*min-height:\s*44px/);
    expect(css).toMatch(/@media \(min-width: 1100px\)[\s\S]*?main,\s*\.site-footer \{[^}]*margin-inline-start:\s*11rem/);
  });

  test("the figure and disc are a pair in the band", () => {
    expect(css).toMatch(/\.work-band \{[^}]*align-items:\s*center[^}]*gap:\s*var\(--space-48\)/);
    expect(css).toMatch(/\.disc \{[^}]*width:\s*13rem[^}]*height:\s*13rem/);
  });

  test("captions stay with the figure at every width", () => {
    expect(css).toMatch(/\.work-caption \{[^}]*display:\s*block/);
    expect(css).toMatch(/\.work-figure \{[^}]*font-size:\s*var\(--text-figure\)/);
  });
});

describe("the breathing band", () => {
  test("the desktop band gives the disc room inside the field", () => {
    expect(css).toMatch(/\.disc \{[^}]*width:\s*13rem[^}]*height:\s*13rem[^}]*padding:\s*var\(--space-24\)/);
    expect(css).toMatch(/\.work-band \{[^}]*gap:\s*var\(--space-48\)/);
  });

  test("the Work margin renders short and long forms together", () => {
    expect(coordinates.work.margin).toBe("Xentra · 2023 – 2026");
    expect(coordinates.work.marginLong).toBe("Xentra · MAR 2023 – MAY 2026");
    expect(html).toContain(`class="debris-sub">Xentra · 2023 – 2026 · Xentra · MAR 2023 – MAY 2026</p>`);
  });

  test("the phone dock has an end-of-document reserve", () => {
    expect(css).toMatch(/@media \(max-width: 699px\)[\s\S]*?\.site-footer \{[^}]*padding-block-end:\s*calc\(var\(--space-64\) \+ env\(safe-area-inset-bottom, 0px\)\)/);
  });
});

describe("the held navigation", () => {
  test("the rail is fixed clear of the chapters and anchors land clear", () => {
    expect(css).toMatch(/\.site-rail \{[^}]*position:\s*fixed[^}]*z-index:\s*50/);
    expect(css).toMatch(/\.site-rail \{[^}]*background-color:\s*var\(--color-ground\)/);
    expect(css).toMatch(/\.chapter \{[^}]*scroll-margin-block-start:\s*var\(--space-64\)/);
    const tokens = read("src/styles/tokens.css");
    expect(tokens).not.toContain("--nav-height");
  });

  test("both navigations hold 44px targets and the dock names its chapter", () => {
    expect(css).toMatch(/\.rail-link \{[^}]*min-height:\s*44px/);
    expect(css).toMatch(/\.dock-link \{[^}]*min-height:\s*44px/);
    expect(css).toMatch(/\.phone-dock \{[^}]*padding-block-end:\s*env\(safe-area-inset-bottom, 0px\)/);
    const dock = html.match(/<nav class="phone-dock"[\s\S]*?<\/nav>/)?.[0] ?? "";
    for (const [id, num, label] of [
      ["work", "01", "Work"], ["oss", "02", "Open Source"],
      ["method", "03", "Approach"], ["contact", "04", "Contact"],
    ]) {
      expect(dock).toContain(`href="#${id}"`);
      expect(dock).toContain(`aria-label="${num} — ${label}"`);
      // Visible NN + label targets, never dots-only.
      expect(dock).toContain(`<span aria-hidden="true">${num}</span>`);
    }
    expect(dock).toContain("Method");
  });
});

describe("the phone dock", () => {
  // W5b repair: the dock gained a "00 Top" -> #horizon return link
  // (the rail brand is hidden on phone), and no item is current at
  // the horizon, so the count is 5 hrefs and 0 aria-current.
  test("one fixed dock carries 00 top plus 01-04 with no active item at the horizon", () => {
    expect(html.match(/<nav class="phone-dock" aria-label="Chapters, phone">/g) ?? []).toHaveLength(1);
    const dock = html.match(/<nav class="phone-dock"[\s\S]*?<\/nav>/)?.[0] ?? "";
    expect(dock.match(/href="#[a-z]+"/g) ?? []).toHaveLength(5);
    expect(dock).toContain('href="#horizon"');
    expect(dock.match(/aria-current="true"/g) ?? []).toHaveLength(0);
    for (const [id, num] of [
      ["work", "01"], ["oss", "02"],
      ["method", "03"], ["contact", "04"],
    ]) {
      expect(dock).toContain(`href="#${id}"`);
      expect(dock).toContain(`<span aria-hidden="true">${num}</span>`);
    }
    expect(css).toMatch(/\.phone-dock \{[^}]*display:\s*none/);
    expect(css).toMatch(/@media \(max-width: 699px\)[\s\S]*?\.phone-dock \{[^}]*display:\s*block/);
    expect(css).toMatch(/\.phone-dock \{[^}]*inset-inline:\s*0[^}]*inset-block-end:\s*0/);
    expect(css).toMatch(/\.dock-link \{[^}]*min-height:\s*44px[^}]*transition:\s*color var\(--motion-hover\)/);
    expect(css).toMatch(/\.phone-dock \.dock-links \{[^}]*display:\s*flex/);
  });
});

describe("the stripped floor", () => {
  test("index.html preloads the one Archivo cut and carries no theme law", () => {
    expect(indexHtml).not.toContain("data-theme");
    expect(indexHtml).toContain('<meta name="theme-color" content="#000000" />');
    expect(indexHtml.match(/rel="preload"/g) ?? []).toHaveLength(1);
    expect(indexHtml).toContain('href="/fonts/archivo-latin-var.woff2"');
    expect(indexHtml).not.toContain('href="/fonts/newsreader-latin-var.woff2"');
    expect(indexHtml).not.toContain('href="/fonts/libre-bodoni-latin-var.woff2"');
    expect(indexHtml).toContain('as="font"');
    expect(indexHtml).toContain("crossorigin");
    expect(indexHtml).toContain("<title>Nathaniel Nikolai Ladero — AI Forward Engineer</title>");
  });

  test("tokens carry the committed Event Horizon palette, space scale and motion", () => {
    const tokens = read("src/styles/tokens.css");
    for (const [name, hex] of Object.entries({
      ground: "#000000", ink: "#F2EFE9", "ink-muted": "#B8B2A7",
      signal: "#FFB37A", "on-signal": "#000000", measure: "#7FB8E8",
      "photon-bright": "#FFD9B0", rule: "#59595F", "rule-strong": "#6B6B72",
    })) {
      expect(tokens).toContain(`--color-${name}: ${hex}`);
    }
    expect(tokens).not.toContain("--color-selection");
    expect(tokens).not.toContain("--color-witness");
    expect(tokens).toContain("@theme static");
    for (const step of [0, 4, 8, 12, 16, 24, 32, 48, 64, 96, 128, 192]) {
      expect(tokens).toContain(`--space-${step}:`);
    }
    expect(tokens).toContain("--motion-infall: 480ms cubic-bezier(0.22, 1, 0.36, 1)");
    expect(tokens).toContain("--motion-hover: 180ms ease-out");
    expect(tokens).not.toContain("--motion-quick");
    expect(tokens).not.toContain("--motion-base");
    expect(tokens).not.toContain("--radius-none");
    expect(tokens).not.toMatch(/color-scheme\s*:/);
    // Radius law lives in the components: 0 default, disc/dot 50%, heat 2px.
    expect(css).toMatch(/\.disc \{[^}]*border-radius:\s*50%/);
    expect(css).toMatch(/\.rail-link::before \{[^}]*border-radius:\s*50%/);
    expect(css).toMatch(/\.heat-cell \{[^}]*border-radius:\s*2px/);
  });

  test("the base ground reads tokens; focus and selection carry the dual ring", () => {
    const base = read("src/styles/base.css");
    expect(base).toContain("background-color: var(--color-ground)");
    expect(base).toContain("font-family: var(--font-text)");
    expect(base).toContain(":focus-visible");
    expect(base).toMatch(/box-shadow:\s*0 0 0 5px var\(--color-photon-bright\),\s*0 0 0 7px #000000/);
    expect(base).toMatch(/@media \(forced-colors: active\)[\s\S]*?outline:\s*3px solid Highlight/);
    expect(base).toContain("::selection");
    expect(base).toMatch(/::selection \{[^}]*color-mix\(in srgb, var\(--color-signal\) 28%/);
    expect(base).toMatch(/::selection \{[^}]*color:\s*var\(--color-photon-bright\)/);
  });

  test("display, text and data fonts ship with their licences", () => {
    const dir = resolve(root, "public/fonts");
    const faces = [
      "archivo-latin-var.woff2",
      "source-serif-4-latin-var.woff2",
      "jetbrains-mono-latin-var.woff2",
    ];
    for (const face of faces) {
      const file = readFileSync(resolve(dir, face));
      expect(file.subarray(0, 4).toString("ascii"), face).toBe("wOF2");
      expect(file.length, face).toBeGreaterThan(1000);
    }
    for (const licence of [
      "OFL-Archivo.txt",
      "OFL-SourceSerif4.txt",
      "OFL-JetBrainsMono.txt",
    ]) {
      expect(readFileSync(resolve(dir, licence), "utf8")).toContain(
        "SIL Open Font License",
      );
    }
    // The retired faces and licences are gone, not carried alongside.
    for (const gone of [
      "libre-bodoni-latin-var.woff2",
      "newsreader-latin-var.woff2",
      "ibm-plex-mono-400-latin.woff2",
      "OFL-Libre-Bodoni.txt",
      "OFL-Newsreader.txt",
      "OFL-IBM-Plex-Mono.txt",
    ]) {
      expect(existsSync(resolve(dir, gone)), gone).toBe(false);
    }
    expect(existsSync(resolve(root, "public/horizon-a-desktop.mp4"))).toBe(false);
    expect(existsSync(resolve(root, "src/lib/blackhole/renderer.ts"))).toBe(true);
    expect(existsSync(resolve(root, "src/lib/blackhole/shaders.ts"))).toBe(true);
    expect(existsSync(resolve(root, "src/components/HorizonVideo.tsx"))).toBe(true);
  });

  test("the hero is still-first with one responsive poster; the video is opt-in", () => {
    expect(html.match(/class="horizon-media horizon-still"/g) ?? []).toHaveLength(1);
    expect(html).toContain('src="/horizon-poster-desktop.webp"');
    expect(html).toContain("/horizon-poster-phone.webp 1080w");
    expect(html).toContain('sizes="100vw"');
    expect(html).toContain('width="2560" height="1440"');
    expect(html).not.toContain('width="1080" height="1920"');
    expect(html.match(/loading="eager"/g) ?? []).toHaveLength(1);
    // React hoists the matching image preload, so one still emits two marks.
    expect(html.match(/<img[^>]*fetchPriority="high"/g) ?? []).toHaveLength(1);
    expect(html.match(/fetchPriority="high"/g) ?? []).toHaveLength(2);
    expect(html).toContain("<video");
    expect(html).toContain("/horizon-desktop.webm");
    expect(html).toContain("/horizon-desktop.mp4");
    expect(html).not.toContain("/horizon-phone.webm");
    expect(html).not.toContain("/horizon-phone.mp4");
    expect(html.match(/preload="none"/g) ?? []).toHaveLength(1);
    expect(html.match(/<video[^>]*tabindex="-1"/g) ?? []).toHaveLength(1);
    const posterAlts = [...html.matchAll(/horizon-still[^>]*alt="([^"]*)"/g)].map(
      (match) => match[1],
    );
    expect(posterAlts).toHaveLength(1);
    expect(posterAlts[0]).not.toBe("");
    expect(html).not.toMatch(/<video[^>]*\bposter=/);
    const media = read("src/components/HorizonVideo.tsx");
    expect(html).not.toMatch(/<video[^>]*\bautoPlay\b/);
    expect(media).toContain("active.pause()");
    for (const token of [
      "(pointer: fine)", "(min-width: 1100px)",
      "(prefers-reduced-motion: no-preference)", "saveData",
      "IntersectionObserver", "document.hidden",
    ]) {
      expect(media).toContain(token);
    }
    expect(css).toMatch(/\.horizon-media \{[^}]*position:\s*absolute[^}]*inset:\s*0/);
    expect(css).toMatch(/\.horizon-video \{[^}]*opacity:\s*0[^}]*transition:\s*opacity var\(--motion-infall\)/);
    expect(css).toMatch(/\.horizon-video\.is-playing \{[^}]*opacity:\s*1/);
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.horizon-video \{[^}]*display:\s*none/);
    for (const asset of [
      "horizon-desktop.webm", "horizon-desktop.mp4",
      "horizon-poster-desktop.webp", "horizon-poster-phone.webp",
    ]) {
      expect(existsSync(resolve(root, `public/${asset}`))).toBe(true);
    }
  });

  test("unknown paths get a real not-found page, not a homepage copy", () => {
    const notFound = read("dist/404.html");
    expect(notFound).toContain("<title>Not found");
    expect(notFound).toContain("Page not found");
    expect(notFound).toContain('<a href="/">Return to the record</a>');
    expect(notFound).not.toContain('class="lab-nav"');
    expect(notFound).not.toContain('rel="canonical"');
    const ico = readFileSync(resolve(root, "public/favicon.ico"));
    expect([ico[0], ico[1], ico[2], ico[3]]).toEqual([0, 0, 1, 0]);
    expect(ico.readUInt16LE(4)).toBeGreaterThan(0);
    expect(existsSync(resolve(root, "dist/favicon.ico"))).toBe(true);
    expect(indexHtml).toContain('href="/favicon.ico"');
  });

  test("the hero has a plate stage and one stacked name block", () => {
    expect(html).toContain('class="hero-stage"');
    expect(html).toContain('class="hero-plate"');
    expect(html).toContain('class="cold-beat"');
    expect(html).toContain("Event horizon / portfolio / 2026");
    for (const line of coldRead) expect(html).toContain(line);
    expect(html.match(/class="name-line"/g) ?? []).toHaveLength(2);
    expect(html).toContain('<span class="name-line">Nathaniel</span>');
    expect(html).toContain('<span class="name-line">Ladero</span>');
    expect(html).not.toContain('class="name-first"');
    expect(html).not.toContain('class="name-last"');
    expect(html).not.toContain("Nathaniel Nikolai</span>");
    // W5b repair: 62ch (at body size) was far narrower than the
    // display name at --text-display, wrapping it mid-word above
    // the hero; the plate now sizes to the name line capped by the
    // gutter pair.
    expect(css).toMatch(/\.hero-plate \{[^}]*inset-inline-start:\s*var\(--gutter\)[^}]*max-width:\s*min\(70rem/);
    expect(css).toMatch(/\.hero-name \.name-line \{[^}]*display:\s*block/);
    expect(css).not.toMatch(/\.name-last/);
    expect(css).toMatch(/\.debris-data \{[^}]*font-family:\s*var\(--font-data\)/);
  });

  test("only the hero display shortens; the legal name stays everywhere else", () => {
    expect(name).toBe("Nathaniel Nikolai Ladero");
    expect(displayName).toBe("Nathaniel Ladero");
    expect(indexHtml).toContain("<title>Nathaniel Nikolai Ladero — AI Forward Engineer</title>");
    for (const meta of [
      'property="og:title" content="Nathaniel Nikolai Ladero',
      'name="twitter:title" content="Nathaniel Nikolai Ladero',
      'property="og:image:alt" content="Event-horizon card for Nathaniel Nikolai Ladero',
      'name="twitter:image:alt" content="Event-horizon card for Nathaniel Nikolai Ladero',
    ]) {
      expect(indexHtml).toContain(meta);
    }
    expect(indexHtml).not.toContain("Deep Field Ledger");
    expect(indexHtml).not.toContain("Bodoni");
    const ld = JSON.parse(indexHtml.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1] ?? "{}");
    expect(ld.name).toBe("Nathaniel Nikolai Ladero");
    expect(ld.email).toMatch(/^mailto:/);
    expect(html).toContain(`mailto:${CONTACT_EMAIL}`);
    const src = read("src/components/LedgerPage.tsx");
    expect(src).toMatch(/document\.title =\s*`\$\{name\}/);
  });

  test("nothing rotates; there is no runtime field loop", () => {
    const sources = [
      "src/components/LedgerPage.tsx",
      "src/components/Instruments.tsx",
      "src/styles/base.css",
      "src/styles/horizon.css",
      "src/styles/chapters.css",
      "src/styles/tokens.css",
    ];
    expect(css.match(/@keyframes/g) ?? []).toHaveLength(0);
    expect(css).not.toContain("240s");
    expect(css).not.toContain("witness");
    for (const source of sources) {
      const text = read(source);
      expect(text, source).not.toMatch(/data-reveal|data-motion/);
    }
    expect(existsSync(resolve(root, "src/components/PointField.tsx"))).toBe(false);
    expect(existsSync(resolve(root, "src/components/WitnessMark.tsx"))).toBe(false);
    expect(existsSync(resolve(root, "src/content/field.ts"))).toBe(false);
    expect(html).not.toContain("witness");
  });

  test("the proof rows survive as stream data, not ornament", () => {
    // Every proof figure renders as real text: stream stamps + disc.
    for (const row of proofRows) {
      expect(html).toContain(row.figure);
    }
    expect(html).toContain(`<span class="disc-figure">${workBand[1].figure}</span>`);
    expect(html).toContain(`<span class="disc-label">${workBand[1].label}</span>`);
    expect(html).not.toContain('class="witness ');
    expect(css).not.toContain("--color-witness");
  });
});

describe("the lead's pixel-pass residuals", () => {
  test("index rows keep the inline separator in the main text", () => {
    expect(html).toContain(` · ${indexRows[0]!.claim}`);
    expect(css).toMatch(/\.index-row \.index-meta \{[^}]*white-space:\s*nowrap/);
  });

  test("the stacked Work headline fills the field on phone", () => {
    expect(css).toMatch(/@media \(max-width: 699px\)[\s\S]*?\.consequence,\s*\.consequence-lede \{[^}]*max-width:\s*none/);
  });

  test("package values stay on one line at every width", () => {
    expect(css).toMatch(/\.streak \.pval \{[^}]*white-space:\s*nowrap/);
  });

  test("the Open Source margin keeps the measured date whole and names the coverage gap", () => {
    expect(coordinates.oss.date).toBe(probe.measuredAt);
    expect(coordinates.oss.margin).toContain(`measured ${probe.measuredAt.replace(/-/g, "‑")}`);
    expect(coordinates.oss.margin).not.toContain(probe.measuredAt);
    expect(coordinates.oss.margin).toContain(
      `${probe.publishedRepos} published, ${featuredRows.length + indexRows.length} shown`,
    );
    expect(coordinates.oss.margin).not.toContain(
      `${probe.publishedRepos} public`,
    );
    // The coordinate line and the bake-date stamp still print the raw values.
    expect(html).toContain(probe.measuredAt);
    expect(html).toContain(signal.snapshotDate);
  });

  test("the phone hero plate keeps the field gutter on its edges", () => {
    expect(css).toMatch(/@media \(max-width: 699px\)[\s\S]*?\.hero-plate \{[^}]*inset-inline:\s*var\(--space-16\)[^}]*max-width:\s*none/);
  });
});

describe("the lead's hand-pass tablet faults", () => {
  test("tablet grids can shrink instead of overflowing", () => {
    expect(css).toMatch(/\.streak \{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\) minmax\(0,\s*2fr\) auto/);
    expect(css).toMatch(/\.spec-list \{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\) minmax\(0,\s*2fr\)/);
    expect(css).toMatch(/\.work-band \{[^}]*flex-wrap:\s*wrap/);
  });

  test("coordinate lines are single derived strings, dated only where sourced", () => {
    expect(html.match(/class="debris-coordinate"/g) ?? []).toHaveLength(4);
    const dated = ORDER.filter((id) => coordinates[id].date !== "");
    expect(dated).toEqual(["work", "oss"]);
    for (const id of ORDER) {
      if (coordinates[id].date) continue;
      const at = html.indexOf(`id="${id}"`);
      const next = html.indexOf('<section id="', at + 8);
      const section = html.slice(at, next === -1 ? undefined : next);
      const line = section.match(/<p class="debris-coordinate">([\s\S]*?)<\/p>/)?.[1] ?? "";
      expect(line.replace(/<[^>]+>/g, "")).not.toMatch(/ \/$/);
    }
  });

  test("the phone debris stack runs full-width inside the plate", () => {
    expect(css).toMatch(/@media \(max-width: 699px\)[\s\S]*?\.hero-plate \{[^}]*inset-inline:\s*var\(--space-16\)/);
    expect(css).toMatch(/\.debris-stack \{[^}]*display:\s*grid/);
    expect(css).toMatch(/\.hero-name \{[^}]*font-stretch:\s*125%/);
  });
});
