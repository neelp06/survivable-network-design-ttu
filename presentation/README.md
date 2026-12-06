# Presentation slides: Results and Case Study

The team presents from PowerPoint (on SharePoint). This folder builds the **Results**, **Summary Stats** and **TTU Case Study** slides that used to live on the presentation website, so their charts and numbers carry over unchanged.

**Outputs**

- **`Survivable Network Design at TTU.pptx`**: the team deck with the updated slides already in it. Start from this file. It is built from `original/Survivable Network Design at TTU.pptx`, a copy of the SharePoint deck, by `integrate_into_deck.py`, which changes only these slides:
  - The single Results slide (both charts side by side) becomes two slides in the deck's dark theme. **Results · Speed** adds plain time labels (1 µs … 3.2 years), the shaded projected 9–10-site band and value cards. **Results · Cost** splits the two reference points (brute-force optimum, MST floor) into separate charts with ± 1 SD whiskers and the "true cheapest in 120 of 120" note.
  - On the two case-study slides, the cables greedy added to patch its tree are now dashed, and the greedy captions say so.
  - Everything else (theme, the Results · In numbers table, other slides, notes) is left as it was. The table's numbers were checked against `summary.json` and match.
- `Results and Case Study slides.pptx`: the same results as 5 stand-alone light-theme slides, for use outside the deck.

If the deck on SharePoint changes, download it over `original/Survivable Network Design at TTU.pptx` and run `npm run deck`.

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
npm run build    # stand-alone slides and the merged deck
```

- `npm run deck` rebuilds only the merged deck: `node build_results_slides.js --deck` writes the dark Speed and Cost slides to `build/`, and `integrate_into_deck.py` swaps them in. It finds slides by their text, not by number, and stops with an error if the case-study maps no longer line up with the solver output.
- `build_results_slides.js` reads `results/raw_data/summary.json`; no number is typed in by hand.
- `make_case_maps.py` draws `img/*.png` from `data/ttu_full.json` and `data/ttu_quad7.json`, the solvers' saved campus answers (from `scripts/sim/run_solvers.py`, copied from the old `site/public/data/runs/`). The build checks that their costs match `summary.json`.
