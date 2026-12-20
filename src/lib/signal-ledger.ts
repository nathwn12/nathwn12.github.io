import { z } from "zod";
import ledgerJson from "../content/signal-ledger.json";

const LedgerStatusSchema = z.enum(["fresh", "stale", "unavailable", "provisional"]);
export type LedgerStatus = z.infer<typeof LedgerStatusSchema>;

const LedgerRowSchema = z.object({
  id: z.string(),
  label: z.string(),
  sourceFile: z.string(),
  sourceField: z.string(),
  sourceUrl: z.string().nullable(),
  sourceCommand: z.string().nullable(),
  sourceDate: z.string().nullable(),
  period: z.string().nullable(),
  status: LedgerStatusSchema,
  value: z.number().nullable(),
  rendered: z.string(),
});
export type LedgerRow = z.infer<typeof LedgerRowSchema>;

const SignalLedgerSchema = z.object({
  schemaVersion: z.number(),
  generatedFrom: z.array(z.string()),
  rows: z.array(LedgerRowSchema),
});
export type SignalLedger = z.infer<typeof SignalLedgerSchema>;

export const signalLedger: SignalLedger = SignalLedgerSchema.parse(ledgerJson);
export const UNAVAILABLE = "unavailable";

export const MAX_LEDGER_AGE_DAYS = 10;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;

export function ageDays(sourceDate: string | null, now = new Date()): number | null {
  if (typeof sourceDate !== "string" || !DATE.test(sourceDate)) return null;
  const then = Date.parse(`${sourceDate}T00:00:00Z`);
  const today = Date.parse(`${now.toISOString().slice(0, 10)}T00:00:00Z`);
  if (!Number.isFinite(then) || !Number.isFinite(today)) return null;
  return Math.max(0, Math.round((today - then) / DAY_MS));
}

export function displayStatus(row: LedgerRow | undefined, now = new Date()): LedgerStatus {
  if (!row || row.status === "unavailable") return "unavailable";
  const age = ageDays(row.sourceDate, now);
  if (age === null) return "unavailable";
  return age > MAX_LEDGER_AGE_DAYS ? "stale" : row.status;
}

export function isRenderable(status: LedgerStatus): boolean {
  return status === "fresh" || status === "provisional";
}

export function statusOfId(id: string, now = new Date()): LedgerStatus {
  return displayStatus(signalLedger.rows.find((row) => row.id === id), now);
}

export function rowById(id: string): LedgerRow | undefined {
  return signalLedger.rows.find((row) => row.id === id);
}

export function valueOfRow(row: LedgerRow | undefined, now = new Date()): number | null {
  if (!row || row.value === null || !isRenderable(displayStatus(row, now))) return null;
  return row.value;
}

export function figureOfRow(row: LedgerRow | undefined, now = new Date()): string {
  if (!row || row.value === null || !isRenderable(displayStatus(row, now))) return UNAVAILABLE;
  return row.rendered;
}

export function valueFor(id: string, now = new Date()): number | null {
  return valueOfRow(rowById(id), now);
}

export function figureFor(id: string, now = new Date()): string {
  return figureOfRow(rowById(id), now);
}
