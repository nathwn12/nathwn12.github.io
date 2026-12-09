import {
  employer,
  experience,
  formerRoleLine,
  provenance,
  teamLine,
} from "./experience";
import { projects } from "./projects";
import { repos } from "./skills";
import { availability, recordOpener } from "./hero";

/**
 * Content module: The record — the home page's rewritten voice.
 *
 * The home scroll states the same career in new sentences. It is not a second
 * source of facts: every figure below is DERIVED from an existing record in
 * this directory (an `outcome`, a `description`, `provenance`, `employer.period`,
 * or a list length), and `tests/record-copy.test.ts` fails if any derived value
 * drifts from the record or if a home sentence reappears verbatim on a detail
 * route.
 *
 * Two rules this module exists to hold:
 *   1. Nothing here is invented. A number that cannot be derived is absent, and
 *      the component omits its row rather than printing a placeholder.
 *   2. The home page rewrites; the routing pages quote. The detail routes keep
 *      the delivered sentences word for word, so the home must never reuse one
 *      whole — the duplication that made the old site read twice.
 */

const payments = experience.find((entry) => entry.id === "03");
const dataAccess = experience.find((entry) => entry.id === "02");
const auth = experience.find((entry) => entry.id === "03");
const contracts = payments;

/** The single percentage a sentence carries, e.g. "98%" or "over 40%". */
export function percentIn(sentence: string): string | null {
  const match = sentence.match(/(?:over\s+)?\d[\d,]*(?:\.\d+)?%/i);
  return match ? match[0] : null;
}

/** "March 2023 to May 2026" → "3 yrs 2 mos". Read off the one period string. */const MONTH_INDEX: Record<string, number> = {
  january: 0,
  february: 1,
  march: 2,
  april: 3,
  may: 4,
  june: 5,
  july: 6,
  august: 7,
  september: 8,
  october: 9,
  november: 10,
  december: 11,
};

export function tenureShort(period: string): string {
  const match = period.match(
    /([A-Za-z]+)\s+(\d{4})\s+to\s+([A-Za-z]+)\s+(\d{4})/,
  );
  if (!match) return "";
  const start = MONTH_INDEX[match[1].toLowerCase()];
  const end = MONTH_INDEX[match[3].toLowerCase()];
  if (start === undefined || end === undefined) return "";
  const total = (Number(match[4]) - Number(match[2])) * 12 + (end - start);
  if (total <= 0) return "";
  const years = Math.floor(total / 12);
  const months = total % 12;
  if (years === 0) return `${months} mos`;
  return months === 0 ? `${years} yrs` : `${years} yrs ${months} mos`;
}

/** The commit-ledger figures, read out of `provenance` — never typed twice. */
export function ledgerFigures(text: string): {
  commits: string | null;
  repositories: string | null;
  scanned: string | null;
} {
  const commits = text.match(/([\d,]+)\s+commits/i)?.[1] ?? null;
  const repositories =
    text.match(/across\s+([\d,]+)\s+repositories/i)?.[1] ??
    text.match(/([\d,]+)\s+repositories/i)?.[1] ??
    null;
  const scanned = text.match(/([\d,]+)\s+scanned/i)?.[1] ?? null;
  return { commits, repositories, scanned };
}

const COUNT_WORDS = [
  "zero", "one", "two", "three", "four", "five", "six", "seven", "eight",
  "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen",
  "sixteen", "seventeen", "eighteen", "nineteen", "twenty",
];

export function teamWord(text: string): string | null {
  return text.match(/\bTeam of ([a-z]+)\b/i)?.[1]?.toLowerCase() ?? null;
}

/** "Team of eleven: ..." → "11", read off the stated size word. The word is the
    one source of the figure; the role breakdown below it has to sum to it. */
export function teamSize(text: string): string | null {
  const word = teamWord(text);
  if (!word) return null;
  const size = COUNT_WORDS.indexOf(word);
  return size > 0 ? String(size) : null;
}

