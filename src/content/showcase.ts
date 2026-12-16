import { projects } from "./projects";
import probe from "./repos.probe.json";
import aiSummaries from "./ai-summaries.json";
import downloads from "./npm-downloads.json";
import { rowById, isRenderable, UNAVAILABLE, statusOfId } from "../lib/signal-ledger";

const CLAIMS: Readonly<Record<string, string>> = {
  hand: "A browser and a Windows desktop in one Rust binary.",
  puppet: "The real Windows screen, under agent control.",
  gladius: "Headless Chrome without the Node runtime.",
  "oc-collections": "The OpenCode family, installable one at a time.",
  "my-chromium-extensions": "Extensions that live unpacked, close to the browser.",
  "spotify-playlist-to-youtube": "A public playlist, moved without an API key.",
  potflix: "What plays locally, shown on the card.",
  "arc-installer": "Theme, repair, revert — one clean round trip.",
  "aimp-discord-presence": "Local playback, published as presence.",
  "vencord-bootstrap": "One line to install, repair, or dry-run.",
  bytefry: "Offline image crush, entirely on the machine.",
};

const handTools =
  projects
    .find((project) => project.dir === "hand")
    ?.stats.find((stat) => stat.label === "tools")?.value ?? "";
if (!handTools) throw new Error("showcase.ts: hand tool count is missing");

const DETAILS: Readonly<Record<string, string>> = {
  hand:
    `Shipped through 2026. The browser engine drives Chromium over CDP and the desktop engine works in the background without moving the pointer or stealing focus — ${handTools} my own harness calls every day.`,
  puppet:
    "Seven narrow tools, including diff, each target-locked to a window revalidated before every call. Clipboard writes are refused unless explicitly allowed.",
  gladius:
    "One native binary drives the active page over CDP; clicks and keys ride the protocol, so no cursor moves and no window is raised.",
  "oc-collections":
    "Ten packages plus the index — seven plugins, one MCP server (janua) and two CLIs — developed together as one npm-workspaces monorepo and installed one at a time.",
  "my-chromium-extensions":
    "Four manifests in one workspace; the presence reporters hand watch state to a native host because a browser cannot open the Discord pipe itself.",
  "spotify-playlist-to-youtube":
    "A portable executable over a loopback backend. Each track gets a ledger row with its reason, and the landed count is read back from the new playlist.",
  potflix:
    "Filenames resolve to series and episode titles through keyless sources, with a frozen Go oracle the Rust port has to match byte for byte.",
  "arc-installer":
    "Four variants in one self-contained executable that merges icon images rather than swapping resources, and captures the originals before the first write.",
  "aimp-discord-presence":
    "A multi-layer cover-art chain behind one DLL; ini-only configuration keeps the plugin to a single file on disk.",
  "vencord-bootstrap":
    "Detects stable, PTB, Canary and Development installs, then pulls the official engine at run time so the driver never pins a stale copy.",
  bytefry:
    "A WinForms window around WebView2 with the page's network policy closed; save and copy refuse while a render is still in flight.",
};

export const STACK_ALLOWLIST = [
  "CDP", "MCP", "UIA", "OpenCode", "PowerShell", "Rust", "C#",
  "AWS", "Redis", "Docker", "Discord", "Spotify", "Windows", "stdio", "CLI",
] as const;

export interface ShowcaseRow {
  num: string;
  name: string;
  dir: string;
  url: string;
  claim: string;
  detail: string;
  tech: string[];
  metaSource: string;
  language: string | null;
  lifetime: number | null;
  lifetimeUnavailable: boolean;
  pushedAt: string | null;
  seeded: boolean;
  seed: boolean;
  stale: boolean;
  vanished: boolean;
  lastSeen: string | null;
}

export const PACKAGE_NAMES: Readonly<Record<string, readonly string[]>> = {
  hand: ["hand-mcp"],
  puppet: ["puppet-mcp"],
  gladius: ["gladius-mcp"],
  "oc-collections": [
    "@nathwn12/oc-bifrost",
    "oc-discord-rpc",
    "oc-harness-setup",
    "oc-flight-deck",
    "oc-plugin-view",
    "oc-talk",
    "rea-shim",
    "@nathwn12/janua",
    "oc-phone-link",
    "oc-title",
  ],
};

