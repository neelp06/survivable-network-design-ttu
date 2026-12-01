# Debrief: Nick (brute force)

## What changed in your area
- **Your code was not changed.** `src/brute_force/fault_tolerant_BF.cpp` is used exactly as you wrote it.
- The brute-force slide quotes lines 176–211 verbatim. Three lines are highlighted with plain-English notes: ① every combination, ② skip ones with too few cables, ③ test every single cut.
- The slide now states the running time, which we derived from your code. **Please check it:**
  - `O(2^m · m² · n)`, for n sites and m possible cables. In your code these are `V` and `E`, so this is the same as `O(2^E · E² · V)`; the slide uses m and n to match the other slides, and a caption under the code says so.
  - There are 2^E subsets.
  - For each one, `isFaultTolerant` removes each of up to E chosen links and calls `isConnected`. That call visits V vertices and scans every chosen link per vertex.
- **Size limit:** `int mask` with `1 << E` overflows above 30 links, so the program can't go past 8 sites (28 links). We left it alone, because 9 sites would take hours anyway. 9 and 10 sites are shown on the chart as *projected* from the subset count, clearly labelled.

## Your slides
**01 The Question.** "We want the cheapest set of cables that connects every building and still works if any one cable is cut. Click a cable in the square: in the tree version, cutting one splits the network. In the ring version, a signal goes the long way around."

**04 Brute Force.** "Brute force tries every combination of cables. For each one it cuts each cable in turn and checks everything is still connected, and it keeps the cheapest that survives. It always finds the best answer, but every extra possible cable doubles the work."

**10 Discussion, brute-force card.** "Going from 7 to 8 sites took 160 times longer. That's near the 128 times the math predicts, because 8 sites have 7 more possible cables and 2^7 = 128. Use it when the network is small, or when you have to prove you found the cheapest." *(Old run: 133 times longer.)*

## Numbers to know
Current numbers are from the rerun on Neel's laptop (4 runs at a time). *(old: …)* = the first run on Brady's cloud VM. Your code is the same in both runs; only the machine changed.
- Average time: 0.33 ms (5 sites), 8.2 ms (6), 491 ms (7), 78 s (8) *(old: 0.34 ms, 5.5 ms, 370 ms, 49 s)*.
- Projected: ~5.6 hours at 9 sites, ~119 days at 10 *(old: ~3.5 hours, ~75 days)*.

## Likely questions
- *Why not 9 sites?* The `int` bitmask can't count that high. Even with a 64-bit counter it would take about 5.6 hours per network on our laptop (about 3.5 hours on the old cloud VM).
- *Why are the times different from before?* The benchmark was rerun on a different machine. The ratios between sizes are what matter, and they still show each extra site multiplying the work.
- *Is it really optimal?* Yes. It checks every subset. It only skips subsets with fewer than V links or that already cost at least as much as the best found.
