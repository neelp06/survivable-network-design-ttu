# Survivable Network Design at TTU

CSC 2400 — Design of Algorithms, Undergraduate Research Project.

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
| Cristin| Greedy Build-and-Repair (`src/greedy/`) |
| Neel   | Genetic Implementation (`src/genetic/`)|
| Brady  | Building Simulation Software for Case Study and Randomized Data sets|

All members analyze results and write the final report.

## Algorithms

1. **Brute Force** (`src/brute_force/`): enumerates every subset of the `m = n(n-1)/2` possible links, checks each subset for connectivity and bridges, and keeps the cheapest valid one. Running time `O(2^m · m² · n)` as implemented; practical only up to about 8 nodes (49 s at 8 in our benchmark). Serves as the exact reference answer.
2. **Genetic Algorithm** (`src/genetic/`): evolves a population of candidate networks toward cheaper survivable designs. Randomized, so it may find better answers than greedy but gives no guarantee of the optimum.
   - **Representation (chromosome):** a bit string of length `m = n(n-1)/2`, one bit per possible link. Bit `i` = 1 means link `i` is built. This is the same search space brute force enumerates, so the GA samples it instead of checking every string.
   - **Initial population:** a mix of random bit strings (each link on with some probability) and seeded individuals, such as the MST plus random extra links, so the search starts near valid designs.
   - **Fitness (lower is better):** `total cost + penalty × (number of bridges + extra disconnected components)`. A valid network has penalty 0, so fitness is just its cost. The penalty is set larger than any link cost so that an invalid network never beats a valid one.
   - **Repair (optional):** an invalid child can be fixed by adding the cheapest link that covers its bridges (the same idea as the greedy repair step), then pruned by removing expensive links whose removal keeps it survivable.
   - **Selection:** tournament selection, which picks a few individuals at random and keeps the fittest.
   - **Crossover:** uniform crossover, where each link bit is copied from one parent or the other at random, so good link choices from both parents combine.
   - **Mutation:** flip each bit with a small probability (around `1/m`), adding or removing a link.
   - **Elitism and stopping:** the best individuals carry over unchanged each generation. The run stops after a fixed number of generations or when the best cost stops improving.
   - **Output:** the cheapest valid network seen across all generations.
   - **Trials:** because results vary run to run, the GA runs at least 30 times per network with different random seeds, and we report the mean, spread, best and worst cost.
3. **Greedy Build-and-Repair** (`src/greedy/`): builds a Minimum Spanning Tree with Kruskal's algorithm (every tree link is a bridge), then repeatedly adds the link with the **lowest cost per bridge it newly covers** until no bridge remains. Fast and deterministic, but may miss the optimum. A close relative (MST + 2-approximate augmentation) is proven within 3× optimal.

Shared C++ code (input parsing, bridge detection) lives in `src/common/`. Python tooling (generator, benchmark, graphs) lives in `scripts/`.

## Repository Structure

```text
survivable-network-design-ttu/
├── README.md                  # project overview (this file)
├── .gitignore                 # ignores build output, Python cache, IDE/OS files
├── Makefile                   # build, run, and test targets
├── requirements.txt           # Python dependencies for scripts/
├── src/                       # C++17 algorithm implementations
│   ├── brute_force/
│   │   └── brute_force.cpp    # exact search over every subset of links
│   ├── genetic/
│   │   └── genetic.cpp        # genetic algorithm (bit-string chromosomes)
│   ├── greedy/
│   │   └── greedy.cpp         # Greedy Build-and-Repair (MST + bridge repair)
│   └── common/
│       ├── graph.h            # shared types: Link, Network
│       └── graph.cpp          # input parsing, connectivity, bridge detection
├── scripts/                   # Python tooling
│   ├── generator.py           # random test-network generator
│   └── benchmark.py           # runs experiments, writes results and graphs
├── tests/
│   ├── README.md              # input format and how to run tests
│   ├── test_graph.cpp         # unit tests for shared graph code
│   ├── test_inputs/           # networks given to both algorithms
│   └── expected_outputs/      # hand-solved answers for small networks
├── results/
│   ├── raw_data/              # benchmark CSVs
│   └── graphs/                # plots of runtime and cost gap
├── data/                      # real-world datasets (TTU campus case study)
└── docs/
    ├── proposal.md            # project proposal
    └── references.md          # sources and third-party libraries
```

## Building and Running

**Dependencies:**
- Algorithms (`src/`): C++17 compiler (g++ 9+ or clang++), standard library only.
- Tooling (`scripts/`): Python 3.10+ with `matplotlib`, for the test-network generator, benchmark runner, and graphs.

Run all commands from the repository root.

**Build with make** (on Windows/MinGW use `mingw32-make`):

```bash
make
make brute INPUT=src/brute_force/test1.txt   # brute force reads its own format (no header, 1-based)
make genetic INPUT=tests/test_inputs/square_4.txt
make greedy INPUT=tests/test_inputs/square_4.txt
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

On macOS/Linux use `python3` instead of `py`.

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

Run with `python3 scripts/benchmark.py` (723 runs, about 8 minutes on a 4-core cloud VM). Every answer was re-checked for bridges; all 723 were survivable.

- **Inputs:** 30 random networks per size (sites uniform in a 1 km square, cost = straight-line metres; network *i* of size *n* uses seed 1000*n*+*i*). Sizes 5–8 for all three algorithms, 10–50 for genetic and greedy. TTU case study: 7-building quad and 54-building full campus (OpenStreetMap, dollar cost model); the GA runs there with seeds 1–30.
- **Brute force** is practical up to 8 sites: 49 s on average at 8 sites (133× the 7-site time; the number of subsets grows 128×). Projected from the subset count: about 3.5 hours at 9 sites and about 75 days at 10.
- **Genetic** matched brute force's optimum on all 120 networks of 5–8 sites. Against greedy it was cheaper on 256 of 270 networks and tied on 14; greedy cost 10–18% more on average at every size. It took 43 ms (5 sites) to 4.1 s (50 sites).
- **Greedy** was about 6,000–8,500× faster than the GA (under 1 ms on average at 50 sites) and matched the optimum on 13 of 120 small networks.
- **TTU** (verified cost model, median scenario): quad, brute force = GA (all 30 seeds) = $42,250; greedy $53,830 (+27%). Full campus, GA $410,521 average (±$2,876; best $406,023) vs. greedy $474,482 (+16%).

Raw data: [results/raw_data/benchmark.csv](results/raw_data/benchmark.csv) · Summary: [results/raw_data/summary.json](results/raw_data/summary.json) · Charts: the Results slides on the website (drawn from `site/public/data/benchmark.json`).

## Generative AI Statement

Brady used Claude Code (Anthropic) to help build the website, simulator, benchmark tools and the genetic algorithm code, and to draft the cost model in `docs/cost_model.md`. Brady directed and reviewed all of it. Code shown on the site is quoted verbatim from `src/`. Claude did not write the brute-force or greedy algorithms.

_Other members: add any AI use for your own parts before submission._

## References

See [docs/references.md](docs/references.md).