const byRepo = new Map(probe.repos.map((repo) => [repo.name, repo]));
const bySummary = new Map(
  aiSummaries.summaries.map((summary) => [summary.repo, summary]),
);
export function lifetimeOf(
  names: readonly string[],
  byPackage: ReadonlyMap<string, number>,
): number | null {
  if (names.length === 0) return null;
  let sum = 0;
  for (const name of names) {
    const value = byPackage.get(name);
    if (value === undefined || !Number.isSafeInteger(value) || value < 0) {
      throw new Error(`showcase.ts: npm package ${name} is missing from the committed ledger`);
    }
    sum += value;
  }
  return sum;
}

const ledgerPackageValue = (name: string): number | null => {
  const row = rowById(`npm.package.${name}`);
  if (!row || row.value === null || !isRenderable(statusOfId(`npm.package.${name}`))) return null;
  return row.value;
};

const byPackage = new Map(
  downloads.packages.map((item) => [item.name, ledgerPackageValue(item.name) ?? item.downloads]),
);

/* Live pruning + ranking: only projects the probe still publishes
   (public, unarchived) render at all — archived, private, deleted,
   or renamed repos drop off the site automatically at refresh.
   Rows then rank by lifetime downloads (nulls last), newest push
   as tie-break, so featured is always the most-downloaded three. */
const rows: ShowcaseRow[] = projects
  .filter((project) => byRepo.has(project.dir))
  .map((project, index) => {
  const repo = byRepo.get(project.dir);
  const summary = bySummary.get(project.dir);
  const names = PACKAGE_NAMES[project.dir] ?? [];
  const lifetime = lifetimeOf(names, byPackage);
  const lifetimeUnavailable =
    names.length > 0 && names.some((name) => ledgerPackageValue(name) === null);
  const tokens = [
    summary?.draft ? "seed" : null,
    summary?.stale ? "stale" : null,
    summary?.vanished && !repo ? `unavailable since ${summary.lastSeen}` : null,
  ].filter(Boolean);
  return {
    num: String(index + 1).padStart(2, "0"),
    name: project.name,
    dir: project.dir,
    url: project.url,
    claim: summary
      ? `${summary.one_line}${tokens.length > 0 ? ` · ${tokens.join(" · ")}` : ""}`
      : (CLAIMS[project.dir] ?? project.description),
    detail: DETAILS[project.dir] ?? project.description,
    tech: project.tech.slice(0, 3),
    metaSource: [summary?.one_line, repo?.description].filter(Boolean).join(" "),
    language: repo?.primaryLanguage ?? summary?.stack?.find(Boolean) ?? project.tech[0] ?? null,
    lifetime,
    lifetimeUnavailable,
    pushedAt: repo?.pushedAt ?? null,
    seeded: Boolean(summary),
    seed: summary?.draft ?? false,
    stale: summary?.stale ?? false,
    vanished: Boolean(summary?.vanished) && !repo,
    lastSeen: summary?.vanished && !repo ? (summary.lastSeen ?? null) : null,
  };
});

const allRows: ShowcaseRow[] = [...rows]
  .sort(
    (a, b) =>
      (b.lifetime ?? -1) - (a.lifetime ?? -1) ||
      String(b.pushedAt ?? "").localeCompare(String(a.pushedAt ?? "")) ||
      a.name.localeCompare(b.name),
  )
  .map((row, index) => ({
    ...row,
    num: String(index + 1).padStart(2, "0"),
  }));

export const workShelfIntro =
  "The public repositories are the argument. Three are worth opening first; " +
  "the rest sit below, each in its own words.";

export const featuredRows = allRows.slice(0, 3);
export const indexRows = allRows.slice(3);

export function stackTokensOf(row: ShowcaseRow): string[] {
  if (row.lifetime !== null) return [];
  return STACK_ALLOWLIST.filter(
    (token) => token !== row.language && row.metaSource.includes(token),
  ).slice(0, 2);
}

export function metaOf(row: ShowcaseRow): string {
  if (row.lifetimeUnavailable) return UNAVAILABLE;
  if (row.lifetime !== null) {
    return `${row.lifetime.toLocaleString("en-US")} downloads`;
  }
  return [row.language, ...stackTokensOf(row)].filter(Boolean).join(" · ");
}
