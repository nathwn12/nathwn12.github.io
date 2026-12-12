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

export function publishedRepoCount(probe: Partial<RepoProbeSnapshot>): number {
  const value = probe.publishedRepos;
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
    throw new Error(
      "src/content/repos.probe.json: publishedRepos is missing or invalid; run scripts/probe-repos.mjs",
    );
  }
  return value;
}
