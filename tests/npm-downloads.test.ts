import { describe, expect, test } from "vitest";
import {
  buildDateWindows,
  collectDownloads,
  fetchNpmThrough,
  fetchPackageDaily,
  fetchPackageDownloads,
  isCanonicalDate,
  NPM_ENDPOINTS,
  NPM_PACKAGES,
  validatePackageNames,
} from "../scripts/npm-downloads.mjs";
import {
  assertSnapshotsAgree,
  fetchPackageMonth,
  reconcileNpm,
} from "../scripts/open-source-stats.mjs";
import expectedPackages from "../src/content/npm-packages.json";
import snapshot from "../src/content/npm-downloads.json";
import { downloadSnapshotFreshness } from "../src/lib/npm-downloads";
import { monthFigure } from "../src/lib/open-source-stats";
import statsSnapshot from "../src/content/open-source-stats.json";

const THROUGH = "2026-11-30";
const ANCHOR_NOW = new Date("2026-12-02T00:00:00Z");
const DAY_MS = 86_400_000;
const add = (date: string, days: number) =>
  new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS)
    .toISOString()
    .slice(0, 10);
const days = (end: string, count: number, value: (index: number) => number = () => 1) =>
  Array.from({ length: count }, (_, index) => ({
    day: add(end, index - count + 1),
    downloads: value(index),
  }));

/** All fetchers are fixtures: no test touches the live npm service. */
function fixtureFetcher({
  name = "oc-talk",
  created = "2024-01-01",
  anchorDay = THROUGH,
  anchorDownloads = 100,
  pointValue = () => 10,
  monthValue = 30,
  dailyValues = null as number[] | null,
  monthDates = null as [string, string] | null,
} = {}) {
  const requested: string[] = [];
  const fetcher = (async (input: string | URL | Request) => {
    const url = String(input);
    requested.push(url);
    if (url === NPM_ENDPOINTS.anchor) {
      return Response.json({ downloads: anchorDownloads, start: anchorDay, end: anchorDay });
    }
    if (url.startsWith("https://registry.npmjs.org/")) {
      return Response.json({
        name,
        maintainers: [{ name: "nathwn12" }],
        time: { created: `${created}T12:00:00Z` },
      });
    }
    const point = url.match(/\/downloads\/point\/([^/]+)\/([^/]+)$/);
    if (point) {
      if (point[1] === "last-month") {
        return Response.json({
          package: name,
          downloads: monthValue,
          start: monthDates?.[0] ?? add(THROUGH, -29),
          end: monthDates?.[1] ?? THROUGH,
        });
      }
      const [start, end] = point[1]!.split(":");
      return Response.json({
        package: name,
        start,
        end,
        downloads: pointValue(start!, end!),
      });
    }
    const range = url.match(/\/downloads\/range\/([^/]+)\/([^/]+)$/);
    if (range) {
      const [start, end] = range[1]!.split(":");
      const values = dailyValues ?? days(end!, 30, (index) => index + 1).map((d) => d.downloads);
      return Response.json({
        package: name,
        start,
        end,
        downloads: days(end!, values.length, (index) => values[index]!),
      });
    }
    throw new Error(`unexpected fixture URL: ${url}`);
  }) as unknown as typeof fetch;
  return { fetcher, requested };
}

