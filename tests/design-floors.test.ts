/**
 * DESIGN.md's contrast floors, computed from the live token values — never
 * from a copy of the numbers in prose. A drift between tokens.css and the
 * committed law fails here.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, test } from "vitest";

const tokens = readFileSync(
  resolve(import.meta.dirname, "../src/styles/tokens.css"),
  "utf8",
);

function color(name: string): string {
  const match = tokens.match(
    new RegExp(`--color-${name}\\s*:\\s*(#[0-9a-fA-F]{6})\\b`),
  );
  if (!match) throw new Error(`design-floors: missing --color-${name}`);
  return match[1]!;
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.03928
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrast(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const holds = (a: string, b: string, floor: number) =>
  expect(contrast(a, b)).toBeGreaterThanOrEqual(floor);

const ground = color("ground");

describe("DESIGN.md contrast floors from live tokens", () => {
  test("ink holds 7:1 on the ground", () => holds(color("ink"), ground, 7));

  test("ink-muted holds 4.5:1 on the ground", () =>
    holds(color("ink-muted"), ground, 4.5));

  test("signal holds 4.5:1 on the ground", () =>
    holds(color("signal"), ground, 4.5));

  // on-signal is ink ON a signal fill, so its pairing is against signal,
  // not against the ground (against ground it is 1:1 by construction —
  // both are #000000 in the Event Horizon palette).
  test("on-signal holds 4.5:1 on its signal fill", () =>
    holds(color("on-signal"), color("signal"), 4.5));

  test("measure holds 3:1 on the ground", () =>
    holds(color("measure"), ground, 3));

  // Non-text separators (W2 §2): rule is decorative-only at 3.02:1 (thin
  // margin by design — ghost-numeral fill); rule-strong carries structure
  // at 3.97:1. Both floor at the 3:1 non-text minimum.
  test("rule holds 3:1 on the ground", () => holds(color("rule"), ground, 3));

  test("rule-strong holds 3:1 on the ground", () =>
    holds(color("rule-strong"), ground, 3));

  // photon-bright pairings, stated explicitly (W2 §2/§7): 15.80:1 vs the
  // #000 ground (focus core ring edge) and 9.05:1 as selection text on the
  // signal-at-28% composite #473222. The token-mechanism floor asserts the
  // ground pairing at 7:1; the composite figure is recorded here because
  // the composite is derived in base.css, not a token.
  test("photon-bright holds 7:1 on the ground", () =>
    holds(color("photon-bright"), ground, 7));
});
