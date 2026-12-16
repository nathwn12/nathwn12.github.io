import sharp from "sharp";
import { readFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";

const root = process.cwd();
const read = (rel) => readFileSync(join(root, rel), "utf8");
const { chromium } = createRequire(join(root, "package.json"))("playwright");

const tokens = read("src/styles/tokens.css");
function token(name) {
  const match = tokens.match(
    new RegExp(`--color-${name}\\s*:\\s*(#[0-9a-fA-F]+)\\b`),
  );
  if (!match) throw new Error(`gen-og: missing --color-${name}`);
  return match[1];
}

const lawName = read("DESIGN.md").match(/^name:\s*(.+)$/m)?.[1]?.trim();
if (!lawName) throw new Error("gen-og: DESIGN.md has no name");

function stringConst(rel, key) {
  const match = read(rel).match(
    new RegExp(`export const ${key}\\s*=\\s*"([^"]+)"`),
  );
  if (!match) throw new Error(`gen-og: ${rel} has no string ${key}`);
  return match[1];
}
const name = stringConst("src/content/ledger.ts", "name");
const provenance = stringConst("src/content/experience.ts", "provenance");
const escape = (value) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const ground = token("ground");
const ink = token("ink");
const inkMuted = token("ink-muted");
const signal = token("signal");

const SKY = "/horizon-poster-desktop.webp";

// Event Horizon card (W4): the ground token is the design, not a
// fallback behind the poster. The recorded poster sits right-of-centre
// over pure black; all type sits on the solid ground at left, with one
// photon rule under the eyebrow. Faces are the shipped variable files
// (Archivo wdth axis for the expanded display instance, JetBrains Mono
// variable covering 400/600) — paths match src/styles/fonts.css.
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:"Archivo";font-style:normal;font-weight:100 900;font-stretch:62% 125%;src:url("http://og.local/fonts/archivo-latin-var.woff2") format("woff2")}
@font-face{font-family:"JetBrains Mono";font-style:normal;font-weight:100 800;src:url("http://og.local/fonts/jetbrains-mono-latin-var.woff2") format("woff2")}
*{margin:0;box-sizing:border-box}
html,body{width:1200px;height:630px;background:${ground};color:${ink}}
.card{position:relative;width:1200px;height:630px;overflow:hidden;background:${ground}}
.sky{position:absolute;inset:0;background:url("${SKY}") no-repeat;background-size:auto 118%;background-position:84% 52%}
.type{position:absolute;inset:0;padding:56px 64px;display:flex;flex-direction:column}
.eyebrow{font-family:"JetBrains Mono",monospace;font-size:17px;letter-spacing:.08em;text-transform:uppercase;color:${signal}}
.rule{width:72px;height:2px;background:${signal};margin-top:20px}
h1{font-family:"Archivo",sans-serif;font-stretch:125%;font-size:60px;font-weight:850;line-height:.95;letter-spacing:-.01em;text-transform:uppercase;margin-top:26px;color:${ink};white-space:nowrap}
.foot{font-family:"JetBrains Mono",monospace;font-size:15px;line-height:1.45;color:${inkMuted};margin-top:auto;max-width:640px}
</style></head><body><div class="card">
<div class="sky"></div>
<div class="type">
<div class="eyebrow">${escape(lawName)} / 2026</div>
<div class="rule"></div>
<h1>${escape(name)}</h1>
<div class="foot">${escape(provenance)}<br>nathwn12.github.io</div>
</div>
</div></body></html>`;

const filename = `og-image-2026-11-22-singularity.png`;
const outFile = join(root, "public", filename);
mkdirSync(dirname(outFile), { recursive: true });

const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1200, height: 630 },
    deviceScaleFactor: 1,
  });
  await page.route("http://og.local/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.startsWith("/fonts/")) {
      await route.fulfill({
        status: 200,
        body: readFileSync(join(root, "public", path)),
        contentType: "font/woff2",
      });
    } else if (path === SKY) {
      await route.fulfill({
        status: 200,
        body: readFileSync(join(root, "public", SKY)),
        contentType: "image/webp",
      });
    } else {
      await route.fulfill({ status: 200, body: html, contentType: "text/html" });
    }
  });
  await page.goto("http://og.local/", { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: outFile });
} finally {
  await browser.close();
}

const meta = await sharp(outFile).metadata();
if (meta.width !== 1200 || meta.height !== 630) {
  throw new Error(`gen-og: rendered ${meta.width}x${meta.height}, expected 1200x630`);
}
console.log(`OK: wrote ${resolve(outFile)} (${meta.width}x${meta.height})`);
