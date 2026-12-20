---
name: Event Horizon
colors:
  ground: "#000000"
  ink: "#F2EFE9"
  ink-muted: "#B8B2A7"
  signal: "#FFB37A"
  on-signal: "#000000"
  measure: "#7FB8E8"
  photon-bright: "#FFD9B0"
  rule: "#59595F"
  rule-strong: "#6B6B72"
typography:
  display:
    fontFamily: "Archivo"
    fontSize: "clamp(3.5rem, 13vw, 11rem)"
    lineHeight: "0.88"
    letterSpacing: "-0.02em"
  text:
    fontFamily: "Source Serif 4"
    fontSize: "1.0625rem"
    lineHeight: "1.65"
  data:
    fontFamily: "JetBrains Mono"
    fontSize: "0.75rem"
    lineHeight: "1.45"
    letterSpacing: "0.08em"
spacing:
  unit: "4px"
  scale: [0, 4, 8, 12, 16, 24, 32, 48, 64, 96, 128, 192]
radius:
  none: "0"
  disc: "50%"
  heat-cell: "2px"
motion:
  infall: "480ms"
  hover: "180ms"
  easing: "cubic-bezier(0.22, 1, 0.36, 1)"
---

# Event Horizon

## Idea

Gravity is the grid. The recorded singularity's optical centre is the
page centre of mass; sections sit at increasing orbital radius around
it, and type mass grows inward — the hero name largest, the Work
figures next, the contact email the terminal peak. Ground is pure
black everywhere; depth comes from type, rules and the recorded media
only. The ledger's ruled subgrid, coordinate hairline, HUD corner grid
and top bar are gone: a fixed left orbital rail on desktop, ghost
chapter numerals, a spiral-indent work stream, full-width open-source
streaks, and the email address itself as the giant contact link take
their place. One photon accent marks the live signal. The singularity
is the awe; the record is the truth.

The page refuses wallpaper nebulae behind text, gradient headline
text, glass panels, boxed cards, second navigations, hover-only
content, and decoration where the record should speak.

## Order

Weighted by consequence, ids included:

| NN | Chapter | Id | Coordinate |
| --- | --- | --- | --- |
| 01 | Work | `work` | the engagement count |
| 02 | Open Source | `oss` | the public repositories |
| 03 | Approach | `method` | the spec steps |
| 04 | Contact | `contact` | open |

