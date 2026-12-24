import { expect } from "vitest";
import { gen, property } from "@anomaly/tear/pbt";
import { propTest } from "@anomaly/tear/pbt/vitest";
import { activityCells } from "../src/lib/open-source-stats";

const DAY_MS = 86_400_000;
const BASES = ["2024-01-02", "2024-02-27", "2025-12-05", "2026-10-21"];

const calendarGen = gen
  .tuple(
    gen.constantFrom(...BASES),
    gen.array(gen.int({ min: 0, max: 3 }), { minLength: 30, maxLength: 30 }),
  )
  .map(([base, values]) => {
    const start = Date.parse(`${base}T00:00:00Z`);
    const activity = values.map((value, index) => ({
      date: new Date(start + index * DAY_MS).toISOString().slice(0, 10),
      value,
    }));
    return {
      activity,
      github: { calendarRange: [activity[0]!.date, activity.at(-1)!.date] as [string, string] },
    };
  });

propTest(
  "activityCells preserves length, dates, and values",
  property(calendarGen, (calendar) => {
    const cells = activityCells(calendar);
    expect(cells, "length-preserved").toHaveLength(30);
    expect(cells.map((c) => c.date), "dates-preserved").toEqual(calendar.activity.map((d) => d.date));
    expect(cells.map((c) => c.value), "values-preserved").toEqual(calendar.activity.map((d) => d.value));
  }),
);

propTest(
  "activityCells gives level 0 to zero days and level 1 to the smallest positive value",
  property(calendarGen, (calendar, cx) => {
    const positive = calendar.activity.map((d) => d.value).filter((v) => v > 0);
    cx.assume(positive.length > 0);
    const minPositive = Math.min(...positive);
    const cells = activityCells(calendar);
    for (const cell of cells) {
      if (cell.value === 0) expect(cell.level, "zero-days-level-0").toBe(0);
      if (cell.value === minPositive) expect(cell.level, "smallest-positive-level-1").toBe(1);
    }
  }),
);

propTest(
  "activityCells levels are monotone in value",
  property(calendarGen, (calendar) => {
    const cells = activityCells(calendar);
    const byValue = [...cells].sort((a, b) => a.value - b.value);
    for (let i = 1; i < byValue.length; i++) {
      expect(byValue[i]!.level, "levels-monotone").toBeGreaterThanOrEqual(byValue[i - 1]!.level);
    }
  }),
);
