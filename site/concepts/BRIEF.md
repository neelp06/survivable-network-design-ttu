# Design concept brief (shared by every concept)

Goal: 12 fundamentally different **presentation shells** for our CSC 2400 final, so Brady can pick one (or mix) before the full site is rebuilt. A shell is the whole structure: how the audience moves through the talk, layout system, type, color, motion and how data is shown. It is not just a re-skin of the current site.

## Audience and setting
Non-technical classmates. Presented live on a classroom projector (1920×1080 or 1280×720), one presenter clicking forward. Also exported to PDF, so every slide must reach a still, final state.

## Build each concept as
- `site/concepts/NN-slug/index.html` (plus optional `style.css` / `main.js` in the same folder). Bare imports work through Vite: `import gsap from 'gsap'`, `import { ScrollTrigger } from 'gsap/ScrollTrigger'`, `import { SplitText } from 'gsap/SplitText'`, `import * as THREE from 'three'`. No other npm packages; draw charts with hand-written SVG. Google Fonts are allowed.
- **Exactly 4 slides**, each its own element with `data-slide="1".."4"`:
  1. **Title**: "Survivable Network Design at Tennessee Tech"; CSC 2400 · Design of Algorithms; team Nick (brute force), Neel (genetic algorithm), Christian (greedy), Brady (simulation, benchmarks & case study).
  2. **The Question**: "What is the cheapest network that still works after any one cable fails?" Show the idea visually. Four offices A–B–C–D on a square. A tree (3 cables, cost 3) breaks if one cable is cut. A ring (4 cables, cost 4) survives any one cut because the signal goes the long way around. Interactive is a bonus.
  3. **Results**: two charts from `site/public/data/benchmark.json` (fetch `/public/data/benchmark.json` or `../../public/data/benchmark.json`). (a) runtime vs. number of sites for each algorithm (brute force 5–8 sites; genetic and greedy 5–8 and 10–50). (b) extra cost vs. the benchmark (vs. brute force's optimum at 5–8 sites, vs. the MST floor at 10–50). Plain-language titles; the headline states the finding.
  4. **Conclusion**: three takeaways, below.
- Add a `README.md` in the folder: concept name, one-paragraph description of the shell (navigation model, layout, type pairing, palette, motion language), what's inspiring it, and pros/cons for a projector + PDF.
- Navigation: arrow keys / click must move between the 4 slides. Add `?capture=N` support: show slide N in its final state with no animation running (used for screenshots).

## Facts you may use (nothing else; never invent numbers)
- 723 benchmark runs; every answer re-checked to survive any single cut.
- Brute force: 49 s on average at 8 sites. Projected from the number of designs: about 3.5 hours at 9 sites, about 75 days at 10 (label as projected).
- Genetic algorithm: found the true cheapest design in 120 of 120 networks of 5–8 sites. Cheaper than greedy on 256 of 270 networks, tied on 14.
- Greedy: about 7,000× faster than the GA (under 1 ms on average even at 50 sites), but its designs cost 10–18% more on average.
- TTU campus (54 buildings, OpenStreetMap; costs are planning estimates): greedy $474,482 vs. GA $410,521 on average, about $64,000 (16%) more. 7-building quad: brute force and GA both found $42,250; greedy $53,830 (27% more).
- Takeaways: (1) Exact gets expensive fast: brute force stops being practical at about 8 sites. (2) The GA gave the best designs. (3) Greedy trades money for speed.
- Algorithm colors in the current site (you may change them per concept): brute force blue, genetic pink, greedy gold; red only for a cut cable.
- Campus building positions: `site/public/data/runs/ttu_full.json` (`nodes` with x/y/name; `results.genetic.chosen` / `results.greedy.chosen` are link lists as [i, j]).

## Rules
- No placeholder text, lorem ipsum or TBD. No invented data, quotes, logos or university branding that imitates official TTU marks (purple/gold colors are fine; no seal or logo).
- Text must be readable from the back of a classroom: body ≥ 22px at 1920×1080, high contrast.
- Don't modify anything outside your concept folders.

## Screenshots
Run the dev server from `site/`: `npx vite --port <your port> --strictPort` (each agent uses its own port). Capture every slide with Playwright (`require('playwright')`, `chromium.launch()`, viewport 1920×1080, deviceScaleFactor 1) at `http://localhost:<port>/survivable-network-design-ttu/concepts/NN-slug/?capture=N` (Vite serves the site under the GitHub Pages base path). Save to `build/concepts/NN-slug-N.png`. Look at each screenshot yourself and fix overlaps, overflow and unreadable text before you finish.
