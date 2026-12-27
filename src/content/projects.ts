import { ProjectSchema } from "../types/models";


export const OMITTED_FROM_CARDS = ["my-monkey-scripts", "slowburn", "pear-slowed-reverb", "craft-anything"] as const;

export type Token = "accent" | "accent-2" | "accent-3" | "accent-4";

export interface ProjectLore {
  id: string;
  name: string;
  dir: string;
  url: string;
  npm?: string;
  kind: string;
  role: string;
  year: string;
  description: string;
  tech: string[];
  highlights: string[];
  accent: Token;
  stats: { label: string; value: string; accent: Token }[];
}

export const projects: ProjectLore[] = [
  {
    id: "15",
    name: "Hand",
    dir: "hand",
    url: "https://github.com/nathwn12/hand",
    npm: "hand-mcp",
    kind: "Tool",
    role: "Own brand",
    year: "2026",
    description:
      "One MCP server for the headless browser and the Windows desktop: 11 tools over one stdio connection — five browser (CDP) tools, five desktop (UIA) tools and hand_status — with both engines compiled into a single Rust binary.",
    tech: ["Rust", "MCP stdio", "CDP", "Win32", "UIA"],
    highlights: [
      "11 tools on one stdio connection: 5 browser_* over CDP, 5 desktop_* over UI Automation/Win32, plus hand_status — both engines in one Rust binary for Windows 10/11 x64.",
      "46 deprecated v1 aliases remain: each routes to its replacement tool and answers with deprecated:true naming the new tool.",
      "Target-locked, background-first desktop actions: no pointer move, no focus steal and no clipboard write by default; presence-aware execution yields to the owner.",
      "Ledger-driven stdio eval HG-001..HG-009 at https://github.com/nathwn12/hand/tree/main/benchmarks/eval — nine tracked checks with static tool-description contracts plus live initialize and tools/list probes classified known/changed.",
      "Deterministic pointer, discovery and no-steal checks run as part of that ledger-driven stdio evaluation.",
    ],
    accent: "accent-2",
    stats: [
      { label: "last shipped", value: "2026", accent: "accent-2" },
      { label: "tools", value: "11 MCP tools", accent: "accent-2" },
      { label: "connections", value: "one stdio", accent: "accent-2" },
    ],
  },
  {
    id: "01",
    name: "Puppet",
    dir: "puppet",
    url: "https://github.com/nathwn12/puppet",
    kind: "Tool",
    role: "Own brand",
    year: "2026",
    description:
      "Windows desktop control for any MCP client — four UI Automation tools (list_windows, elements, screenshot, do) for automation that needs the real screen without stealing focus.",
    tech: ["Rust", "MCP", "JSON-RPC 2.0", "Win32", "UIA"],
    highlights: [
      "Four tools only: list_windows, elements, screenshot and do — acting through UI Automation and window messages.",
      "Every call is target-locked to a single window revalidated before each action, so a retried action never fires blindly against the wrong window; no focus stealing and no foreground fallback.",
      "Clipboard writes are deny-by-default; the pointer never moves and the owner window is never activated.",
    ],
    accent: "accent-2",
    stats: [
      { label: "last shipped", value: "2026", accent: "accent-2" },
      { label: "runtime", value: "one native Rust binary", accent: "accent-2" },
      { label: "tools", value: "four", accent: "accent-2" },
    ],
  },
  {
    id: "02",
    name: "Gladius",
    dir: "gladius",
    url: "https://github.com/nathwn12/gladius",
    kind: "Tool",
    role: "Own brand",
    year: "2026",
    description:
      "Headless Chrome driven over CDP for any MCP client — 14 tools with no Playwright in the runtime; a Node shim (>=22.14) spawns the Rust binary.",
    tech: ["Rust", "CDP", "WebSocket", "MCP", "chrome-headless-shell"],
    highlights: [
      "14 CDP tools: navigate, snapshot, click, type, evaluate, wait_for, targets, network, console, fetch_text, layout, assert_layout, screenshot and close.",
      "Accessibility snapshots carry stable refs that never renumber; layout and assert_layout measure geometry from the accessibility tree rather than pixels.",
      "Pinned chrome-headless-shell and the Rust binary are SHA-256-verified and provisioned on first use; a Node shim (>=22.14) spawns the binary on the first tool call.",
      "No OS input: clicks, typing and keys ride CDP, so no cursor moves and no window is focused or raised.",
    ],
    accent: "accent-3",
    stats: [
      { label: "last shipped", value: "2026", accent: "accent-3" },
      { label: "runtime", value: "native Rust binary", accent: "accent-3" },
      { label: "tools", value: "14", accent: "accent-3" },
    ],
  },
  {
    id: "03",
    name: "OC Collections",
    dir: "oc-collections",
    url: "https://github.com/nathwn12/oc-collections",
    kind: "Collection",
    role: "Own brand",
    year: "2026",
    description:
      "The nathwn12 OpenCode family in one place — ten packages: seven plugins, one MCP server and two CLIs, each installable on its own.",
    tech: ["JavaScript", "TypeScript", "npm workspaces", "OpenCode plugin API", "MCP"],
    highlights: [
      "Ten installable packages plus the index: oc-bifrost, oc-discord-rpc, oc-flight-deck, oc-phone-link, oc-plugin-view, oc-talk, oc-title, janua, oc-harness-setup, and rea-shim.",
      "The catalog's own kinds are seven plugins, one MCP server (janua) and two CLIs; gladius-mcp and puppet-mcp are separate projects, not members.",
      "One npm-workspaces monorepo develops the ten TypeScript packages; the root manifest is private and the index is not installed.",
      "Session telemetry across the family: live cost, token, cache and context usage per session.",
      "A V1-to-V2 hook compatibility bridge carries older harness versions, and setup is consent-first: dry-run manifest, doctor gate, clean uninstall.",
      "Cross-session messaging via oc-talk, a stdio MCP scaffold and launcher, and node:test coverage.",
      "A ten-agent routing clause gives each agent a trigger, an owned path set and a verification check.",
    ],
    accent: "accent-2",
    stats: [
      { label: "last shipped", value: "2026", accent: "accent-2" },
      { label: "packages", value: "ten plus the index", accent: "accent-2" },
      { label: "install", value: "npm and npx", accent: "accent-2" },
    ],
  },
  {
    id: "06",
    name: "Chromium Extensions",
    dir: "my-chromium-extensions",
    url: "https://github.com/nathwn12/my-chromium-extensions",
    kind: "Collection",
    role: "Own brand",
    year: "2026",
    description:
      "Four Chromium extensions in one workspace — per-site loudness, slowed reverb, and two Discord presence reporters — loaded unpacked, nothing published to a store.",
    tech: [
      "JavaScript",
      "Chrome Extensions",
      "Web Audio API",
      "Native messaging",
      "Discord IPC",
    ],
    highlights: [
      "Audio Normalizer, Slowed Reverb, Crunchy Presence, and YouTube Presence: four package folders, each with its own manifest and no build step.",
      "Crunchy Presence hands watch state to a native messaging host, because a browser cannot open the Discord pipe itself.",
      "Checks run in Node with no Playwright, and pushing a `v*` tag attaches the four extension zips to the release.",
    ],
    accent: "accent-3",
    stats: [
      { label: "last shipped", value: "2026", accent: "accent-3" },
      { label: "surface", value: "Chrome and Brave, unpacked", accent: "accent-3" },
      { label: "packages", value: "four extensions", accent: "accent-3" },
    ],
  },
  {
    id: "08",
    name: "sp2yt",
    dir: "spotify-playlist-to-youtube",
    url: "https://github.com/nathwn12/spotify-playlist-to-youtube",
    kind: "App",
    role: "Own brand",
    year: "2026",
    description:
      "A public Spotify playlist rebuilt in YouTube Music without an API key — one portable exe with a native window, no WebView and no local server.",
    tech: ["Rust", "Python", "WebView2", "YouTube Music", "Spotify"],
    highlights: [
      "Reads the track list from Spotify's own public endpoints, matches each track in YouTube Music, and builds the new playlist on the account.",
      "Writes a ledger row per track with its reason, then reads the landed count back from the new playlist instead of trusting its own counter.",
      "Resumes rather than duplicating on a second run, keeps repeats, and holds the YouTube Music cookie DPAPI-encrypted on the machine.",
    ],
    accent: "accent-2",
    stats: [
      { label: "last shipped", value: "2026", accent: "accent-2" },
      { label: "packaging", value: "one portable exe", accent: "accent-2" },
      { label: "server", value: "none", accent: "accent-2" },
    ],
  },
  {
    id: "09",
    name: "Potflix",
    dir: "potflix",
    url: "https://github.com/nathwn12/potflix",
    kind: "App",
    role: "Own brand",
    year: "2026",
    description:
      "Whatever plays in PotPlayer mirrored on your Discord card — for listeners who want the card to show the real title.",
    tech: ["Rust", "Win32", "Discord IPC", "TVmaze", "AniList"],
    highlights: [
      "Cleans codecs, tags, and release groups out of filenames, parenthesizes years, and parses SxxEyy episode tags.",
      "Resolves series and episode titles from keyless TVmaze, AniList, Jikan, and iTunes through an on-disk cache whose hits and misses both expire after 30 days.",
      "Carries a parity oracle: the Rust title cleaner must reproduce the frozen Go output byte-for-byte.",
    ],
    accent: "accent-2",
    stats: [
      { label: "last shipped", value: "2026", accent: "accent-2" },
      { label: "surface", value: "Windows tray", accent: "accent-2" },
      { label: "implementation", value: "Rust port", accent: "accent-2" },
    ],
  },
  {
    id: "10",
    name: "ArcInstaller",
    dir: "arc-installer",
    url: "https://github.com/nathwn12/arc-installer",
    kind: "Tool",
    role: "Own brand",
    year: "2026",
    description:
      "The ARC icon theme applied, repaired, and reverted from one window — for Windows themers who want a clean round trip.",
    tech: ["PowerShell", "C#", "Windows"],
    highlights: [
      "Four ARC variants in one self-contained exe, with apply, repair, revert, refresh, and status actions.",
      "Merge, not swap: stock resources stay and only icon images change; originals are captured before the first write.",
      "Optional auto-repair task reapplies the theme when Windows replaces a payload.",
    ],
    accent: "accent-4",
    stats: [
      { label: "last shipped", value: "2026", accent: "accent-4" },
      { label: "surface", value: "Windows installer", accent: "accent-4" },
      { label: "operations", value: "apply, repair, revert", accent: "accent-4" },
    ],
  },
  {
    id: "11",
    name: "AIMP Discord Presence",
    dir: "aimp-discord-presence",
    url: "https://github.com/nathwn12/aimp-discord-presence",
    kind: "Plugin",
    role: "Fork of Exle/aimp-discord-presence",
    year: "2026",
    description:
      "AIMP playback as a Discord Rich Presence, with track, artist, and cover art on your profile.",
    tech: ["C++", "AIMP SDK", "Discord IPC", "Win32"],
    highlights: [
      "Fork of Exle/aimp-discord-presence; this fork adds the multi-layer cover-art chain and the presence card.",
      "Publishes local and looked-up covers through keyless hosts by default, with an optional GitHub host behind a token.",
      "Ini-only configuration keeps the plugin to one DLL, and updates throttle under Discord's rate cap.",
    ],
    accent: "accent-4",
    stats: [
      { label: "last shipped", value: "2026", accent: "accent-4" },
      { label: "surface", value: "AIMP on Windows x64", accent: "accent-4" },
      { label: "base", value: "Exle/aimp-discord-presence", accent: "accent-4" },
    ],
  },
  {
    id: "13",
    name: "Vencord Bootstrap",
    dir: "vencord-bootstrap",
    url: "https://github.com/nathwn12/vencord-bootstrap",
    kind: "Tool",
    role: "Fork of Vencord/Installer",
    year: "2026",
    description:
      "Install or repair Vencord with one line on supported Discord installs — an unofficial driver around the official installer engine.",
    tech: ["PowerShell", "Vencord Installer", "Windows"],
    highlights: [
      "Detects stable, PTB, Canary, and Development Discord installs and installs or repairs supported copies.",
      "Pulls the officially released installer engine at run time, so the driver never pins a stale copy.",
      "Flags for OpenAsar, one branch, one location, no-launch, and a dry run that prints the plan.",
    ],
    accent: "accent-2",
    stats: [
      { label: "last shipped", value: "2026", accent: "accent-2" },
      { label: "surface", value: "Windows PowerShell", accent: "accent-2" },
      { label: "install", value: "one line", accent: "accent-2" },
    ],
  },
  {
    id: "14",
    name: "Bytefry",
    dir: "bytefry",
    url: "https://github.com/nathwn12/bytefry",
    kind: "App",
    role: "Own brand",
    year: "2026",
    description:
      "Deep-fry an image on Windows in a WinForms window around Edge WebView2 — repeat-JPEG crush, a WebGL bulge and five filters, all offline, then save.",
    tech: ["JavaScript", "C#", "WinForms", "WebView2", "WebGL"],
    highlights: [
      "A desktop build of Meme Deep Fryer: repeat-JPEG crush, a WebGL bulge and five filters running offline in a WinForms window around Microsoft Edge WebView2.",
      "The page declares `connect-src 'none'`, and the host cancels every navigation, new window and permission request, so nothing leaves the machine.",
      "Brightness, contrast, sharpen, saturation and noise re-render on release; the JPEG crush defaults to 28 passes at quality 0.175, before the filters, after them, or both.",
      "Save and Copy refuse while a render runs or a point is dragged, so a half-finished canvas is never encoded; the working canvas is capped at 800 px wide.",
    ],
    accent: "accent-3",
    stats: [
      { label: "last shipped", value: "2026", accent: "accent-3" },
      { label: "filters", value: "five", accent: "accent-3" },
      { label: "network", value: "connect-src 'none'", accent: "accent-3" },
    ],
  },
  {
    id: "16",
    name: "tinypowers",
    dir: "tinypowers",
    url: "https://github.com/nathwn12/tinypowers",
    kind: "Tool",
    role: "Fork of obra/superpowers",
    year: "2026",
    description:
      "An offline Go task router forked from obra/superpowers: embeds 17 skill manuals with OpenCode and Muse plugins and routes a task to a workflow mode and procedure, with no network dependency.",
    tech: ["Go", "OpenCode", "Muse", "offline"],
    highlights: [
      "A dependency-free Go binary embedding 17 skill manuals — 15 upstream manuals plus 2 original manuals — with OpenCode and Muse plugins.",
      "Routes a task to a workflow mode and a named procedure instead of leaving the model to improvise the process.",
      "Fully offline: the manuals ship inside the binary, so routing works with no network dependency.",
    ],
    accent: "accent-4",
    stats: [
      { label: "last shipped", value: "2026", accent: "accent-4" },
      { label: "manuals", value: "17 embedded (15+2)", accent: "accent-4" },
      { label: "network", value: "offline", accent: "accent-4" },
    ],
  },
  {
    id: "17",
    name: "opencode3-rust",
    dir: "opencode3-wrapper",
    url: "https://github.com/nathwn12/opencode3-wrapper",
    kind: "Tool",
    role: "Own brand",
    year: "2026",
    description:
      "A ~2.7 MB native Rust launcher and self-updater for the OpenCode native client, with SHA-256-verified downloads and rollback on a failed update.",
    tech: ["Rust", "OpenCode", "SHA-256"],
    highlights: [
      "One ~2.7 MB Rust binary: launcher and self-updater for the OpenCode native client (cli-rs), with a plugin TUI compatibility layer.",
      "Downloads are SHA-256-verified and a failed update rolls back instead of leaving a half-written install.",
      "doctor, maintain and compat checks keep the install diagnosable, and operation is offline with no network dependency.",
    ],
    accent: "accent-2",
    stats: [
      { label: "last shipped", value: "2026", accent: "accent-2" },
      { label: "size", value: "~2.7 MB", accent: "accent-2" },
      { label: "updates", value: "SHA-256 + rollback", accent: "accent-2" },
    ],
  },
];

const projectsProjection = projects.map((project) => ({
  id: project.id,
  name: project.name,
  description: project.description,
  tech: project.tech,
  status: "PRODUCTION" as const,
  url: project.url,
  stats: project.stats.map((stat) => ({
    label: stat.label,
    value: stat.value,
  })),
}));

const projectsValidation = ProjectSchema.array().safeParse(projectsProjection);
if (!projectsValidation.success) {
  throw new Error(
    "content/projects.ts: Project data failed schema validation: " +
      projectsValidation.error.issues.map((issue) => issue.message).join("; "),
  );
}
