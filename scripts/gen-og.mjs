import sharp from "sharp";
import { readFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";

const root = process.cwd();
const read = (rel) => readFileSync(join(root, rel), "utf8");
const { chromium } = createRequire(join(root, "package.json"))("playwright");

const FILENAME = "og-image-2026-12-28-dither.png";

// Light "Paper Mono" tokens: skinplate plate, inkplate ink, dimlight soft, linelight hairline.
const PAPER = "#EFDCD6";
const INK = "#221619";
const SOFT = "#6C4146";
const LINE = "#C9ADA8";
const DEEPRED = "#A81E3A";
const VOID = "#0E0A0B";
const CREAM = "#F3E3E0";
const PLATE_LINE = "#46343B";

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:"Source Serif 4";font-style:normal;font-weight:200 900;src:url("http://og.local/fonts/source-serif-4-latin-var.woff2") format("woff2")}
@font-face{font-family:"JetBrains Mono";font-style:normal;font-weight:100 800;src:url("http://og.local/fonts/jetbrains-mono-latin-var.woff2") format("woff2")}
*{margin:0;padding:0;box-sizing:border-box;border-radius:0}
html,body{width:1200px;height:630px;background:${PAPER};color:${INK};overflow:hidden}
.card{width:1200px;height:630px;display:flex;flex-direction:column;background:${PAPER};font-family:"Source Serif 4",Georgia,serif}
.mono{font-family:"JetBrains Mono",monospace;text-transform:uppercase;letter-spacing:.12em}
.topbar{display:flex;align-items:center;gap:26px;height:46px;padding:0 30px;border-bottom:1px solid ${LINE};font-family:"JetBrains Mono",monospace;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:${INK};white-space:nowrap}
.brand{font-weight:700;margin-right:14px}
.brand span{color:${DEEPRED}}
.topbar .loc{margin-left:auto;color:${SOFT}}
.main{flex:1;display:grid;grid-template-columns:minmax(0,7fr) minmax(0,5fr);grid-template-rows:minmax(0,1fr);min-height:0}
.copy{display:flex;flex-direction:column;padding:20px 30px 16px 30px;min-width:0;min-height:0;overflow:hidden}
.kicker{display:flex;gap:20px;font-family:"JetBrains Mono",monospace;font-size:10.5px;letter-spacing:.12em;text-transform:uppercase;color:${SOFT}}
.name{margin-top:14px;font-size:62px;line-height:.95;letter-spacing:-.015em;font-weight:640}
.name em{font-style:italic;font-weight:560}
.lede{margin-top:12px;font-size:24px;line-height:1.22;letter-spacing:-.005em;max-width:26ch}
.body{margin-top:10px;font-size:14px;line-height:1.45;color:${INK};max-width:58ch}
.cells{display:grid;grid-template-columns:1.05fr 1fr 1.35fr;gap:0;margin-top:auto;border-top:1px solid ${LINE};padding-top:12px}
.cells > div{padding-right:14px}
.cells .k{display:block;font-family:"JetBrains Mono",monospace;font-size:9.5px;letter-spacing:.14em;text-transform:uppercase;color:${SOFT};margin-bottom:4px}
.cells .v{font-size:14.5px;line-height:1.3}
.foot{display:flex;justify-content:space-between;margin-top:14px;padding-top:10px;border-top:1px solid ${LINE};font-family:"JetBrains Mono",monospace;font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:${SOFT}}
.plate{display:flex;flex-direction:column;border-left:1px solid ${LINE};background:${VOID};color:${CREAM};min-width:0}
.plate canvas{display:block;width:100%;flex:1;min-height:0;image-rendering:pixelated}
.plate-bar{display:flex;align-items:center;gap:10px;padding:10px 14px;border-top:1px solid ${PLATE_LINE};font-family:"JetBrains Mono",monospace;font-size:10px;letter-spacing:.13em;text-transform:uppercase;color:${CREAM}}
</style></head><body><div class="card">
<header class="topbar">
  <span class="brand">NL <span>/ 2026</span></span>
  <span>01 Work</span><span>02 Open Source</span><span>03 Approach</span><span>04 Contact</span>
  <span class="loc">Hagonoy, Bulacan — PH · Remote</span>
