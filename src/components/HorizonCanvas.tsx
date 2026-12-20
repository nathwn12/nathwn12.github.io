import { useEffect, useRef } from "react";
import type { Quality } from "../lib/blackhole/renderer";

type SaveDataNavigator = Navigator & { connection?: { saveData?: boolean } };

/* Live singularity layer. The poster is the LCP paint and the recorded
   loop stays the fallback under this canvas: the live renderer only
   takes over after its first frame lands, and any WebGL2/float failure
   leaves the still + video chain untouched. The shader optics stay
   pinned; orbit feel comes from CSS tilt on this element and scroll
   zoom on the stack, never from retuning the constants. */
export default function HorizonCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!window.matchMedia("(prefers-reduced-motion: no-preference)").matches) return;
    if ((navigator as SaveDataNavigator).connection?.saveData === true) return;

    let cancelled = false;
    let frame = 0;
    let running = true;
    let live = false;
    const start = performance.now();
    let tiltX = 0;
    let tiltY = 0;
    let goalX = 0;
    let goalY = 0;

    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const quality: Quality = coarse ? "low" : "medium";

    const stopLoop = () => {
      if (frame !== 0) cancelAnimationFrame(frame);
      frame = 0;
    };

    void (async () => {
      const { BlackHoleRenderer } = await import("../lib/blackhole/renderer");
      if (cancelled || !canvas.isConnected) return;
      let renderer: InstanceType<typeof BlackHoleRenderer>;
      try {
        renderer = new BlackHoleRenderer(canvas, quality);
      } catch {
        return;
      }
      if (cancelled) {
        renderer.dispose();
        return;
      }

      const resize = () => {
        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        if (w > 0 && h > 0) renderer.resize(w, h, window.devicePixelRatio || 1);
      };
      resize();

      const videoEl =
        canvas.parentElement?.querySelector<HTMLVideoElement>(".horizon-video") ?? null;

      const tick = () => {
        frame = 0;
        if (cancelled || !running || document.hidden) return;
        tiltX += (goalX - tiltX) * 0.08;
        tiltY += (goalY - tiltY) * 0.08;
        canvas.style.setProperty("--tilt-x", `${tiltX.toFixed(2)}deg`);
        canvas.style.setProperty("--tilt-y", `${tiltY.toFixed(2)}deg`);
        renderer.render((performance.now() - start) / 1000);
        if (!live) {
          live = true;
          canvas.classList.add("is-live");
        }
        /* The recorded loop's pending play() can resolve after the
           first pause; keep it parked while the live layer owns the
           hero so two decoders never run stacked. */
        if (videoEl && !videoEl.paused) videoEl.pause();
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);

      const hero = canvas.closest<HTMLElement>(".hero");
      const fine = window.matchMedia("(pointer: fine)").matches;
      const onPointer = (event: PointerEvent) => {
        const nx = (event.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
        const ny = (event.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
        goalX = nx * 4;
        goalY = -ny * 3;
      };
      if (fine && hero) hero.addEventListener("pointermove", onPointer, { passive: true });

      const sizeObserver = new ResizeObserver(resize);
      if (canvas.parentElement) sizeObserver.observe(canvas.parentElement);

      const viewObserver = new IntersectionObserver(
        (entries) => {
          running = entries.some((entry) => entry.isIntersecting) && !document.hidden;
          if (running && frame === 0) frame = requestAnimationFrame(tick);
          if (!running) stopLoop();
        },
        { threshold: 0 },
      );
      viewObserver.observe(canvas);

      const onVisibility = () => {
        if (document.hidden) {
          stopLoop();
        } else if (running && frame === 0) {
          frame = requestAnimationFrame(tick);
        }
      };
      document.addEventListener("visibilitychange", onVisibility);

      const cleanup = () => {
        cancelled = true;
        stopLoop();
        sizeObserver.disconnect();
        viewObserver.disconnect();
        document.removeEventListener("visibilitychange", onVisibility);
        if (hero) hero.removeEventListener("pointermove", onPointer);
        renderer.dispose();
        canvas.classList.remove("is-live");
      };
      /* Stash cleanup on the element so the effect teardown below (which
         runs before the async setup resolves on early unmount) can still
         release the renderer exactly once. */
      (canvas as HTMLCanvasElement & { __horizonCleanup?: () => void }).__horizonCleanup =
        cleanup;
    })();

    return () => {
      cancelled = true;
      stopLoop();
      const cleanup = (
        canvas as HTMLCanvasElement & { __horizonCleanup?: () => void }
      ).__horizonCleanup;
      if (cleanup) {
        cleanup();
        (canvas as HTMLCanvasElement & { __horizonCleanup?: () => void }).__horizonCleanup =
          undefined;
      }
    };
  }, []);

  return <canvas ref={canvasRef} className="horizon-canvas" aria-hidden="true" />;
}
