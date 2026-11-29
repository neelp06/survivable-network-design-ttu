# Debrief: Brady (setup, results, case study)

## What was built
- **First genetic algorithm:** now `src/genetic/genetic_onebit.cpp`, implemented from Neel's design. Neel's random-key GA (`genetic.cpp`) has since replaced it, and the benchmark was rerun with it.
- **Benchmark:** `scripts/generator.py` and `scripts/benchmark.py`.
  - 30 random networks per size with fixed seeds; 723 runs in about 12 minutes with `--workers 4` on Neel's laptop *(old: about 8 minutes on the cloud VM)*.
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
**Title.** Introduce the question in one sentence and the team. The 3D campus behind you is TTU, wired by our GA.

**07 Setup.** "Every algorithm got the identical networks. That's 30 random networks per size, all from fixed seeds so anyone can reproduce them. Brute force ran up to 8 sites, the other two up to 50. We report time and cost separately, and we read times as ratios because times depend on the machine." (The current results come from a Windows laptop, 4 runs at a time. *Old: a shared cloud VM.*)

**08 Results.**
- Left chart: "Brute force's line shoots up: 78 seconds at 8 sites, and projected months by 10. Greedy stays near the floor, under a millisecond." *(Old run: 49 seconds at 8 sites.)*
- Right chart: "Up to 8 sites we know the true cheapest. The GA hit it every time; greedy averaged 10–18% more. Above 8 sites we compare against the minimum spanning tree, a floor nothing can beat, and the GA stays well below greedy."

**08 In numbers.** One sentence on how to read it, then move on.

**09 Case Study** (about 45 s; the 3D campus is behind the slide, four clicks)
1. Full campus, greedy (gold): $474,482 to connect all 54 buildings so no single cut breaks the network.
2. Click: the GA's network (pink): $406,777 on average over 30 seeds. Greedy costs about $68,000 (17%) more. *(Old GA: $410,521; greedy about $64,000 or 16% more.)*
3. Click: the camera flies to the main quad. Brute force's true cheapest: $42,250 (7 cables), and the GA found the same design.
4. Click: greedy on the quad, $53,830 (9 cables), 27% more.

**10 Discussion, limitations card.**

**11 Conclusion.**
- Brute force stops being practical at about 8 sites.
- The GA gave the best designs.
- Greedy trades money for speed.
- Hypothesis check: greedy was fast but not as close to optimal as we predicted.
