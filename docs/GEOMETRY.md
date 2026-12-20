# Geometry gate

`bun run check:geometry` proves the served `dist` build against the frozen contract in
`scripts/geometry/contract.yaml`. It builds when a source input is newer than `dist/index.html`,
serves `dist` on an ephemeral loopback port, runs `scripts/geometry/probe.mjs` over all 32
configs, prints the summary, and closes the listener in a `finally` block on both green and red.
No fixed port, no status file, no JSON left in the repo (the report goes to a temp dir removed
by the runner). CI stays a publisher: this gate is local only.

`bun run check` stays typecheck + build + tests. `bun run check:all` runs `check`, then
`check:geometry` as a separate step — not folded into vitest.

The probe measures settled layout: armed chapters carry the 480ms infall transform until they
settle on scroll, so the probe neutralises that animation transform (layout untouched) before
measuring every config. What is measured is the state a reader sees after scrolling, at every
width, including below the fold.

## Five invariants

| ID | Name | Measured | Expected |
| --- | --- | --- | --- |
| INV1 | no overlap | glyph-ink overlap depth between per-character ink rects of leaf text containers | 0; count only when vertical overlap > 1px and horizontal overlap > 0.5px |
| INV2 | no overshoot | visible box past the document box, plus uncontained `scrollWidth` overflow and field content outside its parent | 0 past the document (1px tolerance); `chapter-inner` content inside its section |
| INV3 | no divergence | left spread of `.ghost-numeral`, `.chapter-name`, `.debris-coordinate`; right edge delta of full-width blocks against `.chapter-inner` content right | <= 1.5px |
| INV4 | no mixing | vertical glyph-ink clearance between stacked blocks whose horizontal ink overlaps >= 50% of the narrower range | >= 1px at every width |
| INV5 | no occlusion | landed anchor heading ink against the fixed `.site-rail` and `.phone-dock` boxes | 0 overlap (0.5px tolerance) |

Ink is `Range.getClientRects()` per character of each direct text node, narrowed to glyph ink
with canvas `actualBoundingBoxAscent` / `actualBoundingBoxDescent`. Ancestor/descendant pairs and
hidden or zero-size elements are never compared. Tolerances live in `contract.yaml` under
`tolerances`. INV5 clicks every visible anchor in `.site-rail .rail-link` and
`.phone-dock .dock-link`, lets the scroll settle, then checks the landed heading.

INV3 is specified only where the asymmetric design claims one axis: the three chapter-head
lefts ride the `chapter-inner` edge, and the full-width blocks share its right edge. The hero
name rides the hero-plate gutter axis and is deliberately outside the agreement.

INV4's floor changed with the type system. The retired ledger's 12px/10px floors were not
carried into the Event Horizon direction (W2 §3): display figures at 0.9 leading with comma
descenders sit ~1–2px above their captions by design. The re-derived law is the no-touch
floor — stacked glyph ink never meets — asserted at >= 1px in `DESIGN.md`'s space law and in
`contract.yaml` together.

## Width matrix

Widths: 320, 360, 390, 430, 640, 768, 900, 1024, 1200, 1440, 1680, 1920, 2200, 2560, 3440, 3840.
Modes: `no-preference`, `reduce`. 16 x 2 = 32 configs. Viewport height by width: <= 430 -> 800;
<= 900 -> 1024; <= 1440 -> 900; <= 1920 -> 1080; <= 2560 -> 1440; above -> 2160.

## Exemptions: none

There are no INV1 exemptions. The retired zero-seal exemption (`span.seal-zero` +
`span.seal-stamp`) was deleted with the seal itself: its successor disc renders real text in
flow and needs no exception, and an exemption matching no shipped element is a dead exemption
that fails the gate.

Two exclusions are structural, not exemptions. aria-hidden decoration (the ghost numerals
layered behind their chapter headings by design) and visually-hidden text (the `.vh` heat
dates list, clipped assistive text) are non-visual ink and are excluded from the leaf set
INV1/INV4 compare. Overflow contained by an `overflow: hidden/clip` ancestor — the designed
ultra-width figure bleed, the hero media — is judged by its clipped visible box under INV2,
not by raw scroll overflow. If a future exemption is ever added, the probe counts real INV1
candidates it swallows; an exemption with zero hits across all configs is a dead exemption and
fails the gate (`DEAD EXEMPTION | ...` plus `DEAD_EXEMPTIONS=n` in the summary).

## Red proof

Exact command:

```sh
bun run check:geometry --inject=overlap
```

Expected on the current build (the port and JSON path are ephemeral):

```text
GEOMETRY PORT=<port> URL=http://127.0.0.1:<port>/
URL: http://127.0.0.1:<port>/  inject=overlap  configs=32
INV1 | div#root > main#main > section#horizon > div.hero-stage > div.hero-plate > div.debris-stack > p.debris-line "AI Forward Engineer · agenti" <> div#root > main#main > section#horizon > div.hero-stage > div.hero-plate > div.debris-stack > p.debris-data "Philippines" | 1440 | reduce | 3px ink overlap | 0 ink overlap (vertical tol 1px)
SUMMARY INV1=<n> INV2=0 INV3=0 INV4=<n> INV5=0 TOTAL=<n>
GEOMETRY PORT=<port> STOPPED
error: script "check:geometry" exited with code 1
```

Exit 1, a named INV1 row, and the stopped-port line are the proof. The clean run prints
`SUMMARY INV1=0 INV2=0 INV3=0 INV4=0 INV5=0 TOTAL=0` and exits 0. `--inject=edge`,
`--inject=occlude` and `--inject=all` fault the other surfaces the same way.
