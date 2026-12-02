import { projects } from "./projects";
import probe from "./repos.probe.json";
import aiSummaries from "./ai-summaries.json";
import downloads from "./npm-downloads.json";
import { rowById, isRenderable, UNAVAILABLE, statusOfId } from "../lib/signal-ledger";

/**
 * The work is the open-source record: what each tool does, why it exists, and
 * what the build says about the builder. Claims and details are new copy in
 * the owner's register; every concrete move below is grounded in the case
 * notes in projects.ts. No download figure is repeated here — those live in
 * the signal chapter, and the commit/repo totals live in proof.
 */
const CLAIMS: Readonly<Record<string, string>> = {
  hand: "A browser and a Windows desktop in one Rust binary.",
  puppet: "The real Windows screen, under agent control.",
  gladius: "Headless Chrome without the Node runtime.",
  "oc-collections": "The OpenCode family, installable one at a time.",
  "oc-templates": "A plugin and an MCP server in one package.",
  "my-chromium-extensions": "Extensions that live unpacked, close to the browser.",
  "spotify-playlist-to-youtube": "A public playlist, moved without an API key.",
  potflix: "What plays locally, shown on the card.",
  "arc-installer": "Theme, repair, revert — one clean round trip.",
  "aimp-discord-presence": "Local playback, published as presence.",
  "vencord-bootstrap": "One line to install, repair, or dry-run.",
  bytefry: "Offline image crush, entirely on the machine.",
  "nstack-fleet": "One policy, every repository, behind one checkup command.",
};

/** One owner for the tool count: the hand case note in projects.ts. */
const handTools =
  projects
    .find((project) => project.dir === "hand")
    ?.stats.find((stat) => stat.label === "tools")?.value ?? "";
if (!handTools) throw new Error("showcase.ts: hand tool count is missing");

/** A second line per row: the technical texture behind the claim. Specific,
 *  warm on the work itself, and free of any figure another chapter owns. */
const DETAILS: Readonly<Record<string, string>> = {
  hand:
    `Shipped through 2026. The browser engine drives Chromium over CDP and the desktop engine works in the background without moving the pointer or stealing focus — ${handTools} my own harness calls every day.`,
  puppet:
    "Six narrow tools, each target-locked to a window revalidated before every call. Clipboard writes are refused unless explicitly allowed.",
  gladius:
    "One native binary drives the active page over CDP; clicks and keys ride the protocol, so no cursor moves and no window is raised.",
  "oc-collections":
    "Six packages plus the index, developed together as one workspaces monorepo across Rust and TypeScript — installed one at a time.",
  "oc-templates":
    "A v2 plugin and a stdio entry in one package, completing the protocol handshake with no SDK in the dependency tree.",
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
  "nstack-fleet":
    "One checkup entry loads detector-matched checks; --slow adds Go vet and Clippy as advisory text, and release-audit stays a separate command.",
};

/** The only technology tokens a tier-B meta cell may add. Chosen from the
 *  repo's own words, never from its name; order fixes which two survive. */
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
  /** The repo's own words, read by stackTokensOf; never the repo name. */
  metaSource: string;
  /** Null when neither the probe nor the machine summary names one. */
  language: string | null;
  lifetime: number | null;
  /** True when the mapped package exists but its ledger row cannot be shown. */
  lifetimeUnavailable: boolean;
  /** The probe's last-push date, when the repo is in the probe. */
  pushedAt: string | null;
  /** The row speaks from the repo's own machine summary when one exists. */
  seeded: boolean;
  /** The summary's own `draft` flag, carried as a quiet `seed` token. */
  seed: boolean;
  /** The summary's `updated` date precedes the repo's last push. */
  stale: boolean;
  /** The repo 404'd or left the account; its last summary is kept. */
  vanished: boolean;
  /** First date the repo was missed, kept until it returns. */
  lastSeen: string | null;
}

/** One npm name per published package; collections sum their members. Used
 *  only for lifetime downloads, never for the daily windows signal owns. */
export const PACKAGE_NAMES: Readonly<Record<string, readonly string[]>> = {
  hand: ["hand-mcp"],
  puppet: ["puppet-mcp"],
  gladius: ["gladius-mcp"],
  "oc-collections": [
    "@nathwn12/oc-bifrost",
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
/** A missing or renamed package is a defect, never a zero-install claim. */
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

const rows: ShowcaseRow[] = projects.map((project, index) => {
  const repo = byRepo.get(project.dir);
  const summary = bySummary.get(project.dir);
  const names = PACKAGE_NAMES[project.dir] ?? [];
  const lifetime = lifetimeOf(names, byPackage);
  const lifetimeUnavailable =
    names.length > 0 && names.some((name) => ledgerPackageValue(name) === null);
  // Status tokens ride the claim, in the row's voice, never as decoration.
  // A repo that calls itself a draft is marked `seed`; a summary older than
  // the repo's last push is marked `stale`. Neither is hidden.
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
    // A missing ai/llms.txt is not a vanished repository: the probe is the
    // authority on whether the repo still exists, so a live repo never wears
    // an "unavailable" token because its summary file 404'd.
    vanished: Boolean(summary?.vanished) && !repo,
    lastSeen: summary?.vanished && !repo ? (summary.lastSeen ?? null) : null,
  };
});

const allRows: ShowcaseRow[] = rows;

/** The shelf intro for the approved Open Source variant. */
export const workShelfIntro =
  "The public repositories are the argument. Three are worth opening first; " +
  "the rest sit below, each in its own words.";

export const featuredRows = allRows.slice(0, 3);
export const indexRows = allRows.slice(3);

/** Up to two allowlisted tokens that appear verbatim in the repo's own words.
 *  The language itself is never repeated as a token; allowlist order breaks
 *  ties so the derived tags are stable. */
export function stackTokensOf(row: ShowcaseRow): string[] {
  if (row.lifetime !== null) return [];
  return STACK_ALLOWLIST.filter(
    (token) => token !== row.language && row.metaSource.includes(token),
  ).slice(0, 2);
}

/** The single meta cell every tier-B row carries: exact all-time installs for
 *  a repo with an npm release, otherwise the probe language plus at most two
 *  allowlisted tokens from its own prose. Never blank by construction. */
export function metaOf(row: ShowcaseRow): string {
  if (row.lifetimeUnavailable) return UNAVAILABLE;
  if (row.lifetime !== null) {
    return `${row.lifetime.toLocaleString("en-US")} downloads`;
  }
  return [row.language, ...stackTokensOf(row)].filter(Boolean).join(" · ");
}
