# Survivable Network Design at TTU

CSC 2400 — Design of Algorithms, Term Project.

## Project Overview

We find the **cheapest cable layout that connects every site in a network and still works after any single cable fails**.

- **Input:** `n` nodes (sites) and a cost for every possible link (cable) between them, from map distances or a real dataset.
- **Valid solution:** a set of links that connects every node and contains **no bridge** (a link whose removal disconnects the network). Such a network is *2-edge-connected*.
- **Optimal solution:** the valid solution with the **lowest total link cost**.

The problem is NP-complete (Eswaran & Tarjan, 1976). Applications include campus and ISP backbones, data centers, and power grids.

**Research question:** As the number of nodes grows, how do solution cost and running time of brute force, a genetic algorithm and a greedy method compare, and at what size does brute force stop being practical? Secondary: how far above the true optimum do the genetic and greedy methods land?

See [docs/proposal.md](docs/proposal.md) for the full proposal.

## Team Members

| Member | Primary responsibilities |
|--------|--------------------------|
| Nick   | Brute-force implementation (`src/brute_force/`) |
| Cristian | Greedy Build-and-Repair (`src/greedy/`) |
| Neel   | Genetic Implementation (`src/genetic/`)|
| Brady  | Building Simulation Software for Case Study and Randomized Data sets|

## Algorithms

1. **Brute Force** (`src/brute_force/`): enumerates every subset of the `m = n(n-1)/2` possible links, checks each subset for connectivity and bridges, and keeps the cheapest valid one. Running time `O(2^m · m² · n)` as implemented; practical only up to about 8 nodes (78 s at 8 in our benchmark). Serves as the exact reference answer.
2. **Genetic Algorithm** (`src/genetic/genetic.cpp`): a **random-key** GA. It evolves a population of link *priority orders*, and a fixed decoder turns each order into a survivable network. Randomized, so it may find better answers than greedy but gives no guarantee of the optimum.
   - **Representation (chromosome):** `m = n(n-1)/2` numbers in [0, 1], one *key* per possible link. Sorting the links by key, smallest first, gives the order in which the decoder tries them.
   - **Decoder (order → network):**
     1. *Connect:* Kruskal's algorithm in key order. A link is taken only if it joins two separate groups (union-find), giving a spanning tree of n−1 links.
     2. *Cover:* a second pass in key order. A link is taken only if it covers a remaining bridge, meaning its ends lie in different 2-edge-connected components. This stops when no bridge is left, after at most n−1 more links.
     3. *Trim:* the added links are tested in reverse order, and any link whose removal leaves the network connected and bridge-free is dropped.

     Every decoded network is survivable, so no penalty or repair step is needed. **Fitness** is simply the total cost, and lower is better.
   - **Initial population:** half random keys, half cost-biased keys (`cost / max cost ± 0.05`), so cheap links are tried first, as in Kruskal's algorithm.
   - **Selection:** tournament of 3. **Crossover:** uniform, where each key comes from one parent or the other. **Mutation:** each key is replaced by a new random number with probability `1/m`.
   - **Elitism and stopping:** the best 2 carry over each generation. A run stops after 500 generations, or after 100 with no improvement.
   - **Output:** the cheapest network seen across all generations.
   - **Trials:** results vary from run to run, so on the campus the GA runs with 30 seeds, and we report the mean, spread, best and worst cost.
   - **Earlier attempt:** `src/genetic/genetic_onebit.cpp` is the first, bit-string version (one bit per link, with cost-based repair and prune). It is kept for comparison but is not built or benchmarked. The random-key version replaced it because it found cheaper networks on larger inputs, in about the same time. On the identical benchmark networks it is about 0.3% cheaper at 20 sites, rising to about 3% at 50, and about $3,700 (0.9%) cheaper on average on the full campus. The bit-string results are in this repository's git history (`results/raw_data/` at commit `bff88fa`).
3. **Greedy Build-and-Repair** (`src/greedy/`): builds a Minimum Spanning Tree with Kruskal's algorithm (every tree link is a bridge), then repeatedly adds the link with the **lowest cost per bridge it newly covers** until no bridge remains. Fast and deterministic, but may miss the optimum. A close relative (MST + 2-approximate augmentation) is proven within 3× optimal.

Each algorithm is a single self-contained C++ file: it reads its own input, finds bridges itself, and prints its answer. Python scripts in `scripts/` generate test networks, run the benchmarks, and convert between the solvers' input formats.

