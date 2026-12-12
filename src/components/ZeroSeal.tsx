import { spineStamp } from "../content/ledger";

export default function ZeroSeal({
  figure,
  label,
}: {
  figure: string;
  label: string;
}) {
  const stamp = spineStamp("03");
  return (
    <span
      className="zero-seal"
      role="img"
      aria-label={stamp ? `Zero ${label}; ${stamp}` : `Zero ${label}`}
    >
      <span className="seal-counter" aria-hidden="true">
        <span className="seal-zero">{figure}</span>
        {stamp && <span className="seal-stamp">{stamp}</span>}
      </span>
      <span className="seal-label" aria-hidden="true">
        {label}
      </span>
    </span>
  );
}
