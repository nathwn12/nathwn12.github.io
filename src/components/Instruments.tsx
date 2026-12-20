import { fmt, signal } from "../content/signal";
import { UNAVAILABLE } from "../lib/signal-ledger";

export function CountUp({
  value,
  className = "",
}: {
  value: number | null;
  className?: string;
}) {
  const text = value === null ? UNAVAILABLE : fmt(value);
  return (
    <span className={`count-up ${className}`.trim()}>{text}</span>
  );
}

export function Sparkline({
  values,
  tone = "signal",
  className = "",
}: {
  values: number[];
  tone?: "signal" | "measure";
  className?: string;
}) {
  const max = Math.max(1, ...values);
  const step = values.length > 1 ? 100 / (values.length - 1) : 100;
  const points = values
    .map((value, index) => `${(index * step).toFixed(2)},${(24 - (value / max) * 22).toFixed(2)}`)
    .join(" ");
  return (
    <svg
      className={`spark ${tone} ${className}`.trim()}
      viewBox="0 0 100 24"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <polyline points={points} />
    </svg>
  );
}

export function Heatmap() {
  return (
    <>
      <div className="heatmap" aria-hidden="true">
        {signal.cells.map((cell) => (
          <span key={cell.date} className="heat-cell" data-level={cell.level} />
        ))}
      </div>
      <ul className="vh heat-dates">
        {signal.cells.map((cell) => (
          <li key={cell.date}>
            {cell.date}: activity level {cell.level}
          </li>
        ))}
      </ul>
    </>
  );
}
