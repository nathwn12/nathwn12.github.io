#!/usr/bin/env node
import { copyFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const src = resolve(root, "index.html");
const dest = resolve(root, "dist", "index.html");

if (!existsSync(src)) {
  throw new Error("finalize-v2-home: root index.html missing");
}
if (!existsSync(resolve(root, "dist"))) {
  throw new Error("finalize-v2-home: dist missing; run vite build and the prerenders first");
}
copyFileSync(src, dest);
console.log("OK: finalized dist/index.html as the static V2 homepage");
