export interface RepoProbeSnapshot {
  measuredAt: string;
  publicRepos: number;
  publishedRepos: number;
  repos: readonly unknown[];
}

function count(
  probe: Partial<RepoProbeSnapshot>,
  key: "publicRepos" | "publishedRepos",
): number {
  const value = probe[key];
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
    throw new Error(
      `src/content/repos.probe.json: ${key} is missing or invalid; run scripts/probe-repos.mjs`,
    );
  }
  return value;
}

export function publicRepoCount(probe: Partial<RepoProbeSnapshot>): number {
  return count(probe, "publicRepos");
}

export function publishedRepoCount(probe: Partial<RepoProbeSnapshot>): number {
  return count(probe, "publishedRepos");
}
