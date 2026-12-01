/**
 * The account's public repository count is one fact with one gate. The probe
 * writes it; this reads it. A missing or malformed field is a build failure,
 * never a guess derived from the curated display rows.
 */
export interface RepoProbeSnapshot {
  measuredAt: string;
  publicRepos: number;
  publishedRepos: number;
  repos: readonly unknown[];
}

export function publicRepoCount(probe: Partial<RepoProbeSnapshot>): number {
  const value = probe.publicRepos;
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
    throw new Error(
      "src/content/repos.probe.json: publicRepos is missing or invalid; run scripts/probe-repos.mjs",
    );
  }
  return value;
}

/**
 * The published count: public and not archived. Two public repositories are
 * archived forks nobody should apply to, so the page shows this figure, never
 * the account total. Both are measurements from the probe; neither is derived
 * from the curated display rows.
 */
export function publishedRepoCount(probe: Partial<RepoProbeSnapshot>): number {
  const value = probe.publishedRepos;
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
    throw new Error(
      "src/content/repos.probe.json: publishedRepos is missing or invalid; run scripts/probe-repos.mjs",
    );
  }
  return value;
}