describe("npm all-time download aggregation", () => {
  test("date windows are contiguous, inclusive, and never overlap", () => {
    const windows = buildDateWindows("2024-01-01", "2025-12-31");
    expect(windows).toEqual([
      { start: "2024-01-01", end: "2024-12-30" },
      { start: "2024-12-31", end: "2025-12-30" },
      { start: "2025-12-31", end: "2025-12-31" },
    ]);
    for (const [index, window] of windows.entries()) {
      const length =
        (Date.parse(`${window.end}T00:00:00Z`) -
          Date.parse(`${window.start}T00:00:00Z`)) /
          86_400_000 +
        1;
      expect(length).toBeLessThanOrEqual(365);
      if (index > 0) {
        expect(Date.parse(`${window.start}T00:00:00Z`)).toBe(
          Date.parse(`${windows[index - 1]!.end}T00:00:00Z`) + 86_400_000,
        );
      }
    }
  });

  test("the anchor comes from npm's last-day bucket, with no fixed lag", async () => {
    const { fetcher } = fixtureFetcher({ anchorDay: "2026-11-30", anchorDownloads: 53 });
    expect(await fetchNpmThrough(fetcher, ANCHOR_NOW)).toEqual({
      day: "2026-11-30",
      downloads: 53,
    });
    const measured = await collectDownloads({
      names: ["oc-talk"],
      now: new Date("2026-12-31T00:00:00Z"),
      fetcher,
    });
    expect(measured.snapshotDate).toBe("2026-11-30");
    expect(measured.coverage.through).toBe("2026-11-30");
    expect(new Date(measured.coverage.asOf).toISOString()).toBe("2026-12-31T00:00:00.000Z");
    expect(fetcher === fetch).toBe(false);
  });

  test("non-canonical dates and a future anchor are rejected", async () => {
    expect(isCanonicalDate("2026-02-30")).toBe(false);
    expect(isCanonicalDate("2026-11-30")).toBe(true);
    expect(() => buildDateWindows("2026-02-30", "2026-03-02")).toThrow(/invalid npm date/i);
    expect(() => buildDateWindows("2026-03-02", "2026-02-30")).toThrow(/invalid/i);
    await expect(
      fetchNpmThrough(fixtureFetcher({ anchorDay: "2026-02-30" }).fetcher, ANCHOR_NOW),
    ).rejects.toThrow(/invalid/i);
    await expect(
      fetchNpmThrough(fixtureFetcher({ anchorDay: "2026-12-03" }).fetcher, ANCHOR_NOW),
    ).rejects.toThrow(/invalid/i);
    await expect(
      fetchNpmThrough(fixtureFetcher({ anchorDay: "2026-11-29", anchorDownloads: -1 }).fetcher, ANCHOR_NOW),
    ).rejects.toThrow(/invalid/i);
  });

  test("the package inventory has exact, unique names", () => {
    expect(NPM_PACKAGES).toEqual(expectedPackages);
    expect(new Set(NPM_PACKAGES).size).toBe(NPM_PACKAGES.length);
    expect(NPM_PACKAGES).toContain("oc-discord-rpc");
    expect(snapshot.packages.map((item) => item.name)).toEqual(expectedPackages);
    expect(() => validatePackageNames(["puppet-mcp", "puppet-mcp"])).toThrow(/duplicate/i);
    expect(() => validatePackageNames(["not a package"])).toThrow();
    expect(validatePackageNames(["puppet-mcp", "@nathwn12/janua"])).toEqual([
      "puppet-mcp",
      "@nathwn12/janua",
    ]);
  });

  test("adds exact non-overlapping npm windows for a scoped package", async () => {
    const { fetcher, requested } = fixtureFetcher({
      name: "@nathwn12/janua",
      created: "2024-01-01",
      pointValue: (start) => (start === "2024-01-01" ? 100 : 50),
    });
    const result = await fetchPackageDownloads(
      "@nathwn12/janua",
      "2024-12-31",
      fetcher,
    );
    expect(result).toEqual({
      name: "@nathwn12/janua",
      created: "2024-01-01",
      downloads: 150,
      through: "2024-12-31",
      firstBucket: "2024-01-01",
      lastBucket: "2024-12-31",
    });
    expect(requested).toHaveLength(3);
    expect(requested.some((url) => url.includes("%40nathwn12%2Fjanua"))).toBe(true);
  });

  test("a package older than 365 days is aggregated exactly once", async () => {
    const expected = new Map([
      ["2024-01-01", 100],
      ["2024-12-31", 50],
      ["2025-12-31", 7],
    ]);
    const { fetcher, requested } = fixtureFetcher({
      created: "2024-01-01",
      pointValue: (start) => expected.get(start)!,
    });
    const result = await fetchPackageDownloads("oc-talk", "2026-11-30", fetcher);
    const ranges = requested
      .filter((url) => url.includes("/downloads/point/"))
      .map((url) => url.match(/point\/([^/]+)\//)![1]);
    expect(ranges).toEqual([
      "2024-01-01:2024-12-30",
      "2024-12-31:2025-12-30",
      "2025-12-31:2026-11-30",
    ]);
    expect(new Set(ranges).size).toBe(ranges.length);
    expect(result.downloads).toBe(157);
    expect(result.firstBucket).toBe("2024-01-01");
    expect(result.lastBucket).toBe("2026-11-30");
  });

  test("a genuine zero in the newest bucket is counted once", async () => {
    const { fetcher, requested } = fixtureFetcher({
      created: "2025-11-30",
      pointValue: (start) => (start === "2026-11-30" ? 0 : 12),
      dailyValues: [...Array(29).fill(1), 0],
    });
    const result = await fetchPackageDownloads("oc-talk", THROUGH, fetcher);
    expect(result.downloads).toBe(12);
    expect(result.lastBucket).toBe(THROUGH);
    expect(requested.filter((url) => url.includes(`point/2026-11-30:${THROUGH}/`))).toHaveLength(1);
    const measured = await collectDownloads({ names: ["oc-talk"], now: ANCHOR_NOW, fetcher });
    expect(measured.total).toBe(12);
    expect(measured.packages[0]!.daily.at(-1)).toEqual({ day: THROUGH, downloads: 0 });
  });

  test("a package created on the newest day gets exactly one bucket", async () => {
    const { fetcher, requested } = fixtureFetcher({
      created: THROUGH,
      pointValue: () => 9,
    });
    const result = await fetchPackageDownloads("oc-talk", THROUGH, fetcher);
    expect(result).toMatchObject({
      created: THROUGH,
      firstBucket: THROUGH,
      lastBucket: THROUGH,
      downloads: 9,
    });
    expect(requested.filter((url) => url.includes("/downloads/point/"))).toHaveLength(1);
  });

  test("a backfilled newest bucket is included once on re-read", async () => {
    let newest = 0;
    const { fetcher, requested } = fixtureFetcher({
      created: "2026-11-01",
      pointValue: () => 20 + newest,
    });
    const first = await collectDownloads({ names: ["oc-talk"], now: ANCHOR_NOW, fetcher });
    const pointReads = requested.filter((url) => url.includes("/downloads/point/")).length;
    newest = 5;
    const second = await collectDownloads({ names: ["oc-talk"], now: ANCHOR_NOW, fetcher });
    expect(first.total).toBe(20);
    expect(second.total).toBe(25);
    expect(second.total - first.total).toBe(5);
    expect(second.packages[0]!.downloads).toBe(first.packages[0]!.downloads + 5);
    expect(requested.filter((url) => url.includes("/downloads/point/"))).toHaveLength(pointReads * 2);
  });

  test("rejects a partial or malformed window rather than reporting a total", async () => {
    const fetcher = async (input: string | URL | Request) => {
      const url = String(input);
      if (url.startsWith("https://registry.npmjs.org/")) {
        return Response.json({
          name: "puppet-mcp",
          maintainers: [{ name: "nathwn12" }],
          time: { created: "2024-01-01T00:00:00Z" },
        });
      }
      return Response.json({
        package: "puppet-mcp",
        start: "2024-01-01",
        end: "2024-12-29",
        downloads: 12,
      });
    };
    await expect(
      fetchPackageDownloads("puppet-mcp", "2024-12-31", fetcher as typeof fetch),
    ).rejects.toThrow(/range/i);
  });

  test("the 30-day range is accepted whole and a gap is rejected", async () => {
    const end = "2026-11-19";
    const start = "2026-10-21";
    const daysList = Array.from({ length: 30 }, (_, index) => ({
      day: add(start, index),
      downloads: index + 1,
    }));
    const fetcher = async () =>
      Response.json({
        package: "oc-talk",
        start,
        end,
        downloads: daysList,
      }) as unknown as typeof fetch;
    const result = await fetchPackageDaily("oc-talk", end, fetcher);
    expect(result.days).toHaveLength(30);
    expect(result.total).toBe(465);
    expect(result.days[0]!.day).toBe("2026-10-21");
    expect(result.days.at(-1)!.day).toBe("2026-11-19");

    const gap = daysList.map((item, index) =>
      index === 12 ? { ...item, day: "2026-11-09" } : item,
    );
    await expect(
      fetchPackageDaily(
        "oc-talk",
        end,
        (async () =>
          Response.json({
            package: "oc-talk",
            start,
            end,
            downloads: gap,
          })) as unknown as typeof fetch,
      ),
    ).rejects.toThrow(/missing a day/i);

    const impossible = daysList.map((item, index) =>
      index === 12 ? { ...item, day: "2026-02-30" } : item,
    );
    await expect(
      fetchPackageDaily(
        "oc-talk",
        end,
        (async () =>
          Response.json({
            package: "oc-talk",
            start,
            end,
            downloads: impossible,
          })) as unknown as typeof fetch,
      ),
    ).rejects.toThrow(/invalid npm date/i);
  });

  test("the committed snapshot carries a full daily window for every package", () => {
    const withDaily = snapshot.packages as unknown as {
      name: string;
      created: string;
      firstBucket: string;
      lastBucket: string;
      daily: { day: string; downloads: number }[];
    }[];
    expect(snapshot.coverage.through).toBe(snapshot.snapshotDate);
    for (const item of withDaily) {
      expect(item.daily, item.name).toHaveLength(30);
      expect(item.daily[0]!.day).toBe(withDaily[0]!.daily[0]!.day);
      expect(item.daily.at(-1)!.day).toBe(snapshot.snapshotDate);
      expect(item.firstBucket).toBe(item.created);
      expect(item.lastBucket).toBe(snapshot.snapshotDate);
      for (const day of item.daily) {
        expect(Number.isSafeInteger(day.downloads) && day.downloads >= 0).toBe(true);
      }
      expect(item.daily.reduce((sum, day) => sum + day.downloads, 0)).toBe(
        statsSnapshot.packages.find((month) => month.name === item.name)?.month,
      );
    }
  });

  test("marks a valid dated snapshot fresh or stale without relabeling its period", () => {
    const good = {
      source: "npm" as const,
      period: "every npm-reported daily download bucket",
      endpoints: { ...NPM_ENDPOINTS },
      coverage: {
        asOf: "2026-11-12T00:00:00.000Z",
        through: "2026-11-12",
        anchor: { endpoint: NPM_ENDPOINTS.anchor, day: "2026-11-12" },
        note: "npm's newest reported UTC day is 2026-11-12.",
      },
      snapshotDate: "2026-11-12",
      total: 150,
      packages: [
        {
          name: "a",
          created: "2024-01-01",
          firstBucket: "2024-01-01",
          lastBucket: "2026-11-12",
          through: "2026-11-12",
          downloads: 100,
        },
        {
          name: "b",
          created: "2024-02-01",
          firstBucket: "2024-02-01",
          lastBucket: "2026-11-12",
          through: "2026-11-12",
          downloads: 50,
        },
      ],
    };
    expect(
      downloadSnapshotFreshness(good, new Date("2026-11-16T12:00:00Z"), ["a", "b"]),
    ).toEqual({ status: "fresh", ageDays: 4 });
    expect(
      downloadSnapshotFreshness(good, new Date("2026-11-25T12:00:00Z"), ["a", "b"]),
    ).toEqual({ status: "stale", ageDays: 13 });
    expect(
      downloadSnapshotFreshness({ ...good, total: 151 }, new Date("2026-11-16T12:00:00Z"), ["a", "b"]),
    ).toEqual({ status: "unavailable", ageDays: null });
    expect(
      downloadSnapshotFreshness(
        {
          ...good,
          coverage: { ...good.coverage, through: "2026-11-13" },
        },
        new Date("2026-11-16T12:00:00Z"),
        ["a", "b"],
      ),
    ).toEqual({ status: "unavailable", ageDays: null });
    expect(
      downloadSnapshotFreshness(
        { ...good, snapshotDate: "2026-02-30" },
        new Date("2026-11-16T12:00:00Z"),
        ["a", "b"],
      ),
    ).toEqual({ status: "unavailable", ageDays: null });
    // A daily series whose last day disagrees with the snapshot date would
    // understate the displayed window; the freshness check must reject it.
    expect(
      downloadSnapshotFreshness(
        {
          ...good,
          packages: good.packages.map((item, index) =>
            index === 0
              ? {
                  ...item,
                  daily: days("2026-11-12", 30).map((day, dayIndex) =>
                    dayIndex === 29 ? { ...day, day: "2026-11-10", downloads: 5 } : day,
                  ),
                }
              : item,
          ),
        },
        new Date("2026-11-16T12:00:00Z"),
        ["a", "b"],
      ),
    ).toEqual({ status: "unavailable", ageDays: null });
    expect(
      downloadSnapshotFreshness(good, new Date("2026-11-16T12:00:00Z"), ["a", "c"]),
    ).toEqual({ status: "unavailable", ageDays: null });
  });

  test("the committed snapshot passes the freshness validator", () => {
    const now = new Date(Date.parse(`${snapshot.snapshotDate}T00:00:00Z`) + 2 * DAY_MS);
    const freshness = downloadSnapshotFreshness(snapshot, now, expectedPackages);
    expect(freshness.status).not.toBe("unavailable");
    expect(freshness.ageDays).toBe(2);
  });
});

describe("the committed month figure and the refreshed all-time snapshot", () => {
  test("the month fetch keeps the maintainer guard", async () => {
    const fetcher = async () =>
      Response.json({
        name: "puppet-mcp",
        maintainers: [{ name: "someone-else" }],
        time: { created: "2024-01-01T00:00:00Z" },
      }) as unknown as typeof fetch;
    await expect(fetchPackageMonth("puppet-mcp", fetcher)).rejects.toThrow(/incomplete/i);
  });

  test("the month figure is accepted only from whole, matching measurements", () => {
    expect(monthFigure(statsSnapshot, expectedPackages, snapshot as never)).toBe(
      statsSnapshot.npmMonth,
    );
    expect(
      monthFigure({ ...statsSnapshot, npmMonth: 1 }, expectedPackages, snapshot as never),
    ).toBeNull();
    expect(
      monthFigure(
        { ...statsSnapshot, packages: statsSnapshot.packages.slice(0, 8) },
        expectedPackages,
        snapshot as never,
      ),
    ).toBeNull();
  });

  test("the regenerated all-time snapshot keeps order, sum and the source anchor", () => {
    expect(snapshot.packages.map((item) => item.name)).toEqual(expectedPackages);
    expect(snapshot.packages.reduce((sum, item) => sum + item.downloads, 0)).toBe(snapshot.total);
    expect(statsSnapshot.snapshotDate).toBe(snapshot.snapshotDate);
    expect(statsSnapshot.npmAllTime).toBe(snapshot.total);
    expect(snapshot.snapshotDate).toBe(snapshot.packages[0]!.daily.at(-1)!.day);
  });

  test("point/range and month/daily disagreement fails before a write", async () => {
    const { fetcher } = fixtureFetcher({
      name: "oc-talk",
      created: "2026-11-01",
      pointValue: () => 10,
      monthValue: 999,
      dailyValues: Array(30).fill(1),
    });
    const npm = await collectDownloads({ names: ["oc-talk"], now: ANCHOR_NOW, fetcher });
    const month = await fetchPackageMonth("oc-talk", fetcher, THROUGH);
    expect(() => reconcileNpm(npm, [month], ["oc-talk"])).toThrow(/disagree/i);
    expect(
      reconcileNpm(npm, [{ ...month, month: 30 }], ["oc-talk"]).packages,
    ).toEqual([{ name: "oc-talk", month: 30, allTime: 10 }]);

    await expect(
      fetchPackageMonth(
        "oc-talk",
        (async (input: string | URL | Request) =>
          String(input).startsWith("https://registry.npmjs.org/")
            ? Response.json({
                name: "oc-talk",
                maintainers: [{ name: "nathwn12" }],
                time: { created: "2026-01-01T00:00:00Z" },
              })
            : Response.json({
                package: "oc-talk",
                downloads: 30,
                start: add(THROUGH, -29),
                end: "2026-11-29",
              })) as unknown as typeof fetch,
        THROUGH,
      ),
    ).rejects.toThrow(/month/i);

    expect(() =>
      assertSnapshotsAgree(npm, {
        snapshotDate: THROUGH,
        npmMonth: 30,
        npmAllTime: 11,
        packages: [{ name: "oc-talk", month: 30, allTime: 10 }],
      }),
    ).toThrow(/disagree/i);
    expect(() =>
      assertSnapshotsAgree(npm, {
        snapshotDate: THROUGH,
        npmMonth: 30,
        npmAllTime: 10,
        packages: [{ name: "other", month: 30, allTime: 10 }],
      }),
    ).toThrow(/disagree/i);
  });
});
