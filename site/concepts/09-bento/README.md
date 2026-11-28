# 09 · Bento

**Shell.** A product-launch keynote in the style of Linear and Apple. Every slide is a 12 × 6 **bento grid** of rounded glass cards of different sizes: a hero card, big-number cards, mini-chart cards and one large visual. The audience reads each slide as a set of tiles instead of a wall of text. Slide 1: a hero title card (with the GA's campus network drawn faintly behind it), "723" benchmark-runs and "54" buildings cards, and four teammate cards. Slide 2: the question as a giant hero tile, tree vs. ring visual tiles ("Breaks" / "Survives"), and three method tiles. Slide 3: a one-line finding headline, three hero-number cards (120/120, ~7,000×, 49 s) and two wide chart cards. Slide 4: three takeaway cards, each with a micro-visual (brute-force sparkline, 256-of-270 bar, speed/cost pair), a campus card comparing the GA and greedy networks side by side, and a 7-building-quad bar card. Navigation: → / Space / click forward, ← / right-click back, and a pill tab bar at the top. `?capture=N` renders the final state with no motion.

**Type and palette.** Geist (tight negative tracking for display, 21–27px body) with Geist Mono for labels and numbers. Near-black #060709 with faint violet/pink corner glows. Cards use a top-lit white gradient, a 1px hairline border, inset highlight and soft shadow. Algorithm colors are brute-force blue, GA pink, greedy gold, red only for a cut, and green for survival. A purple→pink→gold gradient is used only on the title and on "any one".

**Motion.** Cards rise 28px and scale from 0.975 with a 55ms stagger, big numbers count up, chart lines draw on, and bars grow from the left. Everything settles in about 1.5s.

**Inspiration.** Apple event "spec" bento slides, Linear's changelog and launch pages, Vercel/Raycast dashboards.

**Pros (projector + PDF).** It's very scannable: each card holds one fact, so the presenter can point at tiles. Big-number cards land the headline results from the back of the room. The layout is static, so PDFs look identical to the live slides. It's also the most "polished product" of the shells.

**Cons.** It's dense, with many small things competing on each slide, and some cards (teammates, methods) feel airy because the grid forces sizes. Dark glass with thin hairlines can wash out on a dim projector. It doesn't feel like a story with a guided reveal: there's no single focal moment such as the campus fly-through or the playable toys in other concepts.
