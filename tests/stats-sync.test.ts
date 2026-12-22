import { execFileSync } from "node:child_process";
import { describe, expect, test } from "vitest";

describe("shipped homepage stats", () => {
  test("index.html stats match the committed snapshots", () => {
    try {
      execFileSync("node", ["scripts/stamp-stats.mjs", "--check"], { stdio: "pipe" });
    } catch (error) {
      const stderr = (error as { stderr?: Buffer }).stderr;
      throw new Error(stderr ? stderr.toString() : String(error));
    }
    expect(true).toBe(true);
  });
});
