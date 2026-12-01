# Presentation debriefs

One page per member: what changed in your area, which slides you present, and plain-English speaker notes. Read yours before the presentation and check anything about your own code.

| Slide | Speaker |
|---|---|
| Title | Brady (opens, introduces the team) |
| 01 The Question | Nick |
| 02 Background | Christian |
| 03 Hypothesis | Neel |
| 04 Brute Force | Nick |
| 05 Genetic Algorithm | Neel |
| 06 Greedy | Christian |
| 07 Setup | Brady |
| 08 Results + In numbers | Brady |
| 09 Case Study (quick live demo) | Brady |
| 10 Discussion | one card each: Nick (brute force), Neel (genetic), Christian (greedy), Brady (limitations) |
| 11 Conclusion | Brady |
| 12 References / Q&A | everyone |

- [Nick](nick.md) · [Neel](neel.md) · [Christian](christian.md) · [Brady](brady.md)

**Presenting:** open the site and press **F** for full screen. **→** (or Space, or a click) reveals the next point on the slide and then moves to the next slide; **←** goes back. Each point appears only when you click, so pause and talk before pressing. Backup: the PDF of the same slides, showing every slide fully built.

**The numbers everyone should know** (from `results/raw_data/summary.json`, 723 runs, all re-checked as survivable). The current numbers come from the random-key GA, benchmarked on Neel's laptop with 4 runs at a time. Numbers in *(old: …)* are from the first run: the bit-string GA, on Brady's cloud VM.
- Brute force: 78 s at 8 sites *(old: 49 s)*. Projected ~5.6 hours at 9 and ~119 days at 10 *(old: ~3.5 hours, ~75 days)*. Brute force's code didn't change; the difference is the machine.
- Genetic: found the true optimum on all 120 small networks (5–8 sites), in both runs.
- Greedy: ~7,000× faster than the GA (3,800–9,600× depending on size; *old: 6,000–8,500×*), but 10–18% more expensive. Matched the optimum on only 13 of 120.
- TTU full campus: greedy $474,482 vs. GA $406,777 average, about $68,000 (17%) more *(old: GA $410,521, about $64,000 or 16% more)*.

**Why the times changed:** the benchmark was rerun on a different computer (a Windows laptop instead of a Linux cloud VM), so every algorithm's time moved, including brute force and greedy, whose code is unchanged. That's why the slides say to compare times as **ratios**. Costs don't depend on the machine.
