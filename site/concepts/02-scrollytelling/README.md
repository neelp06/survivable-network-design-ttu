# 02 · Scrollytelling

**Shell:** a NYT / Pudding style sticky-graphic story. The page scrolls vertically. Text "step" cards (left 40% of the screen) scroll past one persistent SVG graphic that stays pinned on the right 60%. Each step tells the graphic to change state, and the same 54 dots morph from one state to the next (GSAP attribute tweens):

1. **Title:** the real TTU campus (54 buildings from OpenStreetMap, with the genetic algorithm's survivable cable plan) next to the title card and team.
2. **The Question:** the 54 dots collapse into four offices A–D. Tree (cost 3) → one cable is cut in red and D goes dark → the fourth cable appears as a ring (cost 4), the long way round turns green and a signal dot travels it.
3. **Results:** the offices fly apart into the data points of the runtime chart (log scale, brute force dashing off to the projected 3.5 hours and 75 days). Next step: that chart slides to the top half and the cost chart (small multiples: vs. true cheapest at 5–8 sites, vs. MST floor at 10–50) draws in below.
4. **Conclusion:** the dots return to the campus, now drawn in GA pink, with GA $410,521 vs. greedy $474,482 as big numbers. Three numbered takeaways sit in the card.

Type: Libre Franklin throughout (900 for titles, 800 for headlines, 400 body at ≥ 22px), a newsroom grotesque. Palette: dark slate `#0d1117`, cards `#161c25` with a colored left rule that matches the step's subject. Brute force blue, GA pink, greedy gold, red only for the cut, green for "still connected". Motion language: continuous morphs, never cuts. Lines draw themselves in, and a thin gradient progress bar sits at the top.

Navigation: scroll, or ↓ / → / Space for the next step and ↑ / ← for the previous one (smooth-scrolls the next card to the centre). 1–4 jump to a section. `?capture=N` jumps to the last step of slide N with every tween set to its end state.

**Inspired by:** The Pudding, NYT "The Upshot" graphics, and Mike Bostock's "How to Scroll" sticky-graphic pattern.

**Pros (projector + PDF):** the audience watches the network *become* the chart, so the story holds together across slides. A single graphic keeps everyone's eyes in one place. It also works as a standalone web page people can scroll through after class.
**Cons:** 7 steps map onto 4 "slides", so the PDF shows only the final state of each section (the tree and the cut on slide 2 are not in its capture). Scroll-driven pages can stutter on weak classroom PCs, and a mouse-wheel flick can skip a step. Halving the graphic for two charts on slide 3 makes the axis labels smaller than on a dedicated chart slide.
