/**
 * User-side rendering budget for the shipped static homepage:
 * - below-fold sections use content-visibility so the browser skips their
 *   layout/paint until scrolled near;
 * - the hero dither samples a precomputed tileable noise texture (built
 *   once per load) instead of evaluating fbm per pixel per frame, and
 *   draws at a capped 30fps;
 * - the theme wipe caps its cell grid so a 4K screen cannot allocate a
 *   full-screen threshold array at high resolution.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, test } from "vitest";

const html = readFileSync(resolve(import.meta.dirname, "../index.html"), "utf8");

describe("user-side rendering budget (static homepage)", () => {
  test("below-fold sections defer offscreen rendering", () => {
    expect(html).toContain("content-visibility:auto");
    expect(html).toContain("contain-intrinsic-size");
  });

  test("hero dither samples a precomputed texture instead of per-pixel fbm", () => {
    expect(html).toContain("function buildTexture");
    const frameStart = html.indexOf("function frame(t)");
    const frameEnd = html.indexOf("putImageData", frameStart);
    expect(frameStart).toBeGreaterThan(-1);
    expect(frameEnd).toBeGreaterThan(frameStart);
    const frameBody = html.slice(frameStart, frameEnd);
    expect(frameBody).not.toContain("fbm(");
    expect(frameBody).toContain("TEX[");
  });

  test("hero draw loop is capped at ~30fps", () => {
    expect(html).toMatch(/lastDraw[\s\S]{0,200}33/);
  });

  test("second-pass finish: skip link and balanced wraps (no grain overlay)", () => {
    expect(html).not.toContain("--grain");
    expect(html).toContain('class="skip"');
    expect(html).toContain("text-wrap:balance");
  });

  test("plate aspect is CSS-locked so resize cannot self-stretch the hero", () => {
    expect(html).toMatch(/\.plate canvas \{[^}]*aspect-ratio/);
  });

  test("cold-review fixes: centered theme button, single scroll offset, compact mobile brand", () => {
    expect(html).toMatch(/\.theme-btn \{[^}]*align-items:center/);
    expect(html).not.toMatch(/section\.module \{[^}]*scroll-margin/);
    expect(html).toContain('class="yr"');
    expect(html).toContain(".yr { display:none; }");
  });

  test("theme wipe cell grid is capped regardless of screen size", () => {
    expect(html).toContain("220");
    expect(html).toMatch(/Math\.ceil\(innerWidth \/ CELL\)/);
  });
});
