import { Fragment, useEffect, useState, type ReactNode } from "react";
import HorizonVideo from "./HorizonVideo";
import ZeroSeal from "./ZeroSeal";
import WitnessMark from "./WitnessMark";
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
import { coldRead, coordinates, type Coordinate, type CoordinateKey } from "../content/coordinates";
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

/** Four chapters, weighted by consequence: the employment record, the public
 *  record, the method, the ask. The npm figures are evidence inside Open Source,
 *  not a chapter of their own. */
const SECTIONS = [
  { id: "work", index: "01", label: "Work" },
  { id: "oss", index: "02", label: "Open Source" },
  { id: "method", index: "03", label: "Approach" },
  { id: "contact", index: "04", label: "Contact" },
] as const;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

/** The numbers cell: a real download count, else the probe's last push. */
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

/** The tail carries the value always, and the date only when one is known. */
export function CoordTail({ coord }: { coord: Coordinate }) {
  return (
    <span className="coord-tail">
      {` / `}
      <span className="coord-value">{coord.value}</span>
      {coord.date ? (
        <>
          {` / `}
          <span className="coord-date">{coord.date}</span>
        </>
      ) : null}
    </span>
  );
}

function Cluster({
  id,
  index,
  label,
  variant,
  active,
  ornament,
  headContent,
  children,
}: {
  id: CoordinateKey;
  index: string;
  label: string;
  variant: string;
  active: string;
  ornament?: ReactNode;
  headContent?: ReactNode;
  children: ReactNode;
}) {
  const coord = coordinates[id];
  return (
    <section
      id={id}
      className={active === id ? `chapter ${variant} is-active` : `chapter ${variant}`}
      aria-labelledby={`${id}-title`}
    >
      {ornament}
      <div className="field">
        <div className="ch-head">
          <span className="ch-coordinate">
            <span className={active === id ? "ch-num is-active" : "ch-num"}>
              {index}
            </span>
            {` / ${label.toUpperCase()}`}
            <CoordTail coord={coord} />
          </span>
          <h2 id={`${id}-title`} className="ch-name">
            {label}
          </h2>
          {headContent}
        </div>
        <div className={`v-body ${variant}`}>{children}</div>
        {coord.margin && (
          <p className="chapter-margin">
            {coord.marginLong ? (
              <>
                <span className="margin-short">{coord.margin}</span>
                <span className="margin-long">{coord.marginLong}</span>
              </>
            ) : (
              coord.margin
            )}
            {coord.cron && <> <span className="cron-value">{coord.cron}</span></>}
          </p>
        )}
      </div>
    </section>
  );
}