</header>
<div class="main">
  <div class="copy">
    <p class="kicker"><span>Portfolio / Record</span><span>Mar 2023 — May 2026</span><span>Fig. 01</span></p>
    <h1 class="name">Nathaniel Nikolai<br><em>Ladero</em></h1>
    <p class="lede">Agentic systems that hold up in the real world.</p>
    <p class="body">AI Forward Engineer — MCP servers for browser and desktop agents. 85,000+ npm downloads across 13 packages; production C#/.NET backend, 2023–2026.</p>
    <div class="cells">
      <div><span class="k">Role</span><span class="v">AI Forward Engineer</span></div>
      <div><span class="k">Base</span><span class="v">Philippines · Remote</span></div>
      <div><span class="k">Status</span><span class="v">Open to AI/forward-deployed roles.</span></div>
    </div>
    <div class="foot"><span>Scroll — the record</span><span>01 Work ↓</span></div>
  </div>
  <figure class="plate">
    <canvas id="dither" width="160" height="186"></canvas>
    <figcaption class="plate-bar">Fig. 01 — Live dither · move your pointer</figcaption>
  </figure>
</div>
</div>
<script>
(function () {
  var canvas = document.getElementById("dither");
  var ctx = canvas.getContext("2d");
  var BAYER = [0,8,2,10, 12,4,14,6, 3,11,1,9, 15,7,13,5];
  var PERM = new Uint8Array(512);
  var seed = 0x9e3779b9;
  function rand() {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  (function seedPerm() {
    var p = new Uint8Array(256);
    for (var i = 0; i < 256; i++) p[i] = i;
    for (var j = 255; j > 0; j--) {
      var k = Math.floor(rand() * (j + 1));
      var tmp = p[j]; p[j] = p[k]; p[k] = tmp;
    }
    for (var n = 0; n < 512; n++) PERM[n] = p[n & 255];
  })();
  function lattice(ix, iy) { return PERM[(PERM[ix & 255] + iy) & 255] / 255; }
  function noise2(x, y, period) {
    var ix = Math.floor(x), iy = Math.floor(y);
    var fx = x - ix, fy = y - iy;
    var sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    var x0 = ((ix % period) + period) % period, x1 = (x0 + 1) % period;
    var y0 = ((iy % period) + period) % period, y1 = (y0 + 1) % period;
    var a = lattice(x0, y0), b = lattice(x1, y0);
    var c = lattice(x0, y1), d = lattice(x1, y1);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  }
  function fbm(x, y) {
    return noise2(x, y, 6) * 0.55 + noise2(x * 2.1 + 13.7, y * 2.1 + 7.3, 12) * 0.3
      + noise2(x * 4.3 + 31.1, y * 4.3 + 17.9, 24) * 0.15;
  }
  var TEX_SIZE = 256;
  var TEX = new Float32Array(TEX_SIZE * TEX_SIZE);
  var WARP = new Float32Array(TEX_SIZE * TEX_SIZE);
  for (var y = 0; y < TEX_SIZE; y++) {
    for (var x = 0; x < TEX_SIZE; x++) {
      var nx = x / TEX_SIZE * 6, ny = y / TEX_SIZE * 6;
      var i = y * TEX_SIZE + x;
      TEX[i] = fbm(nx, ny);
      WARP[i] = noise2(nx * 0.6 + 40.2, ny * 0.6 + 11.4, 6);
    }
  }
  var W = canvas.width, H = canvas.height;
  var img = ctx.createImageData(W, H);
  var d = img.data;
  var t = 1.2;
  var ox = Math.cos(t * 0.45) * 42, oy = Math.sin(t * 0.45) * 42;
  var onR = 243, onG = 227, onB = 224;
  var offR = 14, offG = 10, offB = 11;
  for (var y = 0; y < H; y++) {
    var ty0 = Math.floor(y / H * TEX_SIZE + oy);
    var ty = ((ty0 % TEX_SIZE) + TEX_SIZE) % TEX_SIZE;
    for (var x = 0; x < W; x++) {
      var tx0 = Math.floor(x / W * TEX_SIZE + ox);
      var tx = ((tx0 % TEX_SIZE) + TEX_SIZE) % TEX_SIZE;
      var warp = WARP[ty * TEX_SIZE + tx] - 0.5;
      var sx = tx + Math.round(warp * 30);
      sx = ((sx % TEX_SIZE) + TEX_SIZE) % TEX_SIZE;
      var v = TEX[ty * TEX_SIZE + sx];
      var th = (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16;
      var on = v > th;
      var i = (y * W + x) * 4;
      d[i] = on ? onR : offR; d[i + 1] = on ? onG : offG; d[i + 2] = on ? onB : offB; d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
})();
</script></body></html>`;

const outFile = join(root, "public", FILENAME);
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
    } else {
      await route.fulfill({ status: 200, body: html, contentType: "text/html" });
    }
  });
  await page.goto("http://og.local/", { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(150);
  await page.screenshot({ path: outFile });
} finally {
  await browser.close();
}

const meta = await sharp(outFile).metadata();
if (meta.width !== 1200 || meta.height !== 630) {
  throw new Error(`gen-og: rendered ${meta.width}x${meta.height}, expected 1200x630`);
}
console.log(`OK: wrote ${resolve(outFile)} (${meta.width}x${meta.height})`);