## Repository Structure

```text
survivable-network-design-ttu/
├── README.md                      # project overview (this file)
├── Makefile                       # build, run, test, and benchmark targets
├── .gitignore                     # ignores build output (bin/, build/), caches, IDE/OS files
├── .github/workflows/pages.yml    # publishes site/ to GitHub Pages on pushes to main
├── .claude/settings.json          # Claude Code settings for the repo
├── src/                           # C++17 algorithm implementations
│   ├── brute_force/
│   │   ├── fault_tolerant_BF.cpp  # brute force used everywhere: cheapest survivable network
│   │   ├── brute_force.cpp        # Nick's earlier version: cheapest *connected* network (MST); not built or benchmarked
│   │   └── test1–3.txt            # Nick's hand test inputs (brute-force format: no header, 1-based)
│   ├── genetic/
│   │   ├── genetic.cpp            # genetic algorithm used everywhere: random keys + Kruskal/bridge-cover decoder
│   │   └── genetic_onebit.cpp     # earlier attempt: bit-string GA with repair + prune; not built or benchmarked
│   └── greedy/
│       ├── greedy.cpp             # Greedy Build-and-Repair (MST + bridge repair)
│       └── square.txt, net8.txt   # Cristian's hand test inputs (greedy format)
├── scripts/
│   ├── generator.py               # random test network: N sites, fixed seed
│   ├── benchmark.py               # all experiments → results/raw_data/ and site data
│   ├── export_pdf.mjs             # exports the presentation slides to a PDF
│   └── sim/                       # case-study tooling (see scripts/sim/README.md)
│       ├── netio.py               # reads/writes every solver's input format
│       ├── run_solvers.py         # compiles and runs all solvers on one network, checks answers
│       ├── osm_to_buildings.py    # OpenStreetMap export → building list
│       └── make_network.py        # building list → network file
├── tests/
│   ├── README.md                  # input format and how to run tests
│   ├── check_solvers.py           # correctness checks for all three solvers (make test)
│   ├── test_inputs/               # networks given to all three algorithms
│   └── expected_outputs/          # hand-solved answers for small networks
├── results/
│   └── raw_data/
│       ├── benchmark.csv          # every run: size, network, algorithm, cost, time, survivable
│       └── summary.json           # per-size averages, spreads, and gaps
├── data/                          # TTU case study (see data/README.md)
│   ├── ttu_osm_export.geojson     # raw OpenStreetMap export
│   ├── ttu_buildings.csv          # 61 named buildings
│   ├── ttu_full.txt / .json       # 54-building full campus network + positions
│   └── ttu_quad7.txt / .json      # 7-building main quad (small enough for brute force)
├── docs/
│   ├── proposal.md                # project proposal
│   ├── references.md              # sources and third-party libraries
│   └── cost_model.md              # how link costs were turned into dollars
└── site/                          # presentation website (see site/README.md)
    ├── index.html, src/           # slide deck, charts, 3D campus
    ├── public/data/               # benchmark and solver results the slides read
    └── concepts/                  # 13 design prototypes compared before choosing the deck
```

`bin/` (from `make`) and `build/` (from `scripts/sim/run_solvers.py` and the PDF export) hold compiled programs and are not committed.

## Building and Running

**Dependencies:**
- Algorithms (`src/`): C++17 compiler (g++ 9+ or clang++), standard library only.
- Tooling (`scripts/`, `tests/`): Python 3.10+, standard library only (nothing to `pip install`).
- Website (`site/`, optional): Node.js 20+. The PDF export also needs Playwright (`npm i -D playwright`).

Run all commands from the repository root.

**Build with make** (on Windows/MinGW use `mingw32-make`):

```bash
make
make brute INPUT=src/brute_force/test1.txt   # brute force reads its own format (no header, 1-based)
make genetic INPUT=tests/test_inputs/square_4.txt
make greedy INPUT=src/greedy/square.txt        # greedy needs its own format (see Input formats)
make test
```

**Build without make:**

```bash
mkdir -p bin
g++ -std=c++17 -O2 src/brute_force/fault_tolerant_BF.cpp -o bin/brute_force
g++ -std=c++17 -O2 src/genetic/genetic.cpp -o bin/genetic
g++ -std=c++17 -O2 src/greedy/greedy.cpp -o bin/greedy
echo src/brute_force/test1.txt | ./bin/brute_force
./bin/genetic src/greedy/square.txt 1      # optional second argument: random seed
./bin/greedy src/greedy/square.txt
```

