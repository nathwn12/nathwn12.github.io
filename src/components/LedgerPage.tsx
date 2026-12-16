import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import HorizonVideo from "./HorizonVideo";
import HorizonCanvas from "./HorizonCanvas";
import ZeroSeal from "./ZeroSeal";
import { CountUp, Heatmap, Sparkline } from "./Instruments";
import {
  employer,
  experience,
  spineDate,
} from "../content/experience";
import {
  aiPractice,
  consequenceHeadline,
  consequenceLede,
  contactBlock,
  displayName,
  figures,
  heroRoleLine,
  locatedIn,
  name,
  spineStamp,
  statusLine,
  workBand,
  workFacts,
} from "../content/ledger";
import { coldRead, coordinates, type CoordinateKey } from "../content/coordinates";
import { fmt, renderable, signal, specLines } from "../content/signal";
import { formatThrough } from "../lib/open-source-stats";
import { UNAVAILABLE } from "../lib/signal-ledger";
import {
  featuredRows,
  indexRows,
  metaOf,
  workShelfIntro,
} from "../content/showcase";
import { CONTACT_EMAIL, CV_PATH, RESUME_PATH } from "../lib/contact";
import { credentials } from "../content/credentials";

const SECTIONS = [
  { id: "work", index: "01", label: "Work" },
  { id: "oss", index: "02", label: "Open Source" },
  { id: "method", index: "03", label: "Approach" },
  { id: "contact", index: "04", label: "Contact" },
] as const;

