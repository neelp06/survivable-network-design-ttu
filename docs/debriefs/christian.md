# Debrief: Christian (greedy)

## What changed in your area
- **Your code was not changed.** `src/greedy/greedy.cpp` is used exactly as you wrote it.
- The greedy slide now states the running time, which we derived from your code. **Please check it:**
  - `O(n² · m)`, which is `O(n⁴)` on a complete graph.
  - Step 3 runs at most n−1 times, since each added link covers at least one bridge.
  - Each round scans all m links, and each scan walks a tree path of up to n links.
  - Kruskal's `O(m log m)` and the path setup `O(m · n)` are smaller.
- The illustration now draws the tree, marks every tree link as a bridge (red dashed), draws the patch in gold, and then turns everything green once no bridges are left.

## Your slides
**02 Background.** "This problem is NP-complete (Eswaran and Tarjan, 1976), so there's no known fast exact method. The number of possible designs explodes: 8 sites already have 268 million. Our own brute force took 78 seconds there. A close relative of greedy is proven to stay within 3× the optimum." *(Old run: 49 seconds, on a different machine.)*

**06 Greedy.** "Greedy first builds the cheapest tree that connects everything. In a tree, every cable is a bridge, so one cut splits it. Then it patches: it keeps adding the cable that protects the most bridges per dollar, until nothing is a bridge any more. It's very fast and always gives the same answer, but it never goes back on a choice."

**10 Discussion, greedy card.** "It locks in the cheapest tree and only adds to it. The best design often isn't 'tree plus patches' (think of a ring), so it matched the optimum in only 13 of 120 small networks. Use it when you need an answer instantly, or have to re-plan again and again."

## Numbers to know
Current numbers are from the rerun on Neel's laptop with the new GA. *(old: …)* = the first run on Brady's cloud VM. Your code is the same in both runs.
- Time: 14 µs (5 sites) to 0.71 ms (50 sites) *(old: 5.6 µs to 0.68 ms)*. About 7,000× faster than the GA (3,800–9,600× depending on size; *old: 6,000–8,500×*).
- Extra cost over the optimum: 9.8% (5 sites), 11.9% (6), 11.6% (7), 18.0% (8), the same in both runs. It never found the optimum at 8 sites.
- TTU: +27% on the 7-building quad ($53,830 vs. $42,250), +17% on the full campus against the new GA *(old: +16% against the old GA)*.