Work opens with its measured outcome (`60 seconds → under 1 second`,
parsed from the engagement's own outcome sentence), then its lede, the
band figures with the contact disc, and the spiral-indent experience
stream. Open Source carries the npm evidence — lifetime figure,
counts-for line and coverage + cron footnote, the micros counters
strip, per-package streaks with sparklines, featured and index rows,
the heatmap with its text twin, and the stamp line. Approach carries
the practice prose, the aiPractice facts line, the spec key/value
list, the tenure readouts, and the credentials list. Contact puts the
email address itself on stage, the next-step line beneath it, and the
footer debris strip below. Numbers is evidence, not a chapter. Every
figure derives from `src/content/`; no claim is retyped, and no
magnitude is invented. NDA-derived aggregates stay unnamed.

## Color

`src/styles/tokens.css` is the only place a color is written; a
component reads a token, never a hex. Dark-only by concept;
`color-scheme: dark` on `<html>` and a `theme-color` meta matching the
ground. The one translucent surface on the page is the hero plate
(`rgb(0 0 0 / 0.85)`) behind the hero name and debris stack.

- `ground` `#000000` — pure black: page, theme-color, 404 and icon
  tile alike.
- `ink` `#F2EFE9` — primary text, hero name, chapter names.
- `ink-muted` `#B8B2A7` — secondary text, debris labels.
- `signal` `#FFB37A` — the photon accent: active rail dot, figures,
  sparkline stroke, selection ground. An author lift of the shader
  photon-ring tint for text use, not a sample of it.
- `on-signal` `#000000` — ink on signal fills.
- `measure` `#7FB8E8` — data ink: sparkline values, heat top-step
  twins. Likewise a lift of the shader blue haze.
- `photon-bright` `#FFD9B0` — focus core ring and selection text only.
- `rule` `#59595F` — decorative non-text separators; ghost-numeral
  fill. Decorative use only.
- `rule-strong` `#6B6B72` — structural non-text separators (rail rule,
  streak separators).

Floors, asserted by `tests/design-floors.test.ts` from the live
tokens: ink ≥ 7:1, ink-muted ≥ 4.5:1, signal ≥ 4.5:1 against ground;
on-signal ≥ 4.5:1 on its signal fill; measure ≥ 3:1;
`photon-bright` ≥ 7:1 on ground (15.80:1 measured; 9.05:1 as selection
text on the signal-at-28% composite); rules ≥ 3:1. Measured at the
current tokens: ink 18.30:1, muted 9.96:1, signal 11.98:1,
measure 9.92:1, photon-bright 15.80:1 on ground, on-signal on signal
11.98:1, rule 3.02:1, rule-strong 3.97:1. Selection is signal at 28%
over ground with photon-bright text. The heat ramp (cells only) runs
`#17171C` → `#FFB37A`; its low steps are below 3:1 and are never the
sole encoding — the heat dates/levels list is the mandatory text twin.

## Type

Three OFL faces, self-hosted latin-subset woff2 with licence files in
`public/fonts/`, `font-display: swap`, no runtime font CDN:

| Role | Face | Where |
| --- | --- | --- |
| Display | Archivo (variable wght 100–900 + wdth 62–125) | the name, chapter titles, figures, email |
| Text | Source Serif 4 (variable 200–900) | running copy, ledes, outcomes, prose |
| Data | JetBrains Mono (variable 100–800) | labels, values, dates |

Archivo expansion is the `wdth` variable axis on the one Archivo
family: display roles select the expanded instance with
`font-stretch: 125%`. There is no separate expanded family name and
one must never be invented. Only the Archivo variable file is
preloaded (it carries the hero-name LCP text); the other two load
through `swap`.

JetBrains Mono ships as one variable file (100–800) covering the 400
and 600 weights, accepted in place of two static files: the
distributor returned the identical latin file for both requested
static weights, so one variable file serves both roles at lower
total weight. This acceptance is recorded here; if a future reship
splits the statics, this paragraph and `fonts.css` change together.

Figures are tabular (`tabular-nums`). Hero name stacks given name and
family name on separate lines, uppercase, expanded. Chapter titles
carry a ghost numeral behind them (aria-hidden decoration) and the
mono debris coordinate line beneath. The cold beat opens in lede
type at a 36ch cap; no content is visible on hover alone, at any
width.

### Space law

One 4px scale only: 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 / 96 / 128 /
192. Proximity decides the step: inside one group ≤16px, between
groups 24–48px. Between chapters the orbital block padding steps
outward (`--orbit-1` … `--orbit-4`, 72px → 208px at full width).
A gap must separate two real groups.

**Ink, not boxes, is the clearance bar.** Between stacked text blocks
the ink-to-ink gap is the measure: stacked glyph ink never touches
(≥ 1px at every width). Display figures set at 0.9 leading with comma
descenders are the tightest case by design, sitting ~1–2px above
their captions; verified per glyph with `Range.getClientRects()` in
the geometry gate.

### Fluid geometry

No fixed layout sizing. `--gutter: clamp(20px, 4vw, 72px)` on every
width; chapter content rides `.chapter-inner` at `max-width: 1680px`,
centred, inside the gutter padding. On desktop (≥1100px) the fixed
left rail takes 11rem and `main` + footer offset by the same 11rem;
on tablet the rail collapses to a top strip; on phone a bottom dock
carries visible NN + label targets. Breakpoints: phone ≤699px,
tablet 700–1099px, desktop ≥1100px (also the hero-video gate),
ultra ≥1600px. At ultra widths the lifetime figure bleeds toward the
edge inside its section's `overflow: hidden`; prose stays put.
Every `var(--…)` referenced must be defined in `tokens.css` — an
undefined variable is a build defect, caught by the tests.

### Coordinate line and margin notes

One mono debris line per chapter under its title: `NN / LABEL /
VALUE / DATE`, derived in `src/content/coordinates.ts` from committed
data; each date is its value's own measured date. It renders at every
width. The Open Source coverage caveat and cron live in the mono
footnote under the lifetime figure; the Work margin (employer and
period, short and long forms together) sits in the chapter head; the
contact next-step line sits directly beneath the email link. Nothing
qualifying a claim hides at phone width.

## Sections

Work's band holds the commit figure with its short caption on phone
and long caption on desktop (both in the DOM, swapped by CSS), and
the disc successor: figure, label and stamp as real visible text
inside the one 50%-radius disc. The experience stream indents
0/24/48px on desktop, 0 on phone — placement only; same rows, same
order. Open Source is full-width streaks: package rows with the
sparkline as a horizontal band and its value as text; featured rows
whose accessible name is the visible name + claim + detail; index
rows as a two-column debris list; the heatmap cells stay decoration
beside the visually-hidden dates list and the visible heat note.
Approach places prose at measure with the facts line under it, the
spec as a two-column key/value list, the tenure/period/base readouts
below, then the credentials as real links. Contact is the email
address itself as the giant display link — no button chrome.

Radius is `0` everywhere except the disc and the rail active dot
(`50%`) and the heatmap cells (`2px`). There are no shadows except
the focus dual-ring, no CSS gradients, and no panel fills besides the
hero plate.

## Hero and motion

The still poster is the base paint, LCP and no-JS path: one
responsive poster (`srcset` desktop + phone candidates, `sizes=100vw`,
eager, high priority). The recorded loop attaches only on
`(pointer: fine)`, `(min-width: 1100px)`, reduced-motion
no-preference and `saveData` off; `preload="none"`, muted, looping,
and it fades in over the infall motion while playing. Legibility over
the media is the plate's job — there is no scrim. The descend cue
sits rotated on the tilt axis at the hero's lower right.

Motion is infall, not rotation: `--motion-infall` (480ms) settles
sections and the cold read as they cross centre; `--motion-hover`
(180ms, colour only) answers interactive elements. Hero parallax is
a ≤6vh desktop-only transform. The cold read arms at opacity 0.35
(never 0), reveals on any visible sliver, force-shows when taller
than the viewport, and has a 1500ms failsafe; no-JS and
reduced-motion paths show it immediately. Reduced motion is a
complete static document.

At ≤699px the fixed bottom dock carries visible NN + label at ≥44px
with a safe-area reserve; it is the phone's only persistent chrome.

## Manual brand regeneration

Three brand surfaces are **not** in the build chain; each regenerates
by hand when the look changes, and the regenerated output is
committed in the same change:

- OG card: `node scripts/gen-og.mjs` — reads the palette from
  `tokens.css` and this file's `name`, renders with the shipped
  Archivo / JetBrains Mono faces over the recorded poster on the
  black ground, and writes `public/og-image-2026-11-22-singularity.png`
  (the filename is coupled to `index.html`; keep it — see Rules).
- Favicon: `node scripts/gen-favicon.mjs` — rasterises
  `public/icon.svg` into `public/favicon.ico` (16/32/48 PNG entries).
- Sitemap: `node scripts/gen-sitemap.mjs` — writes
  `public/sitemap.xml` with the canonical `/` URL and the run date as
  `lastmod`.

## Rules

- The ground is the only field; no panel or fill behind text besides
  the hero plate. Open Source's featured entries are full-width
  streaks, never boxed cards.
- Tokens are normative; prose explains and never overrides.
- One navigation rail (plus the phone dock); every chapter reachable
  from it, with visible labels — never dots-only on phone.
- Content truth only: every figure comes from `src/content/`; a
  caveat sits beside the claim it qualifies; vanished repositories
  stay unlinked exactly as the probe snapshot logic dictates.
  `UNAVAILABLE` is never rendered as zero.
- The OG filename `og-image-2026-11-22-singularity.png` stays coupled
  across `gen-og.mjs` and every `index.html` reference; a rename
  edits all sites together or not at all.
- The OG card, favicon and sitemap regenerate from this law when the
  look changes (manual steps above — none of them runs in the build).

## Redesign addendum: live singularity (2026-12-16)

- Ground stays pure black `#000000`; the recorded singularity (poster + opt-in loop) stays the base paint and the no-JS path.
- A live WebGL canvas now fades over that chain after its first frame on capable devices — paused offscreen/hidden, absent under reduced motion, `saveData`, or WebGL2/float failure — with CSS-only pointer tilt and scroll zoom; shader optics unchanged.
- A fixed photon infall-progress hairline tracks scroll (decorative, `aria-hidden`) and ghost numerals drift on the block axis; stream/featured rows settle once with their chapters.
- The Work disc gains a dashed orbit ring turned by WAAPI (parked under reduced motion and offscreen) while figure/label/stamp stay real text. Ghost numerals render outline-only where `text-stroke` is supported.
- `chapter-inner` is a container-query context so streaks/spec adapt to field width, plus counter/readout hairline ticks, spec row rules, email photon sweep bar, plate corner ticks, rail active-dot pill, descend-cue photon hover, stable scrollbar gutter and thin dark scrollbar.
- The stylesheet still carries no keyframes and no time-based loops. Palette/type tokens, content truth, ids and navigation contracts above are unchanged.

## Gate

```gate
ignore: R09 span.out
```

- R09 on `span.out`: the outlined hero words are a text-stroke
  design — the stroke renders in full ink and stays legible in the
  rendered hero. Where `-webkit-text-stroke` is unsupported the
  `@supports` block does not apply and the words fall back to solid
  fill. The probe reads the transparent fill, not the stroke.
