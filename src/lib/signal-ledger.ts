import ledgerJson from "../content/signal-ledger.json";

export type LedgerStatus = "fresh" | "stale" | "unavailable" | "provisional";

export interface LedgerRow {
  id: string;
  label: string;
  sourceFile: string;
  sourceField: string;
  sourceUrl: string | null;
  sourceCommand: string | null;
  sourceDate: string | null;
  period: string | null;
  status: LedgerStatus;
  value: number | null;
  rendered: string;
}

export interface SignalLedger {
  schemaVersion: number;
  generatedFrom: string[];
  rows: LedgerRow[];
}

export const signalLedger = ledgerJson as unknown as SignalLedger;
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
