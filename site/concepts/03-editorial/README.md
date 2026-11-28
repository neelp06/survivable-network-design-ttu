# 03 · Editorial

**Shell:** a light-theme magazine feature. The four slides are four 1920×1080 "pages" on warm paper (`#f6f2e9`), stacked vertically on a darker desk and scaled to fit the screen. Scrolling snaps one page at a time, and →/↓/Space and ←/↑ move page by page (1–4 jump). Every page uses the same 12-column grid with 120 px margins and a running folio (section name, page number) over a heavy rule.

- **Cover:** a Fraunces 900 headline with a purple italic "at Tennessee Tech", a serif standfirst, a byline grid of the four team members and their roles, and a full-bleed figure of the real TTU campus: building footprints and the GA's survivable cable plan, from OpenStreetMap.
- **The Question:** the headline and a drop-cap explainer in the left column. Two captioned figures (Fig. 1a Tree, cost 3; Fig. 1b Ring, cost 4) sit on the right, and a pull line below. The figures are **interactive**: click any cable to cut or repair it, and the caption reports whether the network is still connected.
- **Results:** a newspaper graphics-desk treatment. The runtime chart is split into three small multiples (one per method, the other two ghosted in grey) on a shared log scale, with italic serif annotations and leader lines ("49 s at 8 sites", "≈ 75 days at 10 (projected)"). The extra-cost chart is two panels (vs. true cheapest at 5–8 sites, vs. MST floor at 10–50). A sidebar holds the pull-quote numbers **120/120** and **7,000×**.
- **Conclusion:** three ruled columns with big serif numerals, and below them a bar-chart case study (whole campus: GA $410,521 vs. greedy $474,482; 7-building quad: brute force = GA $42,250 vs. greedy $53,830).

Type: Fraunces (display, numerals, annotations in italic) with Public Sans for body, labels and ticks (body 24–30 px, ticks 22 px). Palette: ink `#17150f` on paper, a muted purple accent `#4f2d7f` for kickers. Brute force ink-blue `#2c5aa0`, GA magenta `#b42f78`, greedy ochre `#b67a00`, red only for a cut cable, green for "still connected". Motion: almost none. The page *is* the final state, and the only animation is the smooth snap between pages.

**Inspired by:** NYT / FT / Economist graphics-desk pages, Edward Tufte's small multiples, and print magazine features (drop caps, folios, pull numbers).

**Pros (projector + PDF):** every page is already a finished still, so `?capture=N` and PDF export match the live talk exactly. It also prints well (light background, low ink). It can carry the most information per slide without feeling cramped, and the annotations do the explaining, so the presenter doesn't have to.
**Cons:** a light background can wash out on a dim or washed-out classroom projector, and thin rules and grey ghost lines may vanish. Pages this dense invite the audience to read ahead of the speaker. It has the least "show": there are no builds or reveals for pacing.
