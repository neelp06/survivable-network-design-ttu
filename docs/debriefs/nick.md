# Debrief: Nick (brute force)

## What changed in your area
- **Your code was not changed.** `src/brute_force/fault_tolerant_BF.cpp` is used exactly as you wrote it.
- The brute-force slide quotes lines 176–211 verbatim. Three lines are highlighted with plain-English notes: ① every combination, ② skip ones with too few cables, ③ test every single cut.
- The slide now states the running time, which we derived from your code. **Please check it:**
  - `O(2^E · E² · V)`.
  - There are 2^E subsets.
  - For each one, `isFaultTolerant` removes each of up to E chosen links and calls `isConnected`. That call visits V vertices and scans every chosen link per vertex.
- **Size limit:** `int mask` with `1 << E` overflows above 30 links, so the program can't go past 8 sites (28 links). We left it alone, because 9 sites would take hours anyway. 9 and 10 sites are shown on the chart as *projected* from the subset count, clearly labelled.

## Your slides
**01 The Question.** "We want the cheapest set of cables that connects every building and still works if any one cable is cut. Click a cable in the square: in the tree version, cutting one splits the network. In the ring version, a signal goes the long way around."

**04 Brute Force.** "Brute force tries every combination of cables. For each one it cuts each cable in turn and checks everything is still connected, and it keeps the cheapest that survives. It always finds the best answer, but every extra possible cable doubles the work."

**10 Discussion, brute-force card.** "Going from 7 to 8 sites took 133 times longer. That's close to the 128 times the math predicts, because 8 sites have 7 more possible cables and 2^7 = 128. Use it when the network is small, or when you have to prove you found the cheapest."

## Numbers to know
- Average time: 0.34 ms (5 sites), 5.5 ms (6), 370 ms (7), 49 s (8).
- Projected: ~3.5 hours at 9 sites, ~75 days at 10.

## Likely questions
- *Why not 9 sites?* The `int` bitmask can't count that high. Even with a 64-bit counter it would take about 3.5 hours per network.
- *Is it really optimal?* Yes. It checks every subset. It only skips subsets with fewer than V links or that already cost at least as much as the best found.
