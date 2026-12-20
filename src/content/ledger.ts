import {
  employer,
  experience,
  formerRoleLine,
  provenance,
  teamLine,
} from "./experience";
import { projects } from "./projects";
import { repos } from "./skills";
import { availability } from "./hero";


const payments = experience.find((entry) => entry.id === "03");
const dataAccess = experience.find((entry) => entry.id === "02");
const auth = experience.find((entry) => entry.id === "03");

export function percentIn(sentence: string): string | null {
  const match = sentence.match(/(?:over\s+)?\d[\d,]*(?:\.\d+)?%/i);
  return match ? match[0] : null;
}

const MONTH_INDEX: Record<string, number> = {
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

export function teamSize(text: string): string | null {
  const word = teamWord(text);
  if (!word) return null;
  const size = COUNT_WORDS.indexOf(word);
  return size > 0 ? String(size) : null;
}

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

const legalParts = name.split(" ");
export const displayName = `${legalParts[0] ?? ""} ${legalParts[legalParts.length - 1] ?? ""}`.trim();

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

const systemCount = (() => {
  const areas = standfirst.match(/payments|cash management|access control/g) ?? [];
  return areas.length > 0 ? String(areas.length) : null;
})();

const teamCount = teamSize(teamLine);
export const workFacts = [
  teamCount ? `team ${teamCount}` : null,
  figures.tenure ? `tenure ${figures.tenure}` : null,
  systemCount ? `systems ${systemCount}` : null,
].filter((fact): fact is string => Boolean(fact));

export const locatedIn = "Philippines";

export interface RecordRow {
  claim: string;
  detail: string;
  figure: string;
}

function reductionFigure(text: string | null, plus = false): string | null {
  if (!text) return null;
  const value = text.replace(/[^\d.]/g, "");
  if (!value) return null;
  return `−${value}%${plus ? "+" : ""}`;
}

const paymentsFigure = reductionFigure(figures.paymentsPercent);
const readsFigure = reductionFigure(figures.readLatency);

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


export const workBand = [
  {
    figure: figures.commits,
    label: `commits · ${figures.repositories} repos · ${figures.scanned} scanned`,
    labelLong: `commits recovered · ${figures.repositories} repos · ${figures.scanned} scanned`,
  },
  {
    figure: proofRows.find((row) => row.claim.startsWith("Security"))?.figure ?? "0",
    label: "high or critical Snyk findings",
  },
] as const;

export function spineStamp(entryId: string): string | null {
  const byId: Record<string, string | undefined> = {
    "03": proofRows[0]?.figure,
    "02": proofRows[1]?.figure,
  };
  return byId[entryId] ?? null;
}

const cashEntry = experience.find((entry) => entry.id === "02");
export const systemArea = cashEntry
  ? cashEntry.name
      .replace(/^Payments\b/, "payment")
      .replace(/\bendpoints$/, "services")
  : "";

export const heroRoleLine = "AI Forward Engineer · agentic systems";

export const consequenceHeadline = (() => {
  const times = queryTimes(experience[0]?.outcome ?? "");
  if (!times.before || !times.after) return "";
  return `${times.before.replace(/\s+s$/, "")} seconds → ${times.after.replace(/\bone\b/, "1")}`;
})();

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

export const statusLine = availability;
