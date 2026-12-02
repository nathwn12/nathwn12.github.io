import { employer, experience, spineDate, tenureSpan } from "./experience";
import { availability, recordOpener } from "./hero";
import { contactBlock, standfirst } from "./ledger";
import { signal, specLines } from "./signal";
import { featuredRows, indexRows } from "./showcase";
import { UNAVAILABLE, valueFor } from "../lib/signal-ledger";

/**
 * The chapter stamps. One owner for each coordinate value and the one margin
 * note that qualifies it. Both are derived from the committed content modules;
 * nothing here is retyped, and no component formats a figure for display.
 */

export type CoordinateKey = "work" | "oss" | "method" | "contact";

export interface Coordinate {
  /** The chapter's one figure, already formatted for display. */
  value: string;
  /** The date of this value's own source; empty when that source has none. */
  date: string;
  /** The single caveat that sits beside the claim. */
  margin: string;
  /** The fuller form, shown only where it holds one line. */
  marginLong?: string;
  /** The measured cron, kept whole in its own nowrap span. */
  cron?: string;
}

const periodYears = employer.period.match(/\d{4}/g) ?? [];

/** The account's published count, authorised by its own ledger row. */
export function ossCoordinate(now = new Date()): string {
  const count = valueFor("repos.published", now);
  return count === null ? UNAVAILABLE : `${count} REPOS`;
}

/** The hero's second beat: the opening claim, then the standfirst's two
 *  sentences. All three lines come from existing copy; nothing is new prose. */
export const coldRead = [recordOpener, ...standfirst.split(/(?<=\.)\s+/)];

export const coordinates: Record<CoordinateKey, Coordinate> = {
  work: {
    value: `${experience.length} ENGAGEMENTS`,
    date: spineDate(tenureSpan),
    margin: `${employer.shortName} · ${periodYears.join(" – ")}`,
    marginLong: `${employer.shortName} · ${spineDate(tenureSpan)}`,
  },
  oss: {
    // The account's published count, not the curated rows. The shelf shows fewer;
    // the margin names the gap so the list is never implied to be complete.
    value: ossCoordinate(),
    date: signal.repoMeasuredAt,
    // Display-only: non-breaking hyphens keep the snapshot date whole in the
    // narrow margin. The underlying coordinate `date` stays the raw ISO value.
    margin: `measured ${signal.repoMeasuredAt.replace(/-/g, "\u2011")} · ${signal.publicRepos} published, ${featuredRows.length + indexRows.length} shown · npm six-hour cron`,
    cron: "0 */6 * * *",
  },
  method: {
    value: `${specLines.length} STEPS`,
    date: "",
    // Intentionally bare: the facts line below the prose already says this.
    margin: "",
  },
  contact: {
    value: availability.split(" ")[0]!.toUpperCase(),
    date: "",
    margin: contactBlock.nextStep,
  },
};
