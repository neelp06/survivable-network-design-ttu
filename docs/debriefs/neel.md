# Debrief: Neel (genetic algorithm)

## What changed in your area
- `src/genetic/genetic.cpp` is now **your random-key GA**. It is the GA used everywhere: `make`, `make test`, the benchmark and the website.
- Brady's first version, which he implemented from your design with help from Claude Code, is kept as `src/genetic/genetic_onebit.cpp` (a past attempt, not built or benchmarked).
- How the current GA works:
  - **Chromosome:** one key (a number from 0 to 1) per possible link. Sorting the links by key gives the order to try them in.
  - **Decoder:** builds a spanning tree in key order (Kruskal's algorithm), adds links in key order that cover a remaining bridge, then trims any link that isn't needed. Every decoded network survives any single cut, so there is no penalty and no repair step.
  - **Fitness:** the decoded network's total cost.
  - **Starting population:** half random keys, half cost-biased keys (`cost / max cost ± 0.05`), so cheap links are tried first.
  - **Selection:** tournament of 3. **Crossover:** uniform (each key from one parent or the other). **Mutation:** each key is replaced by a new random number with probability 1/m.
  - **Elitism:** the best 2 carry over each generation.
  - **Stopping:** after 500 generations, or 100 generations with no improvement.
- Population 100. The seed is the optional second argument: `genetic <network file> [seed]`.
- **The old version, for comparison:** a bit-string chromosome (one bit per link), fitness = cost + penalty × (bridges + extra pieces), a repair step that adds the cheapest fixing link, and a prune step that drops the most expensive unneeded links. It used the same selection, elitism and stopping rules.

## Your slides
**03 Hypothesis.** "Before running anything we predicted: brute force is optimal but impractical beyond about 8 sites; the GA gets close to optimal but is slower than greedy and varies by seed; greedy is fastest and close to optimal." (These predictions were written before the results. The Conclusion slide checks them.)

**05 Genetic Algorithm.** "Each design is a list of numbers, one key per possible cable. Sorting the cables by key gives an order to try them in. A decoder turns that order into a network: it builds a tree in that order, adds cables that fix any remaining weak spot, then trims what isn't needed, so every design survives any cut. We breed the keys: pick good parents, mix their keys, and replace a few at random. After a few hundred generations we keep the cheapest design we ever saw." (Click the illustration to breed a new child. The line underneath shows the order the child tries the cables in.)

**10 Discussion, genetic card.** "The keys only set an order, and the decoder always builds a valid design. It found the true cheapest in all 120 small networks, and beat our first, bit-string version by up to 3% on bigger networks. It's slower than greedy, but seconds of work save 10–18%."

## Numbers to know
*(old: …)* = the first benchmark run, with the bit-string GA on Brady's cloud VM.
- Optimal on 120 of 120 networks of 5–8 sites *(old: also 120 of 120)*.
- Cheaper than greedy on 256 of 270 networks, tied on 14 *(old: the same)*.
- Time: 53 ms (5 sites) up to 4.6 s (50 sites) *(old: 43 ms to 4.1 s, on a different machine)*.
- TTU full campus, 30 seeds: average $406,777, spread ±$2,469 (0.6%), best $400,386 *(old: average $410,521, ±$2,876 (0.7%), best $406,023)*.
- Against the old GA on the identical networks: the same at 5–10 sites, about 0.3% cheaper at 20, 1.0% at 30, 1.8% at 40 and 3.0% at 50 (cheaper on 29 of 30 networks at 50). On the campus, cheaper on 24 of 30 seeds, about $3,700 (0.9%) on average.

## Likely questions
- *Is it guaranteed optimal?* No. It matched the optimum every time we could check (5–8 sites), but beyond 8 sites there's no exact answer to compare with.
- *Why does the seed matter?* The GA uses randomness. On the campus, different seeds gave costs within about 0.6% of each other.
- *Why change from the bit-string version?* The old version's repair step always grabbed the cheapest fix right away, which is a greedy choice. The random-key version searches over orders instead, so it can pick a slightly more expensive cable early when that leads to a cheaper network overall. That helped more as networks got bigger.
- *What did you tune?* Only the noise on the cost-biased starting keys. At ±0.15 it scrambled the order of the short campus cables and lost to the old GA on the campus; at ±0.05 it won everywhere.
