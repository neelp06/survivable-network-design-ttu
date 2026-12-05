# Presentation slides: Results and Case Study

The team presents from PowerPoint (on SharePoint). This folder builds the **Results**, **Summary Stats** and **TTU Case Study** slides that used to live on the presentation website, so their charts and numbers carry over unchanged.

**Output:** `Results and Case Study slides.pptx` (5 slides). Copy them into the team deck with **Reuse Slides** or copy and paste ("Keep Source Formatting" keeps the colors).

| Slide | Content |
|---|---|
| 1 · Results · Speed | Runtime chart (log scale) with brute force's projected 9- and 10-site times dashed |
| 2 · Results · Cost | Extra-cost bars vs. the brute-force optimum (5–8 sites) and vs. the MST floor (10–50), whiskers ± 1 SD |
| 3 · Results · In numbers | Summary table: time (average, fastest–slowest) and extra cost (average ± SD, best, worst) |
| 4 · Case Study · all 54 buildings | Greedy vs. genetic campus maps and dollar costs |
| 5 · Case Study · main quad | Brute-force optimum vs. greedy, 7 buildings |

The charts are native PowerPoint charts (right-click → Edit Data still works). Speaker notes carry the details the website showed on hover and in its build steps.

**Rebuild** (after re-running `scripts/benchmark.py`):

```bash
cd presentation
npm install
pip install matplotlib
npm run build
```

- `build_results_slides.js` reads `results/raw_data/summary.json`; no number is typed in by hand.
- `make_case_maps.py` draws `img/*.png` from `data/ttu_full.json` and `data/ttu_quad7.json`, the solvers' saved campus answers (from `scripts/sim/run_solvers.py`, copied from the old `site/public/data/runs/`). The build checks that their costs match `summary.json`.
