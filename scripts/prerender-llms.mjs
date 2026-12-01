/**
 * Emit the site's machine description: the candidate profile in public/llms.txt,
 * then one line per eligible published repo from the committed snapshots.
 * No network, no DOM; the profile and the snapshot stay the only sources.
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const profile = path.join(root, "public", "llms.txt");
const snapshot = path.join(root, "src", "content", "ai-summaries.json");
const out = path.join(root, "dist", "llms.txt");

const record = JSON.parse(await readFile(snapshot, "utf8"));
const probe = JSON.parse(
  await readFile(path.join(root, "src", "content", "repos.probe.json"), "utf8"),
);
const summaries = [...record.summaries].sort((a, b) => a.repo.localeCompare(b.repo));
if (summaries.length === 0) {
  throw new Error("prerender-llms: committed ai-summaries.json has no summaries");
}

const lines = [
  (await readFile(profile, "utf8")).trimEnd(),
  "",
  "## Open source repositories",
  "",
  `> ${probe.publishedRepos} public repositories, each described in its own words. Machine-summary snapshot measured ${record.measuredAt}.`,
  "",
  ...summaries.map(
    (summary) =>
      `- [${summary.repo}](https://github.com/nathwn12/${summary.repo}): ${summary.one_line} (${summary.stack.join(", ")})`,
  ),
  "",
  "Profile updated 2026-12-01.",
  "",
];

await writeFile(out, lines.join("\n"), "utf8");
console.log(`OK: prerendered dist/llms.txt with the profile and ${summaries.length} repo links`);