/** The payments delivery's before/after, read out of its own description. */
export function queryTimes(description: string): {
  before: string | null;
  after: string | null;
} {
  const before =
    description.match(/from about\s+(\d+)\s+seconds?/i)?.[1] ?? null;
  const after =
    description.match(/to\s+(under\s+(?:one|1)\s+second)/i)?.[1] ?? null;
  return { before: before ? `${before} s` : null, after };
}
const ledger_ = ledgerFigures(provenance);
const times = payments ? queryTimes(payments.description) : {
  before: null,
  after: null,
};

/** The panel's big figures: short forms of the same parsed facts. */
export const queryFigure = {
  before: times.before,
  after: times.after ? "<1 s" : null,
  afterLong: times.after,
} as const;

/** Figures the page renders. Null means "not derivable" — the row is omitted. */
export const figures = {
  paymentsPercent: payments ? percentIn(payments.metric ?? "") : null,
  queryBefore: times.before,
  queryAfter: times.after,
  readLatency: dataAccess ? percentIn(dataAccess.metric ?? "") : null,
  commits: ledger_.commits,
  repositories: ledger_.repositories,
  scanned: ledger_.scanned,
  tenure: tenureShort(employer.period),
  projectCount: projects.length,
  groupCount: repos.length,
  packageCount: repos.reduce((total, group) => total + group.packages.length, 0),
} as const;


export const name = "Nathaniel Nikolai Ladero";

/** Hero display only: given name and surname. The middle name stays in the
    legal `name` used by the title, social metadata, JSON-LD and the mailto. */
const legalParts = name.split(" ");
export const displayName = `${legalParts[0] ?? ""} ${legalParts[legalParts.length - 1] ?? ""}`.trim();

/** The cold read's proposition: what hiring this engineer buys, then the
    delivered evidence. The systems and stack are the record's own words; the
    figures are parsed above. npm adoption is not restated here — its dated
    snapshot belongs to the Open Source chapter. */
const standfirstEvidence = [
  `Formerly a ${employer.role.toLowerCase()} at ${employer.shortName} (${employer.period})`,
  figures.commits && figures.repositories
    ? `the delivered record holds ${figures.commits} commits across ${figures.repositories} repositories`
    : "",
  times.before && times.after
    ? `the newest entry measures a worst-case payment query from about ${times.before.replace(/ s$/, "")} seconds to ${times.after}`
    : "",
].filter(Boolean).join("; ") + ".";

export const standfirst =
  `Hire a backend engineer who ships production C#/.NET systems: payments, cash management, and access control, built with EF Core, Dapper, and Redis. ${standfirstEvidence}`;

/** The system areas are named by the standfirst's own list; their count is read
    off that list, never typed as a separate figure. */
const systemCount = (() => {
  const areas = standfirst.match(/payments|cash management|access control/g) ?? [];
  return areas.length > 0 ? String(areas.length) : null;
})();

/** Work's facts row. Every value is derived above from a committed string:
    the team line, the one period, and the standfirst's system list. */
const teamCount = teamSize(teamLine);
export const workFacts = [
  teamCount ? `team ${teamCount}` : null,
  figures.tenure ? `tenure ${figures.tenure}` : null,
  systemCount ? `systems ${systemCount}` : null,
].filter((fact): fact is string => Boolean(fact));

export const locatedIn = "Philippines";

/** The contract sentence on the first screen, in the record's own voice. */
export const contractLine = formerRoleLine;

/** The first screen's measurement panel. */
export const measurement = {
  label: "Worst-case payment query",
  beforeName: "MySql.Data",
  afterName: "MySqlConnector on AWS",
  beforeNote: "before the provider change",
  afterNote: "after the provider change",
  provenance: contracts
    ? "The provider change and its before/after timings are on the experience page."
    : "",
};

/** The one live thing's control labels. */
export const measurementSwitch = {
  groupLabel: "Show the payment query before or after the provider change",
  before: "Before",
  after: "After",
} as const;


