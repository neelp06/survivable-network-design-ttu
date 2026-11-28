# 01 · Keynote

**Shell:** an Apple-keynote style horizontal deck. One fixed 1920×1080 stage is scaled to fit any screen, and the four slides sit on top of each other and cut with a soft 0.9 s dissolve. Each slide holds one idea set in enormous Inter Tight (800 weight for titles and stats, 600–700 for headlines) on near-black `#050506`. Presenter clicks (→, Space, Enter, or a click on the right of the screen) first step through that slide's **builds**, then move on to the next slide; ← steps back one build at a time.

- **Title:** a three-line title, gradient "at Tennessee Tech" (lavender → pink → gold), team row along the bottom.
- **The Question:** the question fills the screen alone. Next click: it shrinks to a headline and the tree (cost 3) appears. Next: a cable is cut in red and office D goes dark. Next: the ring (cost 4) appears with the same cut, the long way round lights up green and a signal dot travels it. Last click: the headline turns from the question into the answer, and the question stays above it in small grey type.
- **Results:** the runtime chart builds one line at a time: greedy, then the GA, then brute force shooting up past 49 s to the dashed projected 3.5 hours and 75 days. The last click draws in the cost chart. The headline states the finding.
- **Conclusion:** three huge colored stats (8 sites / 120 / 120 / 7,000×) build in one by one, each paired with a takeaway.

Palette: brute force blue `#4f9dff`, GA pink `#ff5ac8`, greedy gold `#ffc53d`, red `#ff453a` only for the cut cable, green `#30d158` for "still works". Motion language: dissolves between slides, fade-and-rise for builds, lines that draw themselves in.

**Inspired by:** Apple product keynotes (one statement per screen, huge type, black stage, builds on click) and Hans Rosling-style "watch the line" reveals.

**Pros (projector + PDF):** maximum contrast and type size, so it reads from the back row. The builds pace the talk and stop the audience reading ahead. The fixed stage looks the same at 1280×720 and 1920×1080. `?capture=N` shows each slide's final build, so the PDF gets complete slides.
**Cons:** the deck depends on the presenter clicking through builds, and the PDF loses the reveal drama. Very little room for detail: slide 3 has to carry two charts at once and is the busiest screen. Black backgrounds use a lot of toner if anyone prints the PDF.

Keys: → / Space / Enter = next build, ← = previous, 1–4 jump to a slide, Home / End.
