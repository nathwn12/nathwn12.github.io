import { employer, experience, spineDate, tenureSpan } from "./experience";
import { availability, recordOpener } from "./hero";
import { contactBlock, standfirst } from "./ledger";
import { signal, specLines } from "./signal";
import { featuredRows, indexRows } from "./showcase";
import { UNAVAILABLE, valueFor } from "../lib/signal-ledger";


export type CoordinateKey = "work" | "oss" | "method" | "contact";

export interface Coordinate {
  value: string;
  date: string;
  margin: string;
  marginLong?: string;
  cron?: string;
}

const periodYears = employer.period.match(/\d{4}/g) ?? [];

export function ossCoordinate(now = new Date()): string {
  const count = valueFor("repos.published", now);
  return count === null ? UNAVAILABLE : `${count} REPOS`;
}

export const coldRead = [recordOpener, ...standfirst.split(/(?<=\.)\s+/)];

export const coordinates: Record<CoordinateKey, Coordinate> = {
  work: {
    value: `${experience.length} ENGAGEMENTS`,
    date: spineDate(tenureSpan),
    margin: `${employer.shortName} · ${periodYears.join(" – ")}`,
    marginLong: `${employer.shortName} · ${spineDate(tenureSpan)}`,
  },
  oss: {
    value: ossCoordinate(),
    date: signal.repoMeasuredAt,
    margin: `measured ${signal.repoMeasuredAt.replace(/-/g, "\u2011")} · ${signal.publicRepos} published, ${featuredRows.length + indexRows.length} shown · npm six-hour cron`,
    cron: "0 */6 * * *",
  },
  method: {
    value: `${specLines.length} STEPS`,
    date: "",
    margin: "",
  },
  contact: {
    value: availability.split(" ")[0]!.toUpperCase(),
    date: "",
    margin: contactBlock.nextStep,
  },
};
