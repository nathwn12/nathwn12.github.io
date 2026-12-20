import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

// Manual brand-surface generator (W4): the sitemap has exactly one URL —
// the canonical root — and stays out of the build chain like gen-og and
// gen-favicon. lastmod is the run date (UTC), so a regen is always a
// deliberate, reviewed step: `node scripts/gen-sitemap.mjs`.
const root = process.cwd();
const outFile = join(root, "public", "sitemap.xml");
const loc = "https://nathwn12.github.io/";
const lastmod = new Date().toISOString().slice(0, 10);

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${loc}</loc>
    <lastmod>${lastmod}</lastmod>
  </url>
</urlset>
`;

mkdirSync(dirname(outFile), { recursive: true });
writeFileSync(outFile, xml, "utf8");

const check = readFileSync(outFile, "utf8");
if (!check.includes(`<loc>${loc}</loc>`) || !check.includes(`<lastmod>${lastmod}</lastmod>`)) {
  throw new Error("gen-sitemap: written sitemap does not match the generated loc/lastmod");
}
console.log(`OK: wrote ${resolve(outFile)} (${loc}, lastmod ${lastmod})`);
