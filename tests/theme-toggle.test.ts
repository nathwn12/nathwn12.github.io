// @vitest-environment jsdom
/**
 * Theme toggle contract for the shipped static homepage (index.html):
 * a small topbar button cycles Auto -> Light -> Dark, persists an explicit
 * choice, and switches themes behind a retro Bayer dither-wipe. The OS
 * preference stays the default (Auto = no data-theme attribute) and a
 * storage failure must degrade visibly, never silently.
 *
 * The toggle script is extracted from index.html between markers and run
 * against a minimal DOM, so the test exercises the shipped code path.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, test } from "vitest";

const html = readFileSync(resolve(import.meta.dirname, "../index.html"), "utf8");
const nativeStorage = window.localStorage;

function themeScript(): string {
  const start = html.indexOf("/* theme-toggle:start */");
  const end = html.indexOf("/* theme-toggle:end */");
  if (start === -1 || end === -1 || end <= start) {
    throw new Error("theme-toggle: script markers missing in index.html");
  }
  return html.slice(start, end);
}

type RafQueue = { cbs: FrameRequestCallback[]; nextId: number };

function loadTheme(opts: { stored?: string; reduced?: boolean; storageThrows?: boolean } = {}) {
  document.documentElement.removeAttribute("data-theme");
  document.body.innerHTML = `
    <button id="theme-toggle" type="button"><span>Theme · </span><span id="theme-label">Auto</span></button>
    <canvas id="theme-wipe" aria-hidden="true"></canvas>`;

  const deny = () => { throw new Error("denied"); };
  const storage = opts.storageThrows
    ? { getItem: deny, setItem: deny, removeItem: deny }
    : nativeStorage;
  Object.defineProperty(window, "localStorage", { configurable: true, value: storage });
  if (opts.stored && !opts.storageThrows) nativeStorage.setItem("nl-theme", opts.stored);

  window.matchMedia = ((query: string) => ({
    matches: Boolean(opts.reduced) && query.includes("prefers-reduced-motion"),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    onchange: null,
    dispatchEvent: () => false,
  })) as typeof window.matchMedia;

  const queue: RafQueue = { cbs: [], nextId: 1 };
  window.requestAnimationFrame = ((cb: FrameRequestCallback) => {
    queue.cbs.push(cb);
    return queue.nextId++;
  }) as typeof window.requestAnimationFrame;
  window.cancelAnimationFrame = (() => {}) as typeof window.cancelAnimationFrame;

  const wipe = document.getElementById("theme-wipe") as HTMLCanvasElement;
  wipe.getContext = (() =>
    ({ clearRect: () => {}, fillRect: () => {}, fillStyle: "" })) as unknown as HTMLCanvasElement["getContext"];

  new Function(themeScript())();

  const btn = document.getElementById("theme-toggle")!;
  const step = () => {
    let ts = 0;
    let guard = 0;
    while (queue.cbs.length && guard++ < 40) {
      ts += 60;
      const cbs = queue.cbs.splice(0);
      cbs.forEach((cb) => cb(ts));
    }
    return ts;
  };
  return { btn, step, queue };
}

afterEach(() => {
  Object.defineProperty(window, "localStorage", { configurable: true, value: nativeStorage });
  nativeStorage.removeItem("nl-theme");
});

describe("theme toggle (shipped static homepage)", () => {
  test("two-state button flips the effective theme and persists each choice", () => {
    const { btn, step } = loadTheme();
    // No stored choice: Auto applies silently (OS light in this harness),
    // the button shows the effective theme and never mentions Auto.
    expect(document.documentElement.dataset.theme).toBeUndefined();
    expect(btn.textContent).toContain("Light");
    expect(btn.textContent).not.toContain("Auto");

    btn.click();
    step();
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(window.localStorage.getItem("nl-theme")).toBe("dark");
    expect(btn.textContent).toContain("Dark");

    btn.click();
    step();
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(window.localStorage.getItem("nl-theme")).toBe("light");
    expect(btn.textContent).toContain("Light");
    expect(btn.textContent).not.toContain("Auto");
  });

  test("a stored choice applies on load without a click", () => {
    const { btn } = loadTheme({ stored: "dark" });
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(btn.textContent).toContain("Dark");
  });

  test("reduced-motion users get an instant flip with no animation frames queued", () => {
    const { btn, queue } = loadTheme({ reduced: true });
    btn.click();
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(queue.cbs.length).toBe(0);
  });

  test("storage failure still applies the theme and says so on the button", () => {
    const { btn, step } = loadTheme({ storageThrows: true });
    btn.click();
    step();
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(btn.textContent).toMatch(/not saved/i);
  });

  test("static contract: button, wipe canvas, explicit-choice CSS wins over the OS default", () => {
    expect(html).toContain('id="theme-toggle"');
    expect(html).toContain('id="theme-wipe"');
    expect(html).toContain(':root[data-theme="dark"]');
    expect(html).toContain(":root:not([data-theme])");
    expect(html).toContain("prefers-reduced-motion");
  });
});