**Experiments:**

```bash
python3 scripts/generator.py 8 8000 net.txt   # one random network: 8 sites, seed 8000
python3 scripts/benchmark.py                  # every experiment; about 10 minutes on 4 cores
python3 tests/check_solvers.py                # correctness checks
```

On Windows, use `py` instead of `python3`.

**Input formats:** genetic reads a header line (`n m` or `n`) followed by `u v cost` lines with sites numbered from 0, and skips `#` comment lines. Greedy reads the same lines but needs a header of just `n` and no comment lines, so files in `tests/test_inputs/` must be converted first. Brute force asks for the file name on standard input and reads `u v weight` lines with no header and sites numbered from 1. `scripts/sim/netio.py` converts between them.

**Website:**

```bash
cd site
npm install
npm run dev
```

## Example Input and Output

The four-office square from the proposal ([tests/test_inputs/square_4.txt](tests/test_inputs/square_4.txt)):

```text
4 4
0 1 1
1 2 1
2 3 1
3 0 1
```

Expected answer: all four links, total cost 4 ([tests/expected_outputs/square_4.txt](tests/expected_outputs/square_4.txt)). All three solvers return it; `python3 tests/check_solvers.py` checks this.

## Experimental Results

Run with `python3 scripts/benchmark.py --workers 4` (723 runs, about 12 minutes). Every answer was re-checked for bridges; all 723 were survivable.

- **Machine:** Windows 11 laptop, 12th-gen Intel Core (16 threads), MinGW g++ 14.2 `-O2`, 4 runs at a time. Running more at once slows every solver's measured time (with 16 at a time, times were about 2–3× higher), so compare times as **ratios**, not exact seconds.
- **Inputs:** 30 random networks per size (sites uniform in a 1 km square, cost = straight-line metres; network *i* of size *n* uses seed 1000*n*+*i*). Sizes 5–8 for all three algorithms, 10–50 for genetic and greedy. TTU case study: 7-building quad and 54-building full campus (OpenStreetMap, dollar cost model); the GA runs there with seeds 1–30.
- **Brute force** is practical up to 8 sites: 78 s on average at 8 sites (160× the 7-site time; the number of subsets grows 128×). Projected from the subset count: about 5.6 hours at 9 sites and about 119 days at 10.
- **Genetic** matched brute force's optimum on all 120 networks of 5–8 sites. Against greedy it was cheaper on 256 of 270 networks and tied on 14; greedy cost 10–18% more on average at every size. It took 53 ms (5 sites) to 4.6 s (50 sites).
- **Greedy** was about 3,800–9,600× faster than the GA (0.7 ms on average at 50 sites) and matched the optimum on 13 of 120 small networks.
- **TTU** (verified cost model, median scenario): quad, brute force = GA (all 30 seeds) = $42,250; greedy $53,830 (+27%). Full campus, GA $406,777 average (±$2,469; best $400,386) vs. greedy $474,482 (+17%).

Raw data: [results/raw_data/benchmark.csv](results/raw_data/benchmark.csv) · Summary: [results/raw_data/summary.json](results/raw_data/summary.json).

**Graphs:** the runtime and cost-gap charts are on the Results slides of the presentation website. The site draws them from `site/public/data/benchmark.json`, which `scripts/benchmark.py` writes with the same numbers as `summary.json`. A PDF copy of the slides can be made with `node scripts/export_pdf.mjs`.

## Generative AI Statement

Brady used Claude Code (Anthropic) to help build the website, simulator, and benchmark tools, to implement the first, bit-string genetic algorithm ([src/genetic/genetic_onebit.cpp](src/genetic/genetic_onebit.cpp)) from Neel's design, and to draft the cost model in `docs/cost_model.md`. Brady directed and reviewed all of it. Code shown on the site is quoted verbatim from `src/`.

Neel designed and wrote the random-key genetic algorithm ([src/genetic/genetic.cpp](src/genetic/genetic.cpp)), building on the bridge check, input/output and generation loop of the bit-string version. Neel used Claude Code (Anthropic) to speed up its decoder (the Kruskal connect phase and bridge-cover phase), to set up the repository structure, to write the README and documentation, and to clean up the repository.

## References

See [docs/references.md](docs/references.md).