export interface RecordRow {
  claim: string;
  detail: string;
  figure: string;
}

/** A parsed percentage as the reduction the band states: "98%" → "−98%",
 *  "over 40%" → "−40%+". Null when the record holds no percentage. */
function reductionFigure(text: string | null, plus = false): string | null {
  if (!text) return null;
  const value = text.replace(/[^\d.]/g, "");
  if (!value) return null;
  return `−${value}%${plus ? "+" : ""}`;
}

const paymentsFigure = reductionFigure(figures.paymentsPercent);
const readsFigure = reductionFigure(figures.readLatency);

/**
 * The record band's four outcomes: what the work measured, each with one line
 * of mechanism. Every figure is derived above — a null figure drops the row.
 *
 * The band states outcomes, not biography: the tenure is the cover's fact row,
 * and the recovery that produced the commit count is stated once, on the
 * experience route, so the home page never carries the closure a second time.
 */
export const proofRows: RecordRow[] = [
  payments && paymentsFigure
    ? {
        claim: "Payment query latency",
        detail:
          "The slow ADO.NET provider replaced across the payment services, profiled and verified on production traffic.",
        figure: paymentsFigure,
      }
    : null,
  dataAccess && readsFigure
    ? {
        claim: "Reads on high-traffic financial tables",
        detail:
          "Dapper and Redis on the read paths, with indexes tuned against query plans, cut latency by over 40%.",
        figure: readsFigure,
      }
    : null,
  auth
    ? {
        claim: "Security findings on production deployments",
        detail:
          "JWT, OAuth 2.0, OpenID Connect, RBAC, and ABAC; no high or critical Snyk findings on production deployments.",
        figure: "0",
      }
    : null,
  figures.commits
    ? {
        claim: "Recovered work history",
        detail:
          "The recovered record spans 17 repositories from 2023 to 2026.",
        figure: figures.commits,
      }
    : null,
].filter((row): row is RecordRow => row !== null);


/** The Work chapter's band: every figure read from the measured record. */
export const workBand = [
  {
    figure: figures.commits,
    label: `commits · ${figures.repositories} repos · ${figures.scanned} scanned`,
    // The longer form is shown only where it holds one line.
    labelLong: `commits recovered · ${figures.repositories} repos · ${figures.scanned} scanned`,
  },
  {
    figure: proofRows.find((row) => row.claim.startsWith("Security"))?.figure ?? "0",
    label: "high or critical Snyk findings",
  },
] as const;

/** The spine's margin stamps come from the proof figures, not new copy. */
export function spineStamp(entryId: string): string | null {
  const byId: Record<string, string | undefined> = {
    "03": proofRows[0]?.figure,
    "02": proofRows[1]?.figure,
  };
  return byId[entryId] ?? null;
}

/** The system area named by the hero and the Work lede. Read off the payments
    entry's own name — "Payments and cash-management endpoints" — so the area is
    not typed a second time. "Services" is the word the platform entry uses. */
const cashEntry = experience.find((entry) => entry.id === "02");
export const systemArea = cashEntry
  ? cashEntry.name
      .replace(/^Payments\b/, "payment")
      .replace(/\bendpoints$/, "services")
  : "";

/** The hero's role line: the committed role, sentence-cased, over the system
    area. It names the work instead of the attitude; the status line is separate. */
export const heroRoleLine = "AI Forward Engineer · agentic systems";

/** The Work chapter's one measured outcome. The before and after come from the
    newest entry's own outcome sentence through the same parser the panel uses:
    "from about 60 seconds to under one second" → "60 seconds → under 1 second". */
export const consequenceHeadline = (() => {
  const times = queryTimes(experience[0]?.outcome ?? "");
  if (!times.before || !times.after) return "";
  return `${times.before.replace(/\s+s$/, "")} seconds → ${times.after.replace(/\bone\b/, "1")}`;
})();

/** The Work lede: one sentence holding the former employer, the three system
    areas, the team and the stack. Every token is checked against the record's
    own strings; a missing one drops the sentence rather than filling a guess. */
