import { useEffect, useRef } from "react";
import { spineStamp } from "../content/ledger";

export default function ZeroSeal({
  figure,
  label,
}: {
  figure: string;
  label: string;
}) {
  const stamp = spineStamp("03");
  const ringRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const ring = ringRef.current;
    if (!ring) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const animation = ring.animate(
      [{ transform: "rotate(0deg)" }, { transform: "rotate(360deg)" }],
      { duration: 26000, iterations: Infinity, easing: "linear" },
    );
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) animation.play();
        else animation.pause();
      },
      { threshold: 0 },
    );
    observer.observe(ring);
    return () => {
      observer.disconnect();
      animation.cancel();
    };
  }, []);

  return (
    <div className="disc">
      <span ref={ringRef} className="disc-orbit" aria-hidden="true" />
      <span className="disc-figure">{figure}</span>
      <span className="disc-label">{label}</span>
      {stamp && <span className="disc-stamp">{stamp}</span>}
    </div>
  );
}
