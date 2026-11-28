# Presentation debriefs

One page per member: what changed in your area, which slides you present, and plain-English speaker notes. Read yours before the presentation and check anything about your own code.

| Slide | Speaker |
|---|---|
| Title | Brady (opens, introduces the team) |
| 01 The Question | Nick |
| 02 Background | Cristin |
| 03 Hypothesis | Neel |
| 04 Brute Force | Nick |
| 05 Genetic Algorithm | Neel |
| 06 Greedy | Cristin |
| 07 Setup | Brady |
| 08 Results + In numbers | Brady |
| 09 Case Study (quick live demo) | Brady |
| 10 Discussion | one card each: Nick (brute force), Neel (genetic), Cristin (greedy), Brady (limitations) |
| 11 Conclusion | Brady |
| 12 References / Q&A | everyone |

- [Nick](nick.md) · [Neel](neel.md) · [Cristin](cristin.md) · [Brady](brady.md)

**Presenting:** open the site and press **F** for full screen. **→** (or Space, or a click) reveals the next point on the slide and then moves to the next slide; **←** goes back. Each point appears only when you click, so pause and talk before pressing. Backup: the PDF of the same slides, showing every slide fully built.

**The numbers everyone should know** (from `results/raw_data/summary.json`, 723 runs, all re-checked as survivable):
- Brute force: 49 s at 8 sites. Projected ~3.5 hours at 9, ~75 days at 10.
- Genetic: found the true optimum on all 120 small networks (5–8 sites).
- Greedy: ~7,000× faster than the GA, but 10–18% more expensive. Matched the optimum on only 13 of 120.
- TTU full campus: greedy $474,482 vs. GA $410,521 average, about $64,000 (16%) more.
