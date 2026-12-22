#!/usr/bin/env node
// Stamps the committed stats snapshots into the shipped static homepage.
// Sources: src/content/npm-downloads.json, open-source-stats.json,
// repos.probe.json (written by open-source-stats.mjs and probe-repos.mjs).
// Run after measuring, before tests. Idempotent; --check only verifies.
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const root = resolve(import.meta.dirname, "..");
const readJson = (rel) => JSON.parse(readFileSync(resolve(root, rel), "utf8"));

const fmt = (n) => n.toLocaleString("en-US");
const ONES = [
  "zero", "one", "two", "three", "four", "five", "six", "seven", "eight",
  "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen",
  "sixteen", "seventeen", "eighteen", "nineteen",
];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
function word(n) {
  if (!Number.isInteger(n) || n < 0 || n > 99) throw new Error(`stamp: no word for ${n}`);
  if (n < 20) return ONES[n];
  const t = Math.floor(n / 10);
  const rest = n % 10;
  return rest === 0 ? TENS[t] : `${TENS[t]}-${ONES[rest]}`;
}
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export function stampHtml(html) {
  const nd = readJson("src/content/npm-downloads.json");
  const oss = readJson("src/content/open-source-stats.json");
  const probe = readJson("src/content/repos.probe.json");

  const published = probe.publishedRepos;
  const ranked = [...nd.packages].sort(
    (a, b) => b.downloads - a.downloads || a.name.localeCompare(b.name),
  );
  const byName = new Map(nd.packages.map((p) => [p.name, p.downloads]));
  const dlOf = (name) => {
    const dl = byName.get(name);
    if (!Number.isSafeInteger(dl)) throw new Error(`stamp: no downloads snapshot for ${name}`);
    return dl;
  };

  let out = html;
  const rep = (label, re, make) => {
    if (!re.test(out)) throw new Error(`stamp: anchor not found: ${label}`);
    out = out.replace(re, make);
  };

  rep(
    "shelf prose counts",
    /\w+(?:-\w+)? public repositories\. \w+(?:-\w+)? npm packages\./,
    () => `${cap(word(published))} public repositories. ${cap(word(ranked.length))} npm packages.`,
  );
  rep(
    "oss coord",
    /<span>\d+ repos<br \/>Measured [\d-]+<\/span>/,
    () => `<span>${published} repos<br />Measured ${probe.measuredAt}</span>`,
  );
  rep("lifetime figure", /<p class="fig">[\d,]+<\/p>/, () => `<p class="fig">${fmt(nd.total)}</p>`);
  rep(
    "ranked-live count",
    /\d+ packages · ranked live/,
    () => `${ranked.length} packages · ranked live`,
  );
  rep(
    "measured stamp",
    /Measured [\d-]+<br \/>Newest day [\d-]+/,
    () => `Measured ${nd.snapshotDate}<br />Newest day ${nd.coverage.through}`,
  );

  const counter = (label, value) =>
    rep(
      `counter ${label}`,
      new RegExp(`<div><b>[\\d,]+</b><span class="mono">${label}</span></div>`),
      () => `<div><b>${fmt(value)}</b><span class="mono">${label}</span></div>`,
    );
  counter("Published repos", published);
  counter("Contributions", oss.github.contributions);
  counter("Commits", oss.github.commits);
  counter("NPM packages", ranked.length);

  const max = ranked[0]?.downloads ?? 0;
  const rows = ranked
    .map((p, i) => {
      const pct = p.downloads > 0 ? Math.max(1, Math.round((100 * p.downloads) / max)) : 0;
      const rank = String(i + 1).padStart(2, "0");
      return `        <tr><td class="rk">${rank}</td><td class="nm"><a href="https://www.npmjs.com/package/${p.name}">${p.name}</a></td><td class="bar-cell"><span class="bar" style="width:${pct}%" aria-hidden="true"></span></td><td class="val">${fmt(p.downloads)}</td></tr>`;
    })
    .join("\n");
  const eol = html.includes("\r\n") ? "\r\n" : "\n";
  const tbodyRe = /(<tbody>)\r?\n[\s\S]*?\r?\n([ \t]*<\/tbody>)/;
  if ((html.match(/<tbody>/g) ?? []).length !== 1) {
    throw new Error("stamp: expected exactly one downloads tbody");
  }
  const block = rows.split("\n").join(eol);
  rep("downloads tbody", tbodyRe, (_m, open, close) => `${open}${eol}${block}${eol}${close}`);

  const feat = (repo, text) =>
    rep(
      `featured ${repo}`,
      new RegExp(`(<h3>${repo}</h3>\\s*<p class="dl">)[^<]*(</p>)`),
      (_m, open, close) => `${open}${text}${close}`,
    );
  feat("puppet", `${fmt(dlOf("puppet-mcp"))} downloads`);
  feat("hand", `${fmt(dlOf("hand-mcp"))} downloads`);
  // oc-collections has no published npm version, so no downloads claim ships.
  feat("oc-collections", "single npm workspace");

  return out;
}

const isMain =
  Boolean(process.argv[1]) &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (isMain) {
  const page = resolve(root, "index.html");
  const html = readFileSync(page, "utf8");
  const stamped = stampHtml(html);
  if (process.argv.includes("--check")) {
    if (stamped !== html) {
      console.error("stamp: index.html stats drift from src/content snapshots; run node scripts/stamp-stats.mjs");
      process.exit(1);
    }
    console.log("stamp: index.html stats match the committed snapshots");
  } else if (stamped === html) {
    console.log("stamp: index.html already matches the committed snapshots");
  } else {
    writeFileSync(page, stamped);
    console.log("stamp: index.html stats updated from the committed snapshots");
  }
}
