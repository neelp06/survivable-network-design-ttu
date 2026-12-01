# 12 · The Race

**Shell.** The talk is one horizontal journey along a race track. All four slides sit side by side on a 7,680 px strip with an asphalt track (kerbs, lanes, a chequered start and finish) running along the bottom. Moving forward pans the camera one stage to the right over 1.5 s. At the same time three race cars (#1 brute force/blue, #2 genetic/pink, #3 greedy/gold) drive to their next positions at different speeds, greedy quickest. A black HUD shows "Stage N / 4" and a mini-map of the course, and you can click a stop on the mini-map to jump there. The stages are:
1. **Start line**: title and the starting grid, with drivers Nick, Neel and Christian plus Brady as race control.
2. **Rules of the race**: the question, three rules, and an interactive tree (disqualified) vs. ring (qualifies). Click a cable to cut it.
3. **Finish photo**: the "Lap time" (runtime) and "Price tag" (extra cost) charts. On the track, greedy is over the line, the GA is crossing it, and brute force is parked "out of fuel after 8 sites".
4. **Podium**: two gold medals for two different winners (GA = cheapest, greedy = fastest) and an "8"-site medal for brute force, with one podium block per takeaway.

Type pairs **Barlow Condensed** (heavy italic caps) with **Barlow** body. Palette: paper, asphalt, and the three racer colours, with red for cuts and kerbs.

**Inspiration.** F1 broadcast graphics, photo-finish strips, board-game race tracks.

**Projector + PDF.** Pros: the metaphor makes "fastest ≠ cheapest" clear to a non-technical audience, and the panning track gives a strong sense of progress. Every stage has a fixed camera position, so `?capture=N` produces a still frame. Cons: the track takes about 190 px of every slide, leaving less room for charts. The race metaphor is playful and could feel gimmicky to some graders. Brute force "losing" needs a spoken caveat that it is the only method that is exact.
