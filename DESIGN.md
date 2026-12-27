---
name: Paper Mono (Editorial Dither)
colors:
  light:
    paper: "#EFDCD6"
    ink: "#221619"
    ink-soft: "#6C4146"
    line: "#C9ADA8"
    line-strong: "#6C4146"
  dark:
    paper: "#0E0A0B"
    ink: "#F3E3E0"
    ink-soft: "#B99FA3"
    line: "#46343B"
    line-strong: "#693A43"
typography:
  display:
    fontFamily: "Source Serif 4"
    role: "name, headings, body prose"
  data:
    fontFamily: "JetBrains Mono"
    fontSize: "0.72rem"
    letterSpacing: "0.14em"
    role: "micro-labels, nav, captions (uppercase)"
spacing:
  navH: "46px"
  unit: "4px"
---

# Paper Mono — Editorial Dither

One static page (`index.html`, no build step at view time). Skinplate in
light, void in dark — the nathwn colour tokens (skinplate / void plates) sampled from the profile portrait. The chapters share the page ground. The summary strip reverses ink and paper, and the horizon stays on void in both themes.

## Rules

- **0px radius everywhere.** `* { border-radius: 0 !important; }` is law.
- **1px hairlines, softened.** Row rules and chapter separators group
  content; vertical cell dividers were removed — whitespace groups, lines
  separate chapters only.
- **Serif display + mono metadata.** Source Serif 4 carries voice;
  JetBrains Mono carries labels (uppercase, wide tracking, tabular feel).
- **Live dither, client-side only.** The hero uses a precomputed event horizon
  with a seeded noise texture, pointer-reactive, capped near 30fps.
  No video, no pause button. It pauses internally offscreen, when the tab
  hides, under reduced-motion, or on reduced-data.
- **Two-state theme.** The button toggles Light/Dark only. Auto
  (`prefers-color-scheme`) is a silent backend default when nothing is
  stored; an explicit choice persists in `localStorage` (`nl-theme`) and
  supersedes it on the next open. Switching plays a random-threshold pixel
  wipe (grid capped at 220 columns).
- **Retro sprinkles, site-wide.** Square markers via CSS `::before`,
  blinking block cursors, striped download bars, checker dither strips at
  section boundaries, square scrollbars. No film-grain overlay — it was
  tried twice and removed; dither + strips carry the texture.
- **Performance contract** (`tests/perf-contract.test.ts`): hero and wipe
  grids capped, sections offscreen-skipped via `content-visibility`, dither
  drawn from a precomputed texture (no per-pixel noise at runtime).
- **Contrast floors** (`tests/design-floors.test.ts`): ink/paper ≥ 7:1,
  soft/paper ≥ 4.5:1 in both themes.

### Space law

One scale, 4px unit: 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 / 96 / 128 / 192.

- Chapter padding is orbital block padding: sections breathe at chapter
  scale; rows and cells tighten inside them.
- Proximity groups related items — whitespace groups, hairlines separate
  chapters only. No vertical cell dividers.
- The open-source shelf is full-width streaks, never boxed cards.

## Layout math

- Nav height is one token (`--nav-h: 46px`); the topbar is pinned to it and
  `html` carries the single `scroll-padding-block-start` offset.
- Hero plate stretches to the hero row height and the canvas flex-fills it
  (caption pinned to the row bottom), so no void opens under the figure.
  ≤899px the canvas stays aspect-locked 16/10 and JS derives height from
  width only, so resize cannot feedback-loop. Buffer capped at W≤220, H≤360.
- Breakpoints: 899px (hero stacks, aspect changes), 699px (rows single-flow),
  420px (brand year hides, nav compacts).
