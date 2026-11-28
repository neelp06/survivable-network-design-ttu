# Presentation website

A keynote-style deck for the CSC 2400 final, with one slide per rubric item. A fixed 1920×1080 stage is scaled to fit any screen. Each slide reveals its points one click at a time. A 3D model of the TTU campus (`src/world.js`, built from OpenStreetMap footprints and the solvers' saved answers) appears behind the title and case-study slides, and the camera flies between views.

```bash
cd site && npm install && npm run dev
```

**Presenting:** **→**, Space or a click reveals the next point, then moves to the next slide. **←** goes back, **F** goes fullscreen, and **Home/End** jump to the first or last slide. `#N` in the URL opens slide N.

**Data:** every number on the Results, Summary and Case Study slides is read from `public/data/benchmark.json` (from `scripts/benchmark.py`) and `public/data/runs/*.json` (from `scripts/sim/run_solvers.py`).

**PDF:** `node ../scripts/export_pdf.mjs` builds the site and captures every slide fully built with `?capture=N` (or `?capture=N.S` for build S). It writes `build/presentation.pdf`.

**Design concepts:** `concepts/` holds the 13 design prototypes that were compared before this design was chosen (`concepts/BRIEF.md`).

**Deploy:** `.github/workflows/pages.yml` builds and publishes on pushes to `main`.

`src/sim.js` is the earlier interactive simulator. The deck no longer loads it; `src/world.js` replaced it.
