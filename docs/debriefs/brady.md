# Debrief: Brady (setup, results, case study)

## What was built
- **Genetic algorithm:** `src/genetic/genetic.cpp`, implemented from Neel's design.
- **Benchmark:** `scripts/generator.py` and `scripts/benchmark.py`.
  - 30 random networks per size with fixed seeds; 723 runs in about 8 minutes.
  - Every answer is re-checked for bridges.
  - Output goes to `results/raw_data/` and `site/public/data/benchmark.json`.
- **Correctness checks:** `tests/check_solvers.py` (`make test`). All three solvers solve the square, and on 10 random networks neither heuristic beats brute force.
- **Website changes:**
  - Results charts and the summary table, drawn from the benchmark data.
  - Separate Discussion and Conclusion slides.
  - Big-O lines on the algorithm slides.
  - A new colour scheme: blue = brute force, pink = genetic, gold = greedy, red only for a cut cable.
  - Projector-sized text in presentation mode.
- **PDF export:** `node scripts/export_pdf.mjs`, which writes `build/presentation.pdf`.
- **Cost figures:** the web sources in `docs/cost_model.md` could not be reached from the build environment, so the case-study slide labels the dollars as planning estimates.

## Your slides
**Title.** Introduce the question in one sentence and the team.

**07 Setup.** "Every algorithm got the identical networks. That's 30 random networks per size, all from fixed seeds so anyone can reproduce them. Brute force ran up to 8 sites, the other two up to 50. We report time and cost separately, and we read times as ratios because it was a shared cloud machine."

**08 Results.**
- Left chart: "Brute force's line shoots up: 49 seconds at 8 sites, and projected months by 10. Greedy stays near the floor, under a millisecond."
- Right chart: "Up to 8 sites we know the true cheapest. The GA hit it every time; greedy averaged 10–18% more. Above 8 sites we compare against the minimum spanning tree, a floor nothing can beat, and the GA stays well below greedy."

**08 In numbers.** One sentence on how to read it, then move on.

**09 Case Study** (about 45 s live)
1. Show the 7-building quad. Brute force and the GA both pick the same $50,603 design; greedy needs $64,618.
2. Click a cable to show the network still works.
3. Switch to the full campus: the GA saves about $75,000 over greedy.

**10 Discussion, limitations card.**

**11 Conclusion.**
- Brute force stops being practical at about 8 sites.
- The GA gave the best designs.
- Greedy trades money for speed.
- Hypothesis check: greedy was fast but not as close to optimal as we predicted.
