# Deck architecture (phase 4)

The template in `assets/deck-template/` implements all of this; copy it, then fill slides.

## Stage
- One `#stage` of 1920×1080 CSS px, `position:absolute; transform-origin:0 0`, scaled with
  `translate((W-1920s)/2, (H-1080s)/2) scale(s)`, `s = min(W/1920, H/1080)`. Never centre
  a scaled stage with grid/flex `place-items:center`: an oversized grid item is aligned to
  the start, so the scaled stage drifts off-screen at projector sizes.
- Author every size in stage pixels. Body text ≥ 26px, headlines 60–120px.

## Slides and builds
- `<section class="slide" data-slide="id" data-title="…" data-steps="K">`; one slide has
  `.on`; slides dissolve (opacity .8s).
- `data-b="k"`: element appears at build k (hidden with `.off` below k).
- `data-only="k"`: element shown only at build k (for a panel that changes per click).
- `hooks[id](step)`: per-slide JS for anything richer (SVG demos, chart lines drawing on,
  code lines lighting up).
- Keys: → / Space / Enter / click = next build then next slide; ← = back; F = fullscreen;
  Home/End. `#N` deep-links. Ignore clicks on interactive elements.

## Capture mode (PDF)
- `?capture=N` = slide N at its last build; `?capture=N.S` = build S. Capture mode adds
  `html.capture`, disables transitions/animations, and resolves `window.__ready` after
  data, fonts and any WebGL scene have rendered.
- `window.__deck.pages` lists PDF pages; `data-pdf-steps="1,3"` on a slide adds a page per
  listed build (use it where the builds tell a story, e.g. before/after).
- `scripts/export_pdf.mjs` loads each page fresh, waits for `__ready`, screenshots
  1920×1080, and joins PNGs into one 16:9 PDF.

## Optional world layer
A full-window `<canvas>` behind the stage (Three.js or any renderer) that fades in only on
slides with `class="world"` and `data-world="pose"` / `data-world-steps="a,b,c"`; the engine
calls `world.go(pose)` per build and `start()/stop()` the render loop so other slides cost
nothing. Projected HTML labels live in a full-window layer outside the stage (they're in
window coordinates). Use `preserveDrawingBuffer` in capture mode; headless Chromium needs
`--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader`.

## Charts
- Every value comes from the data file; derived values (projections, differences) are
  computed in code from it, never typed in.
- Title = what is plotted in plain words; slide headline = the finding.
- Log scales get human tick labels (1 µs, 1 ms, 1 sec, 1 min, 1 hour, 1 day).
- Direct labels at line ends; ≤ 2 annotations per chart; projected points dashed and
  hollow, in a shaded "projected" band.
- Build order: one series per click, the surprising one last.
- Validate the categorical palette with `dataviz`'s validator against the stage background;
  carry the same colour per entity through text, charts and the world layer. Reserve red
  for failure (cut/broken), green for survives/ok, always with a second cue (dashes, ✕/✓).

## Summary statistics
If the rubric asks for them, add a table slide: mean ± sd, best, worst per condition, with
a one-line note saying what "extra"/"gap" is measured against.
