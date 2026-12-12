import { chromium } from "playwright";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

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
  await writeFile(path.join(dist, "404.html"), `${dom}\n`);
  console.log("OK: prerendered dist/index.html and dist/404.html");
} finally {
  await browser.close();
}
