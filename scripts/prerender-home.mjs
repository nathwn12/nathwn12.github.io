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
    <link rel="preload" href="/fonts/libre-bodoni-latin-var.woff2" as="font" type="font/woff2" crossorigin />
    <link rel="preload" href="/fonts/newsreader-latin-var.woff2" as="font" type="font/woff2" crossorigin />
    <link rel="preload" href="/fonts/ibm-plex-mono-400-latin.woff2" as="font" type="font/woff2" crossorigin />
    <style>
      @font-face { font-family: "Libre Bodoni"; font-style: normal; font-weight: 400 700; font-display: swap; src: url("/fonts/libre-bodoni-latin-var.woff2") format("woff2"); }
      @font-face { font-family: "Newsreader"; font-style: normal; font-weight: 400 700; font-display: swap; src: url("/fonts/newsreader-latin-var.woff2") format("woff2"); }
      @font-face { font-family: "IBM Plex Mono"; font-style: normal; font-weight: 400; font-display: swap; src: url("/fonts/ibm-plex-mono-400-latin.woff2") format("woff2"); }
      :root { --color-ground: #000000; --color-ink: #E9E6E1; --color-ink-muted: #9A968E; --color-signal: #C68E74; }
      *, *::before, *::after { box-sizing: border-box; }
      html, body { margin: 0; background-color: var(--color-ground); color: var(--color-ink); }
      body { font-family: "Newsreader", Georgia, serif; font-size: 1.0625rem; line-height: 1.6; min-height: 100vh; display: grid; place-items: center; padding: 3vw; }
      .not-found { max-width: 56ch; }
      .data { font-family: "IBM Plex Mono", ui-monospace, monospace; font-size: 0.75rem; line-height: 1.45; letter-spacing: 0.06em; text-transform: uppercase; }
      .eyebrow { color: var(--color-signal); margin: 0 0 1rem; }
      h1 { font-family: "Libre Bodoni", Georgia, serif; font-size: clamp(2.875rem, 3.1vw, 4.5rem); line-height: 0.92; letter-spacing: -0.01em; font-weight: 400; margin: 0 0 1.5rem; }
      .lede { color: var(--color-ink-muted); margin: 0 0 2rem; }
      a { color: var(--color-signal); text-decoration-thickness: 1px; text-underline-offset: 0.2em; }
      a:hover { text-decoration-color: var(--color-ink); }
      :focus-visible { outline: 2px solid var(--color-signal); outline-offset: 3px; }
    </style>
  </head>
  <body>
    <main class="not-found">
      <p class="eyebrow data">404 / Not found</p>
      <h1>Page not found</h1>
      <p class="lede">This address is not part of the record. The page may have moved, or the address may be mistyped.</p>
      <p><a href="/">Return to the record</a></p>
    </main>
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
