# 05 · Blueprint — engineering drawing set

**Shell.** The talk is a four-sheet drawing set ("SHEET 1/4 … 4/4"). Each slide is a navy blueprint sheet with a fine 24/120 px drafting grid, a double border with zone markers (1–8 across, A–D down) and a fixed **title block** in the lower-right corner (project, course, source, drawing name, sheet number) that updates as you page through. Content is laid out like a technical drawing: Detail A/B (tree vs. ring) with a dimension line ("COST 1 PER CABLE") and leader callouts ("CUT C–D", "ISOLATED", "SIGNAL TAKES THE LONG WAY"); Graph C/D annotated with leaders for 49 s, ≈3.5 h and ≈75 days (projected); a plan view of the 54-building TTU campus from OpenStreetMap footprints with the GA cable layout; and a 7-building quad detail (brute force = GA $42,250 vs. greedy $53,830), a "schedule of costs" table and general notes on the last sheet. Navigation: → / Space / click to advance, ← or a click on the left fifth to go back, Home/End, diamond pager bottom left. `?capture=N` gives the final static sheet.

**Type and color.** Barlow Condensed for lettering and titles, IBM Plex Mono for labels, notes and figures. Navy #0b2a55 with pale-cyan line work. Algorithms: brute force white thin line, genetic algorithm heavy cyan, greedy amber dashed/hatched. A red "redline" is used only for a cut cable.

**Motion.** A pen plotter: lettering fades in, then every SVG stroke draws itself (stroke-dashoffset) in sequence.

**Inspiration.** Architectural and mechanical drawing sheets, ISO title blocks, redline markups.

**Projector + PDF.** Pros: a dark, low-glare background with high-contrast cyan, white and amber reads well. The drawing idiom suits callouts, so the charts explain themselves. The title block gives every PDF page context on its own. Cons: it is dense, and with the title block, frame and grid there is less room for the content itself. The fine grid and thin dimension lines may vanish on a weak projector. Uppercase condensed headlines are slower to read than sentence case.

Files: `index.html`, `style.css`, `main.js`, `data.js` (loads `data/benchmark.json`, `data/runs/ttu_full.json`, `data/runs/ttu_quad7.json`).
