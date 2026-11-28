# Debrief: Neel (genetic algorithm)

## What changed in your area
- `src/genetic/genetic.cpp` was empty, so **Brady implemented it from your design in the README** (with help from Claude Code; this is in the AI statement). The slide now credits just "Neel", since you are taking over the code. **Please read the file before presenting**; it's about 300 lines with comments.
- It follows your README design:
  - **Chromosome:** one bit per possible link.
  - **Starting population:** half random designs, half the MST plus a few random extra links.
  - **Fitness:** cost + penalty × (bridges + extra pieces). The penalty is larger than the cost of every link combined, so an invalid design never beats a valid one.
  - **Repair:** each child adds the cheapest link that fixes a bridge or joins two pieces, until it survives any cut.
  - **Prune:** then it drops its most expensive links whenever it stays survivable without them.
  - **Selection:** tournament of 3. **Crossover:** uniform. **Mutation:** each bit flips with probability 1/m.
  - **Elitism:** the best 2 carry over each generation.
  - **Stopping:** after 500 generations, or 100 generations with no improvement.
- Population 100. The seed is the optional second argument: `genetic <network file> [seed]`.

## Your slides
**03 Hypothesis.** "Before running anything we predicted: brute force is optimal but impractical beyond about 8 sites; the GA gets close to optimal but is slower than greedy and varies by seed; greedy is fastest and close to optimal." (These predictions were written before the results. The Conclusion slide checks them.)

**05 Genetic Algorithm.** "Each design is a string of bits, one per possible cable. We breed designs: pick good parents, mix their bits, and flip a few at random. Every child is repaired so it survives any cut, then trimmed of cables it doesn't need. After a few hundred generations we keep the cheapest design we ever saw." (Click the bit illustration to breed a new child.)

**10 Discussion, genetic card.** "Because every child is repaired and trimmed, it only ever explores good, valid designs, and it found the true cheapest in all 120 small networks. It's slower than greedy, but seconds of work save 10–18%."

## Numbers to know
- Optimal on 120 of 120 networks of 5–8 sites.
- Cheaper than greedy on 256 of 270 networks, tied on 14.
- Time: 43 ms (5 sites) up to 4.1 s (50 sites).
- TTU full campus, 30 seeds: average $410,521, spread ±$2,876 (0.7%), best $406,023.

## Likely questions
- *Is it guaranteed optimal?* No. It matched the optimum every time we could check (5–8 sites), but beyond 8 sites there's no exact answer to compare with.
- *Why does the seed matter?* The GA uses randomness. On the campus, different seeds gave costs within about 0.7% of each other.
