# 04 · Swiss — International Typographic Style

**Shell.** Four full-bleed white posters on a strict, visible modular grid: 12 columns (96 px margins, 24 px gutters) × 8 rows of 120 px, drawn as hairlines behind the content. Every block snaps to the grid and is set flush-left and asymmetric. A meta strip under a 4 px rule repeats on each slide (project / section / note / `01 / 04`). Navigation is linear: → / Space / click to advance, ← or a click on the left fifth to go back, Home/End, and a small bar pager at bottom right. `?capture=N` shows slide N in its final state with no motion.

**Type and color.** Inter Tight only, at extreme size contrast: 184 px title, 220–560 px numerals used as objects (the red **1** cable on the title, **3** and **4** cable counts, **8**, **120/120** and **7,000×** in the conclusion), against 22–30 px text. Red (#e30613), black and white only. In the charts the algorithms are told apart by line style and weight: brute force is a thin black line with hollow dots (dotted where projected), greedy is a heavy dashed black line or black bars, and the genetic algorithm is the one red accent.

**Motion.** Hard-edged wipes from the left, staggered in reading order (WAAPI, ≈0.6 s). Nothing moves once a slide is in.

**Inspiration.** Josef Müller-Brockmann's concert posters, Emil Ruder, and the Neue Grafik grid diagrams.

**Projector + PDF.** Pros: very high contrast, huge type, and the numbers read from the back row. White backgrounds survive washed-out projectors, and every still frame looks deliberate. Cons: the white background is bright in a dark room. With black/red only you can't tell the algorithms apart by color, so the charts depend on direct labels and line style. The visible grid can disappear on a dim projector, which is harmless but loses some of the effect.

Files: `index.html`, `style.css`, `main.js`, `data.js` (loads `data/benchmark.json`).