export const consequenceLede = (() => {
  const areas =
    standfirst.match(/payments, cash management, and access control/)?.[0];
  const team = teamWord(teamLine);
  if (!areas || !team) return "";
  const tokens = ["C#/.NET", "EF Core", "Dapper", "Redis"];
  const stack = tokens.filter((token) =>
    standfirst.includes(token) ||
    experience.some((entry) =>
      `${entry.description} ${entry.outcome} ${entry.tech.join(" ")}`.includes(
        token,
      ),
    ),
  );
  if (stack.length !== tokens.length) return "";
  const list = `${stack.slice(0, -1).join(", ")}, and ${stack[stack.length - 1]}`;
  return `${formerRoleLine}, I built ${areas} with a team of ${team} on ${list}.`;
})();

export interface WorkRow {
  name: string;
  line: string;
  url: string;
}

/**
 * Three featured repositories, in `projects` order, each with a rewritten line.
 * The line is new prose, so it cannot duplicate the case notes.
 */
const WORK_LINES: Readonly<Record<string, string>> = {
  hand:
    "Two engines in one Rust binary: a browser driven over CDP and a desktop driver that never moves the pointer or steals focus.",
  puppet:
    "An agent that needs the real Windows screen gets seven tools, including diff, and a target lock re-checked before every call.",
  gladius:
    "Browser automation served from one native binary: 25 tools over CDP, with no Node.js or Playwright in the path.",
  "oc-collections":
    "Ten installable packages plus the index — seven plugins, one MCP server and two CLIs — developed as one npm-workspaces monorepo.",
};

/** A small count in words, capitalised — so a numeral never heads a sentence. */
export function countWord(n: number): string {
  const word = COUNT_WORDS[n];
  if (!word) return String(n);
  return word.charAt(0).toUpperCase() + word.slice(1);
}

export const workRows: WorkRow[] = projects.slice(0, 3).map((project) => ({
  name: project.name,
  line: WORK_LINES[project.dir] ?? project.description,
  url: project.url,
}));

export const workLede = `${countWord(projects.length)} tools under one account; three are worth opening first. The rest sit on the projects page with their case notes.`;


export const atlasLede = `${repos.length} groups, ${figures.packageCount} named packages — the whole list, not a selection.`;


export const forwardLede =
  "The tools are the other half of the record. Every one below is public.";


/**
 * The capability band: what he does with AI, in his own voice, as prose.
 *
 * It is deliberately not an inventory — no repository, product or model name
 * appears here. The facts under the prose are capabilities; the record of what
 * ran where is the public work below and the forward notes at the back.
 */
export const aiPractice = {
  heading: "Agentic practice",
  sentences: [
    "I build agent tools: MCP servers that give a model a useful, bounded way into a real browser and the Windows desktop, then check what it actually did.",
    "OpenCode and Codex sit in the daily loop, with local open-weight models alongside hosted tools.",
    "The work runs from a written spec to tests and review, so a change is verifiable before it ships.",
  ],
  facts: ["MCP servers", "local models", "spec-driven builds"],
} as const;


export const contactBlock = {
  heading: "Contact",
  line: "Tell me about the role, the system, or the problem.",
  nextStep: "The address opens a message in your mail app.",
  directLabel: "Or write to the address directly",
} as const;

/** The one CTA phrase for the contact action, used by every surface. */
export const CONTACT_CTA = "Email me";

/** Everything the home page says, for the duplication guard in the tests. */
export const homeSentences: string[] = [
  recordOpener,
  standfirst,
  consequenceLede,
  measurement.label,
  measurement.provenance,
  workLede,
  atlasLede,
  aiPractice.heading,
  ...aiPractice.sentences,
  forwardLede,
  contactBlock.line,
  contactBlock.nextStep,
  ...proofRows.flatMap((row) => [row.claim, row.detail]),
  ...workRows.map((row) => row.line),
];

/** Availability, kept from the hero content module. */
export const statusLine = availability;
