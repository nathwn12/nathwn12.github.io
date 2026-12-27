#!/usr/bin/env node
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const root = resolve(import.meta.dirname, "..");
const readJson = (rel) => JSON.parse(readFileSync(resolve(root, rel), "utf8"));

const fmt = (n) => n.toLocaleString("en-US");

export function stampHtml(html) {
  const nd = readJson("src/content/npm-downloads.json");
  const oss = readJson("src/content/open-source-stats.json");
  const probe = readJson("src/content/repos.probe.json");
  const measuredDate = String(oss.generatedAt).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(measuredDate)) {
    throw new Error("stamp: open-source-stats.json generatedAt has no date");
  }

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
  const escapeRe = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  rep(
    "cold shelf counts",
    /<p>\d+ repos · \d+ npm packages · eyes and hands, focus intact\.<\/p>/,
    () => `<p>${published} repos · ${ranked.length} npm packages · eyes and hands, focus intact.</p>`,
  );
  rep(
    "oss coord",
    /<p class="coord mono"><span>\d+ repos<br \/>Measured [\d-]+<\/span><\/p>/,
    () => `<p class="coord mono"><span>${published} repos<br />Measured ${measuredDate}</span></p>`,
  );
  rep("lifetime figure", /<p class="fig">[\d,]+<\/p>/, () => `<p class="fig">${fmt(nd.total)}</p>`);
  rep(
    "ranked-live count",
    /\d+ packages · ranked live/,
    () => `${ranked.length} packages · ranked live`,
  );
  rep(
    "measured stamp",
    /<p class="stamp mono"><span>Measured [\d-]+<br \/>Dated snapshot<\/span><\/p>/,
    () => `<p class="stamp mono"><span>Measured ${measuredDate}<br />Dated snapshot</span></p>`,
  );
  rep(
    "last-30-days counter",
    /<div><b>[\d,]+<\/b><span class="mono">Last 30 days \(to [\d-]+\)<\/span><\/div>/,
    () => `<div><b>${fmt(oss.npmMonth)}</b><span class="mono">Last 30 days (to ${measuredDate})</span></div>`,
  );

  const counter = (label, value) =>
    rep(
      `counter ${label}`,
      new RegExp(`<div><b>[\\d,]+</b><span class="mono">${escapeRe(label)}</span></div>`),
      () => `<div><b>${fmt(value)}</b><span class="mono">${label}</span></div>`,
    );
  counter("Published repos", published);
  counter("NPM packages · Sep 2026→", ranked.length);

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
      new RegExp(`(<h3>${escapeRe(repo)}</h3>\\s*<p class="dl">)[^<]*(</p>)`),
      (_m, open, close) => `${open}${text}${close}`,
    );
  feat("hand", `${fmt(dlOf("hand-mcp"))} ↓`);
  feat("gladius", `${fmt(dlOf("gladius-mcp"))} ↓`);
  feat("puppet", `${fmt(dlOf("puppet-mcp"))} ↓`);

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