const PHONE_LABELS: Record<string, string> = {
  work: "Work",
  oss: "OSS",
  method: "Method",
  contact: "Contact",
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

export const figureOf = (row: {
  lifetime: number | null;
  lifetimeUnavailable: boolean;
  pushedAt: string | null;
}): string | null => {
  if (row.lifetimeUnavailable) return UNAVAILABLE;
  if (row.lifetime !== null) return row.lifetime.toLocaleString("en-US");
  if (!row.pushedAt) return null;
  const [, month, day] = row.pushedAt.split("-");
  const label = MONTHS[Number(month) - 1];
  return label && day ? `pushed ${Number(day)} ${label}` : `pushed ${row.pushedAt}`;
};

/* Chapter frame (W2 §6): ghost numeral (aria-hidden decoration) behind
   the h2, plus the mono debris coordinate line under the title.
   Coordinate value + date render at every width — the old <=700px
   hiding of CoordTail is fixed here, not carried over. */
function Chapter({
  id,
  index,
  label,
  children,
}: {
  id: CoordinateKey;
  index: string;
  label: string;
  children: ReactNode;
}) {
  const coord = coordinates[id];
  return (
    <section
      id={id}
      className={`chapter chapter-${id}`}
      aria-labelledby={`${id}-title`}
    >
      <div className="chapter-inner">
        <span className="ghost-numeral" aria-hidden="true">
          {index}
        </span>
        <div className="chapter-head">
          <h2 id={`${id}-title`} className="chapter-name">
            {label}
          </h2>
          <p className="debris-coordinate">
            {`${index} / ${label.toUpperCase()} / ${coord.value}`}
            {coord.date ? ` / ${coord.date}` : ""}
          </p>
          {id === "work" && coord.margin && (
            <p className="debris-sub">
              {coord.margin}
              {coord.marginLong ? ` · ${coord.marginLong}` : ""}
            </p>
          )}
        </div>
        {children}
      </div>
    </section>
  );
}

export default function LedgerPage() {
  /* No chapter is current at #horizon: initial state is none, and
     the scrollspy observer clears back to none on the horizon. */
  const [active, setActive] = useState<string | null>(null);
  const progressRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.title = `${name} — AI Forward Engineer`;
  }, []);

  /* Cold-read trap fix (W2 §7, normative): threshold 0 with a -10%
     rootMargin so any visible sliver reveals; armed opacity is 0.35
     in CSS, never 0; a height guard at arm time (re-measured after
     fonts load and on resize) shows immediately when the beat is
     taller than 0.95x viewport; a 1500ms failsafe from arm time;
     missing IntersectionObserver shows immediately. */
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cold = document.querySelector<HTMLElement>(".cold-read");
    if (!cold) return;
    const show = () => cold.classList.add("is-shown");
    const tooTall = () =>
      cold.getBoundingClientRect().height > 0.95 * window.innerHeight;
    if (typeof IntersectionObserver === "undefined") {
      show();
      return;
    }
    if (tooTall()) {
      show();
      return;
    }
    cold.classList.add("is-armed");
    const failsafe = window.setTimeout(show, 1500);
    const remeasure = () => {
      if (tooTall()) show();
    };
    if (document.fonts?.ready) {
      void document.fonts.ready.then(remeasure).catch(() => undefined);
    }
    window.addEventListener("resize", remeasure);
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          show();
          window.clearTimeout(failsafe);
          observer.disconnect();
          window.removeEventListener("resize", remeasure);
        }
      },
      { threshold: 0, rootMargin: "-10% 0px -10% 0px" },
    );
    observer.observe(cold);
    return () => {
      window.clearTimeout(failsafe);
      window.removeEventListener("resize", remeasure);
      observer.disconnect();
    };
  }, []);

  /* Infall settle (W2 §5): arm chapters, then settle each as it
     crosses the centre band. Transform only; JS-off and reduced
     motion never arm. */
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (typeof IntersectionObserver === "undefined") return;
    const chapters = Array.from(
      document.querySelectorAll<HTMLElement>(".chapter, .stream-row, .featured-row"),
    );
    if (chapters.length === 0) return;
    for (const chapter of chapters) chapter.classList.add("is-armed");
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-settled");
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0, rootMargin: "-10% 0px -10% 0px" },
    );
    for (const chapter of chapters) observer.observe(chapter);
    return () => observer.disconnect();
  }, []);

  /* Hero parallax (W2 §5): scroll-linked local drift, max 6vh,
     desktop only, transform only. Never on phone/tablet. */
  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)");
    const desktop = window.matchMedia("(min-width: 1100px)");
    const motionOk = window.matchMedia("(prefers-reduced-motion: no-preference)");
    const stack = document.querySelector<HTMLElement>(".horizon-stack");
    if (!stack || !fine.matches || !desktop.matches || !motionOk.matches) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const drift = Math.min(window.scrollY * 0.06, window.innerHeight * 0.06);
      const zoom = 1 + Math.min(window.scrollY / Math.max(1, window.innerHeight), 1) * 0.08;
      stack.style.transform = `translateY(${drift.toFixed(1)}px) scale(${zoom.toFixed(3)})`;
    };
    const onScroll = () => {
      if (frame === 0) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame !== 0) window.cancelAnimationFrame(frame);
      stack.style.transform = "";
    };
  }, []);

  /* Infall progress hairline + ghost-numeral drift (redesign): one rAF
     scroll handler, transform only, skipped under reduced motion. The
     progress fill is decorative (aria-hidden); the ghosts are
     aria-hidden decoration and drift on the block axis only. */
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ghosts = Array.from(
      document.querySelectorAll<HTMLElement>(".ghost-numeral"),
    );
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight,
      );
      const ratio = Math.min(1, Math.max(0, window.scrollY / max));
      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${ratio.toFixed(4)})`;
      }
      for (const ghost of ghosts) {
        const rect = ghost.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > window.innerHeight) continue;
        const centre = rect.top + rect.height / 2 - window.innerHeight / 2;
        const drift = Math.max(-28, Math.min(28, centre * -0.08));
        ghost.style.transform = `translateY(${drift.toFixed(1)}px)`;
      }
    };
    const onScroll = () => {
      if (frame === 0) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame !== 0) window.cancelAnimationFrame(frame);
      for (const ghost of ghosts) ghost.style.transform = "";
    };
  }, []);

  useEffect(() => {
    const sections = SECTIONS.map((section) =>
      document.getElementById(section.id),
    ).filter((node): node is HTMLElement => node !== null);
    const horizon = document.getElementById("horizon");
    const observed = [horizon, ...sections].filter(
      (node): node is HTMLElement => node !== null,
    );
    const lastId = sections[sections.length - 1]?.id;
    const atEnd = () =>
      window.scrollY + window.innerHeight >=
      document.documentElement.scrollHeight - 2;
    const observer = new IntersectionObserver(
      (entries) => {
        if (atEnd() && lastId) {
          setActive(lastId);
          return;
        }
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          setActive(entry.target.id === "horizon" ? null : entry.target.id);
        }
      },
      { rootMargin: "-40% 0px -55% 0px" },
    );
    for (const section of observed) observer.observe(section);
    const onScroll = () => {
      if (atEnd() && lastId) setActive(lastId);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const displayParts = displayName.split(" ");
  const givenName = displayParts[0] ?? "";
  const familyName = displayParts[displayParts.length - 1] ?? "";
  const mailSubject = encodeURIComponent("Role, system, or problem");
  const mailBody = encodeURIComponent(contactBlock.line);
  const ossCoord = coordinates.oss;

  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>

      <div ref={progressRef} className="infall-progress" aria-hidden="true" />

      <header className="site-rail" aria-label="Site">
        <a className="brand-mark" href="#horizon" aria-label="Back to the top">
          <img src="/brand/signature-glyph.svg" alt="" width={300} height={252} />
        </a>
        <nav className="rail-links" aria-label="Chapters">
          {SECTIONS.map((section) => (
            <a
              key={section.id}
              className="rail-link"
              href={`#${section.id}`}
              aria-current={active === section.id ? "true" : undefined}
            >
              <span aria-hidden="true">{section.index}</span>{" "}
              <span className="rail-label">{section.label}</span>
            </a>
          ))}
        </nav>
      </header>

      <nav className="phone-dock" aria-label="Chapters, phone">
        <div className="dock-links">
          <a
            className="dock-link"
            href="#horizon"
            aria-label="00 — Back to the top"
          >
            <span aria-hidden="true">00</span>{" "}
            <span aria-hidden="true">Top</span>
          </a>
          {SECTIONS.map((section) => (
            <a
              key={section.id}
              className="dock-link"
              href={`#${section.id}`}
              aria-label={`${section.index} — ${section.label}`}
              aria-current={active === section.id ? "true" : undefined}
            >
              <span aria-hidden="true">{section.index}</span>{" "}
              <span aria-hidden="true">{PHONE_LABELS[section.id]}</span>
            </a>
          ))}
        </div>
      </nav>

      <main id="main" tabIndex={-1}>
        <section id="horizon" className="hero" aria-labelledby="hero-name">
          <div className="hero-stage">
            <div className="horizon-stack">
              <HorizonVideo />
              <HorizonCanvas />
            </div>
            <div className="hero-plate">
              <p className="debris-eyebrow">Event horizon / portfolio / 2026</p>
              <h1 id="hero-name" className="hero-name">
                <span className="name-line">{givenName}</span>
                <span className="name-line">{familyName}</span>
              </h1>
              <div className="debris-stack">
                <p className="debris-line">{heroRoleLine}</p>
                <p className="debris-data">{locatedIn} · Remote</p>
                <p className="debris-line">{statusLine}</p>
                <p className="debris-data">{employer.period}</p>
              </div>
            </div>
            <a className="descend-cue" href="#work">
              <span>Descend to the record</span>
              <span aria-hidden="true">↓</span>
            </a>
          </div>
          <div className="cold-beat">
            <p className="cold-kicker">The record / cold read</p>
            <div className="cold-read cold-grid" data-cold>
              <p className="cold-headline">{coldRead[0] ?? ""}</p>
              <span className="cold-spine" aria-hidden="true" />
              <div className="cold-col">
                {coldRead.slice(1).map((line, index) => (
                  <section key={line}>
                    <p className="cold-note">
                      {`0${index + 1} — ${index === 0 ? "The systems" : "The record"}`}
                    </p>
                    <p>{line}</p>
                  </section>
                ))}
              </div>
            </div>
          </div>
        </section>

        <Chapter id="work" index="01" label="Work">
          <p className="consequence">{consequenceHeadline}</p>
          <p className="consequence-lede">{consequenceLede}</p>
          <div className="work-band">
            <div>
              <b className="work-figure">{workBand[0].figure}</b>
              <span className="work-caption">{workBand[0].label}</span>
              <span className="work-caption-long">{workBand[0].labelLong}</span>
            </div>
            <ZeroSeal figure={workBand[1].figure} label={workBand[1].label} />
          </div>
          <div className="stream">
            {experience.map((entry) => (
              <div
                className="stream-row"
                key={entry.id}
                data-closing={entry.id === "01" ? "true" : undefined}
              >
                <span className="stream-date">{spineDate(entry.date)}</span>
                {spineStamp(entry.id) && (
                  <span className="stream-stamp">{spineStamp(entry.id)}</span>
                )}
                <h3>{entry.name}</h3>
                <p className="stream-outcome">{entry.outcome}</p>
                <p className="stream-texture">{entry.texture}</p>
              </div>
            ))}
          </div>
          <div className="facts-line">{workFacts.join(" · ")}</div>
        </Chapter>

        <Chapter id="oss" index="02" label="Open Source">
          <p className="ticker-strip">{signal.ticker.join(" · ")}</p>
          <p className="oss-intro">{workShelfIntro}</p>

          <div className="lifetime-block">
            <CountUp value={renderable("npm.lifetime") ? signal.allTime : null} className="lifetime-figure" />
            <div className="flabel">npm downloads / lifetime</div>
            <div className="counts-for">
              <div className="flabel">What this counts</div>
              <p className="counts-line">Lifetime downloads across {signal.packages.length} npm packages — each strip below traces its own recent movement.</p>
            </div>
            <p className="coverage-footnote">
              {ossCoord.margin}
              {ossCoord.cron && <> <span className="cron-value">{ossCoord.cron}</span></>}
            </p>
          </div>

          <div className="counters-strip">
            <div className="counter">
              <CountUp value={renderable("github.commits") ? signal.github.commits : null} />
              <span className="counter-label">commits / 12 mo</span>
            </div>
            <div className="counter">
              <CountUp value={renderable("repos.published") ? signal.publicRepos : null} />
              <span className="counter-label">published repos</span>
            </div>
            <div className="counter">
              <CountUp value={renderable("github.contributions") ? signal.github.contributions : null} />
              <span className="counter-label">contributions / 12 mo</span>
            </div>
            <div className="counter">
              <CountUp value={renderable("github.pullRequests") ? signal.github.pullRequests : null} />
              <span className="counter-label">pull requests / 12 mo</span>
            </div>
            <div className="counter">
              <CountUp value={renderable("npm.packages") ? signal.packageCount : null} />
              <span className="counter-label">npm packages</span>
            </div>
          </div>

          <div className="streaks">
            {signal.packages.map((item) => (
              <div className="streak" key={item.name}>
                <div className="streak-name">
                  {item.name.split("/").map((part, i, parts) => (
                    <Fragment key={i}>
                      {i > 0 && <wbr />}
                      {part}
                      {i < parts.length - 1 && "/"}
                    </Fragment>
                  ))}
                </div>
                <Sparkline values={item.daily} />
                <div className="pval">{
                  item.renderable && item.allTime !== null
                    ? fmt(item.allTime)
                    : UNAVAILABLE
                }</div>
                <div className="streak-window">{item.window}</div>
              </div>
            ))}
          </div>

          <div className="featured-list">
            {featuredRows.map((row) => (
              <a
                className="featured-row"
                key={row.dir}
                href={row.vanished ? undefined : row.url}
                target={row.vanished ? undefined : "_blank"}
                rel={row.vanished ? undefined : "noreferrer"}
                aria-disabled={row.vanished ? "true" : undefined}
              >
                <span className="featured-head">
                  <span className="featured-name">{row.name}</span>
                  <span className="featured-claim">{row.claim}</span>
                </span>
                <span className="featured-detail">{row.detail}</span>
                <span className="featured-foot">
                  <span>{row.tech.join(" / ")}</span>
                  <span>{[figureOf(row), row.language].filter(Boolean).join(" · ")}</span>
                </span>
              </a>
            ))}
          </div>

          <div className="index-list">
            {indexRows.map((row) => (
              <div className="index-row" key={row.dir}>
                <span className="index-main">
                  {row.vanished ? (
                    <span>{row.name}</span>
                  ) : (
                    <a href={row.url} target="_blank" rel="noreferrer">
                      {row.name}
                    </a>
                  )}
                  {` · ${row.claim}`}
                </span>
                <span className="index-meta">{metaOf(row)}</span>
              </div>
            ))}
          </div>

          <div className="heat-block">
            <Heatmap />
            <div className="heat-note">{
              renderable("github.activity") ? signal.activityText : UNAVAILABLE
            }</div>
          </div>
          <div className="oss-stamp">
            {signal.stamp}
            {signal.newest.day !== null && (
              <>
                {" · provisional newest bucket "}
                <time dateTime={signal.newest.day}>
                  {formatThrough(signal.newest.day)}
                </time>
                {signal.newest.value !== null && renderable("npm.newest")
                  ? ` · ${fmt(signal.newest.value)} downloads`
                  : ` · ${UNAVAILABLE}`}
              </>
            )}
          </div>
        </Chapter>

        <Chapter id="method" index="03" label="Approach">
          <div className="method-prose">
            {aiPractice.sentences.map((sentence) => (
              <p key={sentence}>{sentence}</p>
            ))}
          </div>
          <div className="facts-line">{aiPractice.facts.join(" · ")}</div>
          <div className="spec-list">
            {specLines.map((line) => (
              <Fragment key={line.key}>
                <span className="spec-key">{line.key}</span>
                <span className="spec-value">{line.value}</span>
              </Fragment>
            ))}
          </div>
          <div className="readouts">
            <div>
              tenure<b>{figures.tenure}</b>
            </div>
            <div>
              period<b>{employer.period}</b>
            </div>
            <div>
              base<b>{locatedIn}</b>
            </div>
          </div>
          <div className="credentials-list">
            <h3>Credentials</h3>
            <ul>
              {credentials.map((credential) => (
                <li key={credential.id}>
                  <a href={credential.url} target="_blank" rel="noreferrer">
                    {credential.title}
                  </a>
                  <span className="credential-meta">
                    {credential.issuer} · {credential.date}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </Chapter>

        <Chapter id="contact" index="04" label="Contact">
          <p className="contact-line">{contactBlock.line}</p>
          <a
            className="email-link"
            href={`mailto:${CONTACT_EMAIL}?subject=${mailSubject}&body=${mailBody}`}
          >
            {CONTACT_EMAIL}
          </a>
          <p className="contact-next-step">{coordinates.contact.margin}</p>
        </Chapter>
      </main>

      <footer className="site-footer">
        <div className="footer-strip">
          <span className="footer-mark">NNL / event horizon / 2026</span>
          <a href="https://github.com/nathwn12" target="_blank" rel="noreferrer">GitHub</a>
          <a href="https://www.linkedin.com/in/nathaniel-nikolai-l-184181261/" target="_blank" rel="noreferrer">LinkedIn</a>
          <a href={RESUME_PATH}>Résumé</a>
          <a href={CV_PATH}>CV</a>
          <a href="https://github.com/nathwn12/nathwn12.github.io" target="_blank" rel="noreferrer">Source</a>
          <a href="/llms.txt" className="machine-summary">llms.txt</a>
        </div>
      </footer>
    </>
  );
}




