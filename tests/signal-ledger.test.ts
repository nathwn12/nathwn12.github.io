// @vitest-environment jsdom
/**
 * The fatal-failure gate: a figure reaches the page only through a committed
 * ledger row whose status still permits display. Fixtures here are planted;
 * no live service and no hand-copied snapshot figure is a test input.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";
import LedgerPage, { CoordTail } from "../src/components/LedgerPage";
import { coordinates } from "../src/content/coordinates";
import { signal } from "../src/content/signal";
import {
  displayStatus,
  figureOfRow,
  rowById,
  type LedgerRow,
} from "../src/lib/signal-ledger";
import { downloadSnapshotFreshness } from "../src/lib/npm-downloads";
import {
  buildLedger,
  ledgerText,
  loadSources,
  newestBucket,
  reconcileMonth,
  structuralStatus,
  root,
} from "../scripts/gen-signal-ledger.mjs";

const now = new Date("2026-11-13T00:00:00Z");
const row = (over = {}): LedgerRow => ({
  id: "fixture.metric",
  label: "a fixture metric",
  sourceFile: "src/content/fixture.json",
  sourceField: "value",
  sourceUrl: null,
  sourceCommand: "node scripts/fixture.mjs",
  sourceDate: "2026-11-01",
  period: null,
  status: "fresh",
  value: 10,
  rendered: "10",
  ...over,
});

const snapshot = {
  source: "npm",
  period: "all daily data",
  snapshotDate: "2026-11-28",
  total: 150,
  packages: [
    {
      name: "a",
      created: "2024-01-01",
      through: "2026-11-28",
      downloads: 100,
      daily: [{ day: "2026-11-28", downloads: 100 }],
    },
    {
      name: "b",
      created: "2024-01-01",
      through: "2026-11-28",
      downloads: 50,
      daily: [{ day: "2026-11-28", downloads: 50 }],
    },
  ],
};
const stats = {
  source: "fixture",
  generatedAt: "2026-11-28T00:00:00Z",
  snapshotDate: "2026-11-28",
  npmMonth: 150,
  npmAllTime: 150,
  packages: [
    { name: "a", month: 100, allTime: 100 },
    { name: "b", month: 50, allTime: 50 },
  ],
  github: { contributions: 0, commits: 0, pullRequests: 0, calendarRange: ["2026-11-28", "2026-11-28"] },
  activity: [],
};

describe("the display gate", () => {
  test("a fresh row past the freshness floor renders unavailable, not its number", () => {
    const fresh = row({ sourceDate: "2026-11-09" });
    expect(displayStatus(fresh, now)).toBe("fresh");
    expect(figureOfRow(fresh, now)).toBe("10");
    const stale = row({ sourceDate: "2026-11-01" });
    expect(displayStatus(stale, new Date("2026-11-13T00:00:00Z"))).toBe("stale");
    expect(figureOfRow(stale, new Date("2026-11-13T00:00:00Z"))).toBe("unavailable");
    expect(figureOfRow(row({ status: "unavailable" }), now)).toBe("unavailable");
  });
});

describe("divergence is null, never a smaller figure", () => {
  test("an all-time figure one above the committed total rejects the month", () => {
    expect(reconcileMonth(stats, snapshot, ["a", "b"])).toBe(150);
    expect(reconcileMonth({ ...stats, npmAllTime: stats.npmAllTime + 1 }, snapshot, ["a", "b"])).toBeNull();
  });

  test("a daily sum that disagrees with the month rejects the month", () => {
    const divergent = {
      ...snapshot,
      packages: snapshot.packages.map((item, index) =>
        index === 0
          ? { ...item, daily: [{ day: item.daily[0].day, downloads: item.daily[0].downloads - 1 }] }
          : item,
      ),
    };
    expect(reconcileMonth(stats, divergent, ["a", "b"])).toBeNull();
  });
});

describe("unavailable coverage", () => {
  test("a daily series whose last day is not the snapshot date is unavailable", () => {
    const short = {
      ...snapshot,
      packages: snapshot.packages.map((item, index) =>
        index === 0
          ? { ...item, daily: [{ day: "2026-11-27", downloads: 100 }] }
          : item,
      ),
    };
    expect(structuralStatus(short)).toBe("unavailable");
    expect(newestBucket(short).status).toBe("unavailable");
    expect(downloadSnapshotFreshness(short, new Date("2026-11-29T00:00:00Z"), ["a", "b"])).toEqual({
      status: "unavailable",
      ageDays: null,
    });
  });

  test("the committed snapshot itself is not unavailable", () => {
    const committed = loadSources().downloads;
    expect(structuralStatus(committed)).not.toBe("unavailable");
    const lifetime = rowById("npm.lifetime");
    expect(lifetime).toBeDefined();
    expect(displayStatus(lifetime)).not.toBe("unavailable");
  });
});

describe("the newest npm bucket", () => {
  test("a zero bucket is still counted", () => {
    const zero = {
      ...snapshot,
      packages: snapshot.packages.map((item) => ({
        ...item,
        daily: [{ day: "2026-11-28", downloads: 0 }],
      })),
    };
    expect(newestBucket(zero)).toEqual({ day: "2026-11-28", value: 0, status: "provisional" });
  });

  test("a backfilled newest day is counted once, not added to the old newest", () => {
    const backfill = {
      ...snapshot,
      packages: snapshot.packages.map((item) => ({
        ...item,
        daily: [...item.daily, { day: "2026-11-29", downloads: 5 }],
      })),
    };
    expect(newestBucket(backfill)).toEqual({ day: "2026-11-29", value: 10, status: "provisional" });
  });

  test("a duplicate entry for the newest day makes the bucket unavailable", () => {
    const duplicate = {
      ...snapshot,
      packages: snapshot.packages.map((item, index) =>
        index === 0
          ? { ...item, daily: [...item.daily, { day: "2026-11-28", downloads: 7 }] }
          : item,
      ),
    };
    expect(newestBucket(duplicate).status).toBe("unavailable");
  });
});

describe("the generated artifact", () => {
  test("regeneration is byte-identical, so --check can fail on drift", () => {
    const committed = readFileSync(resolve(root, "src", "content", "signal-ledger.json"), "utf8");
    expect(ledgerText(buildLedger(loadSources()))).toBe(committed);
    const ledger = JSON.parse(committed);
    for (const item of ledger.rows) {
      expect(item.id).toBeTruthy();
      expect(item.sourceFile).toBeTruthy();
      expect(item.sourceField).toBeTruthy();
      expect(Boolean(item.sourceUrl || item.sourceCommand)).toBe(true);
      expect(item.status).toMatch(/^(fresh|stale|unavailable|provisional)$/);
      expect(typeof item.rendered).toBe("string");
    }
    expect(new Set(ledger.rows.map((item) => item.id)).size).toBe(ledger.rows.length);
  });

  test("every displayed npm figure has one canonical row", () => {
    const committed = JSON.parse(
      readFileSync(resolve(root, "src", "content", "signal-ledger.json"), "utf8"),
    );
    const downloads = loadSources().downloads;
    for (const item of downloads.packages) {
      const ledgerRow = committed.rows.find((entry) => entry.id === `npm.package.${item.name}`);
      expect(ledgerRow).toBeDefined();
      expect(ledgerRow.value).toBe(item.downloads);
      expect(ledgerRow.sourceFile).toBe("src/content/npm-downloads.json");
      expect(ledgerRow.sourceField).toContain(item.name);
    }
  });
});

describe("an undated chapter head", () => {
  test("the coordinate tail keeps its value and drops the date node and separator", () => {
    const undated = renderToStaticMarkup(
      createElement(CoordTail, { coord: { ...coordinates.oss, date: "" } }),
    );
    expect(undated).toContain('class="coord-value"');
    expect(undated).not.toContain("coord-date");
    expect(undated.replace(/<[^>]*>/g, "")).toBe(` / ${coordinates.oss.value}`);
    const dated = renderToStaticMarkup(createElement(CoordTail, { coord: coordinates.oss }));
    expect(dated).toContain('class="coord-date"');
  });
});

describe("provisional coverage stays inside the stamp", () => {
  test("the label and its dated time are one text block, not a sibling", () => {
    const page = renderToStaticMarkup(createElement(LedgerPage));
    expect(page).not.toContain('class="provisional-note"');
    const stamp = page.match(/<div class="stamp">[\s\S]*?<\/div>/)?.[0] ?? "";
    expect(stamp).toContain("provisional newest bucket");
    expect(stamp).toMatch(/<time dateTime="\d{4}-\d{2}-\d{2}">/i);
    expect(stamp).toContain(signal.stamp);
  });
});