export default function LedgerPage() {
  const [active, setActive] = useState<string>("work");

  useEffect(() => {
    document.title = `${name} — AI Forward Engineer`;
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cold = document.querySelector<HTMLElement>(".cold-read");
    if (!cold) return;
    cold.classList.add("is-armed");
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          cold.classList.add("is-shown");
          observer.disconnect();
        }
      },
      { threshold: 0.9 },
    );
    observer.observe(cold);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const sections = SECTIONS.map((section) =>
      document.getElementById(section.id),
    ).filter((node): node is HTMLElement => node !== null);
    const lastId = sections[sections.length - 1]?.id;
    // The narrow 40–45% band cannot reach the final chapter when the page
    // bottoms out above it, so the end of the page belongs to the last section.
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
          if (entry.isIntersecting) setActive(entry.target.id);
        }
      },
      { rootMargin: "-40% 0px -55% 0px" },
    );
    for (const section of sections) observer.observe(section);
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

  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>

      <header className="lab-nav" aria-label="Site">
        <div className="field">
          <a className="mark" href="#horizon" aria-label="Back to the top">
            <img src="/brand/signature-glyph.svg" alt="" width={300} height={252} />
          </a>
          <nav className="links" aria-label="Chapters">
            {SECTIONS.map((section) => (
              <a
                key={section.id}
                href={`#${section.id}`}
                aria-current={active === section.id ? "true" : undefined}
              >
                <span aria-hidden="true">{section.index}</span>{" "}
                {section.label}
              </a>
            ))}
          </nav>
          <span className="nav-ticker" aria-hidden="true">
            {signal.ticker.join(" · ")}
          </span>
        </div>
      </header>

      <nav className="spine" aria-label="Chapters, phone">
        {SECTIONS.map((section) => (
          <a
            key={section.id}
            href={`#${section.id}`}
            aria-label={`${section.index} — ${section.label}`}
            aria-current={active === section.id ? "true" : undefined}
          >
            <span>{section.index}</span>
          </a>
        ))}
      </nav>

      <main id="main" tabIndex={-1}>
        <section id="horizon" className="hero" aria-labelledby="hero-name">
          <div className="beat beat-one">
            <WitnessMark className="witness-hero" />
            <HorizonVideo />
            <div className="hero-hud">
            <div className="hud hud-name">
              <p className="eyebrow data">Event horizon / portfolio / 2026</p>
              <h1 id="hero-name">
                <span className="name-line">{givenName}</span>
                <span className="name-line">{familyName}</span>
              </h1>
            </div>
            <div className="hud hud-role">
              <p className="eyebrow data">Role</p>
              <p>{heroRoleLine}</p>
              <p className="data">{locatedIn} · Remote</p>
            </div>
            <div className="hud hud-status">
              <p className="eyebrow data">Status</p>
              <p>{statusLine}</p>
              <p className="data">{employer.period}</p>
            </div>
            <a className="hud hud-scroll data" href="#work">
              <span className="scroll-line" aria-hidden="true" />
              <span>Descend to the record</span>
              <span aria-hidden="true">↓</span>
            </a>
            </div>
          </div>
          <div className="beat beat-cold">
            <WitnessMark className="witness-cold" />
            <div className="field">
              <div className="cold-read" data-cold>
                {coldRead.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </div>
            </div>
          </div>
        </section>

        <Cluster
          id="work"
          index="01"
          label="Work"
          variant="pc"
          active={active}
          headContent={
            <>
              <p className="consequence">{consequenceHeadline}</p>
              <p className="consequence-lede">{consequenceLede}</p>
              <div className="band">
                <div>
                  <b>{workBand[0].figure}</b>
                  <span>
                    <span className="band-caption">{workBand[0].label}</span>
                    <span className="band-caption-long">{workBand[0].labelLong}</span>
                  </span>
                </div>
                <ZeroSeal figure={workBand[1].figure} label={workBand[1].label} />
              </div>
            </>
          }
        >
          <>
            <div className="spine">
              {experience.map((entry) => (
                <div
                  className="node"
                  key={entry.id}
                  data-closing={entry.id === "01" ? "true" : undefined}
                >
                  <span className="date">{spineDate(entry.date)}</span>
                  {spineStamp(entry.id) && (
                    <span className="stampfig">{spineStamp(entry.id)}</span>
                  )}
                  <div className="node-body">
                    <h3>{entry.name}</h3>
                    <p className="out">{entry.outcome}</p>
                    <p className="tex">{entry.texture}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="facts">{workFacts.join(" · ")}</div>
          </>
        </Cluster>

        <Cluster id="oss" index="02" label="Open Source" variant="wc sa" active={active}>
          <p className="intro">{workShelfIntro}</p>

          <div className="top">
            <div className="counts-for">
              <div className="flabel">What this counts</div>
              <p className="counts-line">Lifetime downloads across {signal.packages.length} npm packages — each strip below traces its own recent movement.</p>
            </div>
            <div className="lifetime">
              <CountUp value={renderable("npm.lifetime") ? signal.allTime : null} className="figure" />
              <div className="flabel">npm downloads / lifetime</div>
            </div>
          </div>

          <div className="strip">
            {signal.packages.map((item) => (
              <div className="cell" key={item.name}>
                {/* A slash is a legal wrap point, but Chrome does not break
                    there by default. Mark it explicitly so the scoped name
                    wraps at the slash instead of overflowing its cell. */}
                <div className="pname">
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
              </div>
            ))}
          </div>

          <div className="ledger">
            {featuredRows.map((row) => (
              <a
                className="tier-a"
                key={row.dir}
                href={row.vanished ? undefined : row.url}
                target={row.vanished ? undefined : "_blank"}
                rel={row.vanished ? undefined : "noreferrer"}
                aria-disabled={row.vanished ? "true" : undefined}
              >
                <span className="a-head">
                  <span className="a-name">{row.name}</span>
                  <span className="claim a-claim">{row.claim}</span>
                </span>
                <span className="a-detail">{row.detail}</span>
                <span className="a-foot">
                  <span>{row.tech.join(" / ")}</span>
                  <span>{[figureOf(row), row.language].filter(Boolean).join(" · ")}</span>
                </span>
              </a>
            ))}
            {indexRows.map((row) => (
              <div className="tier-b" key={row.dir}>
                <span className="b-main">
                  {row.vanished ? (
                    <span className="b-name">{row.name}</span>
                  ) : (
                    <a href={row.url} target="_blank" rel="noreferrer">
                      {row.name}
                    </a>
                  )}
                  {` · ${row.claim}`}
                </span>
                <span className="b-meta">{metaOf(row)}</span>
              </div>
            ))}
          </div>

          <div className="lower">
            <div className="micros">
              <div className="micro">
                <CountUp value={renderable("github.commits") ? signal.github.commits : null} />
                <span>commits / 12 mo</span>
              </div>
              <div className="micro">
                <CountUp value={renderable("repos.published") ? signal.publicRepos : null} />
                <span>published repos</span>
              </div>
              <div className="micro">
                <CountUp value={renderable("github.contributions") ? signal.github.contributions : null} />
                <span>contributions / 12 mo</span>
              </div>
              <div className="micro">
                <CountUp value={renderable("github.pullRequests") ? signal.github.pullRequests : null} />
                <span>pull requests / 12 mo</span>
              </div>
              <div className="micro">
                <CountUp value={renderable("npm.packages") ? signal.packageCount : null} />
                <span>npm packages</span>
              </div>
            </div>
            <div>
              <div className="heat">
                <Heatmap />
              </div>
              <div className="hnote">{
                renderable("github.activity") ? signal.activityText : UNAVAILABLE
              }</div>
            </div>
          </div>
          <div className="stamp">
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
        </Cluster>

        <Cluster id="method" index="03" label="Approach" variant="ma" active={active}>
          <div className="prose">
            {aiPractice.sentences.map((sentence) => (
              <p key={sentence}>{sentence}</p>
            ))}
          </div>
          <div className="facts">{aiPractice.facts.join(" · ")}</div>
          <div className="spec">
            {specLines.map((line) => (
              <div className="sline" key={line.key}>
                <span className="sk">{line.key}</span>
                <span className="sv">{line.value}</span>
              </div>
            ))}
          </div>
          <div className="dl">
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
        </Cluster>

        <Cluster id="contact" index="04" label="Contact" variant="ca" active={active} ornament={<WitnessMark className="witness-contact" />}>
          <p className="line">{contactBlock.line}</p>
          <a
            className="mail"
            href={`mailto:${CONTACT_EMAIL}?subject=${mailSubject}&body=${mailBody}`}
          >
            {CONTACT_EMAIL}
          </a>
        </Cluster>
      </main>

      <footer className="colophon">
        <WitnessMark className="witness-footer" />
        <div className="field">
          <span className="data">NNL / event horizon / 2026</span>
          <p className="colophon-links data">
            <a href="https://github.com/nathwn12" target="_blank" rel="noreferrer">GitHub</a>
            <a href="https://www.linkedin.com/in/nathaniel-nikolai-l-184181261/" target="_blank" rel="noreferrer">LinkedIn</a>
            <a href={RESUME_PATH}>Résumé</a>
            <a href={CV_PATH}>CV</a>
            <a href="https://github.com/nathwn12/nathwn12.github.io" target="_blank" rel="noreferrer">Source</a>
            <a href="/llms.txt" className="machine-summary">llms.txt</a>
          </p>
        </div>
      </footer>
    </>
  );
}
