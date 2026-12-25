import { chromium } from "playwright";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

function notFoundPage() {
  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Not found — Nathaniel Nikolai Ladero</title>
    <meta name="robots" content="noindex, follow" />
    <meta name="description" content="Page not found on nathwn12.github.io. Return to the record." />
    <link rel="icon" type="image/svg+xml" href="/icon.svg" />
    <link rel="icon" type="image/x-icon" href="/favicon.ico" sizes="any" />
    <link rel="preload" href="/fonts/archivo-latin-var.woff2" as="font" type="font/woff2" crossorigin />
    <style>
      @font-face { font-family: "Archivo"; font-style: normal; font-weight: 100 900; font-stretch: 62% 125%; font-display: swap; src: url("/fonts/archivo-latin-var.woff2") format("woff2"); }
      @font-face { font-family: "Source Serif 4"; font-style: normal; font-weight: 200 900; font-display: swap; src: url("/fonts/source-serif-4-latin-var.woff2") format("woff2"); }
      @font-face { font-family: "JetBrains Mono"; font-style: normal; font-weight: 100 800; font-display: swap; src: url("/fonts/jetbrains-mono-latin-var.woff2") format("woff2"); }
      :root { --ground: #0E0A0B; --ink: #F3E3E0; --muted: #B99FA3; --accent: #F9726E; --rule: #B37874; }
      *, *::before, *::after { box-sizing: border-box; }
      html, body { margin: 0; background-color: var(--ground); color: var(--ink); }
      body { font-family: "Source Serif 4", Georgia, serif; font-size: 1.0625rem; line-height: 1.65; min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2rem; padding: 4vw; background-image: radial-gradient(circle, #B99FA3 1px, transparent 1px), radial-gradient(circle, #B99FA3 1px, transparent 1px), radial-gradient(circle, #B99FA3 1px, transparent 1px), radial-gradient(circle, #B99FA3 1px, transparent 1px), radial-gradient(circle, #B99FA3 1px, transparent 1px); background-size: 220px 220px, 340px 340px, 280px 280px, 180px 180px, 420px 420px; background-position: 12% 18%, 78% 32%, 34% 76%, 88% 84%, 6% 58%; opacity: 1; }
      .card { width: min(34rem, 100%); border: 1px solid var(--rule); border-block-start: 4px solid var(--accent); border-radius: 16px; padding: 1.5rem; background-color: var(--ground); }
      @media (min-width: 700px) { .card { aspect-ratio: 1.586; display: flex; flex-direction: column; } }
      .card-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 1rem; }
      .data { font-family: "JetBrains Mono", ui-monospace, monospace; font-size: 0.75rem; line-height: 1.45; letter-spacing: 0.08em; text-transform: uppercase; }
      .eyebrow { color: var(--accent); }
      .chip { width: 44px; height: 32px; border: 1px solid var(--accent); border-radius: 6px; flex: none; }
      .ring { display: block; margin: 1rem 0; }
      .ring .halo { fill: none; stroke: var(--accent); stroke-width: 2; }
      .ring .core { fill: none; stroke: var(--ink); stroke-width: 1; }
      h1 { font-family: "Archivo", "Helvetica Neue", Arial, sans-serif; font-stretch: 125%; font-size: clamp(2rem, 6vw, 3.5rem); line-height: 0.95; font-weight: 800; text-transform: uppercase; margin: 0 0 1rem; }
      .lede { color: var(--muted); margin: 0 0 1.5rem; }
      .card a { color: var(--accent); text-decoration-thickness: 1px; text-underline-offset: 0.2em; }
      .card a:hover { color: var(--ink); }
      :focus-visible { outline: 3px solid var(--accent); outline-offset: 3px; }
      footer { color: var(--muted); text-align: center; }
    </style>
  </head>
  <body>
    <main class="card">
      <div class="card-top">
        <p class="eyebrow data">404 / Not found</p>
        <span class="chip" aria-hidden="true"></span>
      </div>
      <svg class="ring" width="72" height="72" viewBox="0 0 72 72" aria-hidden="true" focusable="false">
        <circle class="halo" cx="36" cy="36" r="28" />
        <circle class="core" cx="36" cy="36" r="17" />
        <circle cx="36" cy="36" r="4" fill="#F9726E" />
      </svg>
      <h1>Page not found</h1>
      <p class="lede">This address is not part of the record. The page may have moved, or the address may be mistyped.</p>
      <p><a href="/">Return to the record</a></p>
    </main>
    <footer class="data">Nathaniel Nikolai Ladero — event horizon</footer>
  </body>
</html>
`;
}

const root = process.cwd();
const dist = path.join(root, "dist");
const file = path.join(dist, "index.html");
const source = await readFile(file, "utf8");

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.route("http://prerender.local/**", async (route) => {
    const name = new URL(route.request().url()).pathname.slice(1);
    const type = name.endsWith(".js")
      ? "text/javascript"
      : name.endsWith(".css")
        ? "text/css"
        : name.endsWith(".woff2")
          ? "font/woff2"
          : "text/html";
    try {
      await route.fulfill({
        status: 200,
        body: await readFile(path.join(dist, name)),
        contentType: type,
      });
    } catch {
      await route.fulfill({ status: 404, body: "no" });
    }
  });
  await page.goto("http://prerender.local/index.html", { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  const dom = await page.evaluate(() => {
    const clone = document.documentElement.cloneNode(true);
    const root = clone.querySelector("#root");
    const rendered = document.querySelector("#root");
    if (root && rendered) root.innerHTML = rendered.innerHTML;
    return `<!DOCTYPE html>\n${clone.outerHTML}`;
  });
  await writeFile(file, `${dom}\n`);
  await writeFile(path.join(dist, "404.html"), notFoundPage());
  console.log("OK: prerendered dist/index.html and dist/404.html");
} finally {
  await browser.close();
}
