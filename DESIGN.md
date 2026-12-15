---
name: Deep Field Ledger
colors:
  ground: "#0E100E"
  ink: "#EDE8DC"
  ink-muted: "#AAA294"
  signal: "#D98A5B"
  on-signal: "#1C140E"
  measure: "#8FA98F"
  selection: "#D98A5B28"
  witness: "#D98A5B14"
typography:
  display:
    fontFamily: "Libre Bodoni"
    fontSize: "clamp(3.25rem, 12vw, 14rem)"
    lineHeight: "0.92"
    letterSpacing: "-0.01em"
  text:
    fontFamily: "Newsreader"
    fontSize: "1.0625rem"
    lineHeight: "1.6"
  data:
    fontFamily: "IBM Plex Mono"
    fontSize: "0.75rem"
    lineHeight: "1.45"
    letterSpacing: "0.06em"
spacing:
  unit: "4px"
  scale: [0, 4, 8, 12, 16, 24, 32, 48, 64, 96, 128]
radius:
  none: "0"
motion:
  quick: "140ms"
  base: "280ms"
  easing: "cubic-bezier(0.25, 0.8, 0.35, 1)"
---

# Deep Field Ledger — Night Workshop

## Idea

A ledger kept at night, on a workbench: grand by figure, exact by record.
The hero holds one full-viewport stellar singularity, dimmed under a
brightness scrim so its HUD text stays readable; beneath it the career is
a ruled catalog — figures, sparklines and repository rows separated by
hairlines, never boxes. One ember accent marks the live signal. The
singularity is the awe; the ledger is the truth.

The page refuses wallpaper nebulae behind text, gradient headline text,
glass panels, boxed cards, second navigations, and decoration where the
record should speak.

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
commit band, and the engagement spine. Open Source carries the npm
evidence — lifetime figure, per-package sparkline strip, GitHub activity
row — then the ruled tier ledger. Approach carries the practice prose,
the five-rule spec table, the facts row, and the credentials shelf
(Issuer · date per row, linking the committed credential URLs). Contact
asks and mails; the band stays void. Numbers is evidence, not a chapter.
Every figure derives from `src/content/`; no claim is retyped, and no
magnitude is invented. NDA-derived aggregates stay unnamed.

## Color

`src/styles/tokens.css` is the only place a color is written; a component
reads a token, never a hex. Dark-only by concept; `color-scheme: dark`
on `<html>` and a `theme-color` meta matching the ground.

- `ground` `#0E100E` — charcoal-green night bench: page and hero alike.
- `ink` `#EDE8DC` — warm paper: headings and body.
- `ink-muted` `#AAA294` — dim points: descriptions, meta lines.
- `signal` `#D98A5B` — the ember: section numerals, links, the surname
  line in the hero, live stat points, hover answers.
- `on-signal` `#1C140E` — ink on signal fills.
- `measure` `#8FA98F` — sage: giant figures and point art only, never
  body text.

Floors, asserted by `tests/design-floors.test.ts` from the live tokens:
ink ≥ 7:1, ink-muted ≥ 4.5:1, signal ≥ 4.5:1 against ground; on-signal
≥ 4.5:1 on its signal fill; measure ≥ 3:1, non-text and large text only.
Measured at the current tokens: ink 15.6:1, muted 7.6:1, signal 7.0:1,
measure 7.5:1, on-signal on signal 6.7:1.

## Type

Three OFL faces, self-hosted latin-subset woff2 with licence files in
`public/fonts/`, `font-display: swap`, no runtime font CDN:

| Role | Face | Where |
| --- | --- | --- |
| Display | Libre Bodoni (variable 400–700) | the name, chapter titles, figures |
| Text | Newsreader (variable, opsz 6–72) | running copy, row descriptions, prose |
| Data | IBM Plex Mono (400–600) | figures, coordinates, meta, labels |

No sans-serif anywhere. Figures are tabular (`tabular-nums`); headings
balance, prose runs pretty. The hero surname renders in the ember accent;
chapter titles carry a signal full stop. The cold beat opens in display
type, left-aligned at the field edge; the remaining lines run as text.

### Space law

One 4px scale only: 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 / 96. Proximity
decides the step: inside one group ≤16px, between groups 24–48px,
between chapters 64–96px. No gap above 96px inside a chapter, except the
hero's deliberate dark bands. A gap must separate two real groups.

**Ink, not boxes, is the clearance bar.** Between stacked text blocks the
ink-to-ink gap is the measure: ≥ 12px at ≥ 701px width, ≥ 10px at ≤ 700px,
verified with `Range.getClientRects()` in the geometry gate.

### Fluid geometry

No fixed layout sizing. `--gutter: 3vw` at every width; `--index-rail:
5vw` above 700 and `12vw` at ≤700. `.field` is `width: 100%` with
`padding-inline: var(--gutter)` — nav, hero beats, chapters and colophon
share that one box. Every chapter field keeps twelve tracks on four
named lines: `field-start`, `measure-start`, `aside-start`, `band-start`,
`field-end`. Heads, bodies and margins ride `subgrid`. Prose measure
caps (ch), type clamps and 44px touch targets stay; they are not layout
widths.

### Coordinate line and margin note

One mono data line per chapter, exactly `NN / LABEL / VALUE / DATE`,
derived in `src/content/coordinates.ts` from committed data; each date
is its value's own measured date. One margin note maximum per chapter,
at aside beside the head, folding below the body at ≤1100. The Open
Source note names the committed six-hour cron and the coverage gap
(published vs shown). Approach is intentionally bare: its facts line
already carries what a margin note would repeat.

## Sections

Work's band holds the commit figure and the hollow zero seal — the only
outline figure, with its stamp as real text. Open Source carries the
ruled data bands: the npm evidence and the repository ledger. Tier A's
rows are whole-row links; tier B's rows link only the name. Hairlines
only, no boxes; rows answer hover with an ember tint and underline.
Approach places prose at measure, the spec flush right, facts and data
full, then the credentials shelf as ruled rows. Contact mails at measure.

## Hero and motion

The still poster is the base paint, LCP and no-JS path, dimmed by a
brightness filter under the HUD. The recorded loop attaches only on
`(pointer: fine)`, `(min-width: 1100px)`, reduced-motion no-preference
and `saveData` off; it has no poster, `preload="none"`, and fades in over
280ms only while playing. The witness rings are the only perpetual
motion and still under reduced motion. The cold read reveals once on
first intersection. Nothing else loops; native scroll, no interception.

At ≤700 a fixed bottom dock carries 01–04 at 44px with a safe-area
reserve; it is the phone's only persistent chrome. Reduced motion is a
complete static document.

## Rules

- The ground is the only field; no panel or fill behind text. Open
  Source's featured entries are ruled rows, never boxed cards.
- Tokens are normative; prose explains and never overrides.
- One navigation (plus the phone dock); every chapter reachable from it.
- Content truth only: every figure comes from `src/content/`; a caveat
  sits beside the claim it qualifies; vanished repositories stay
  unlinked exactly as the probe snapshot logic dictates.
- The OG card regenerates from this law when the look changes.
