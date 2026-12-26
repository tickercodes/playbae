# PlayBae design system

Subject: game night for two. Visual language comes from tabletop games: two
player colours facing off, discs, grids and cards, kept grown up through
restraint. Tokens live in `src/styles/global.css` (`:root`).

## Colour

| Token | Hex | Role |
| --- | --- | --- |
| Ink | `#231A2B` | Text, keycap edges, outlines |
| Paper | `#FBFAF8` | Page background |
| Cherry | `#D42E44` | Player one, primary actions (≥4.5:1 with white) |
| Cobalt | `#2343C7` | Player two, boards, links |
| Butter | `#FFCF3D` | "Your move", wins, selection, never decoration |
| Blush / Sky | `#FBE3E6` / `#E5E9FB` | Quiet tints for player-owned areas |

## Type

- **Calistoga** (display, 400 only): headings, game prompts, scores.
- **Atkinson Hyperlegible Next** (body): everything else.
- Scale: 14 · 18 · 21 · 24 · 36 · 48 · 64 px. Body measure ≤ ~75 characters.
- Sentence case everywhere. No all-caps eyebrow labels, no accent-coloured
  words inside headlines, no "A · B · C" meta strings, no "→" on links.

## Shape & depth

- Radii by hierarchy: panel 28, card 20, inner 14, control 12; chips are the
  only fully round controls.
- Interactive surfaces are **keycaps**: a 1.5px ink border and a solid bottom
  edge (`0 3px 0`) that collapses on press. Shadows are ink-tinted, never grey.

## Motion

- One orchestrated moment per page at most (the hero board's opening drop).
- Everything else answers an action: disc falls, marks draw in, cards flip or
  deal, scores bump, picks lock in. Game cards preview their own game on hover.
- Easing: `--ease-out` for responses, `--ease-fall` for gravity. No bounce.
- `prefers-reduced-motion` collapses all durations.
- Game views re-render through `src/lib/player/morph.ts`, so only changed
  nodes animate. Give a node a new `data-key` to force a fresh entrance.

## Checks

`npx impeccable detect src/` and `npx impeccable detect <url>` (Impeccable's
deterministic anti-pattern detector) should report zero findings.
