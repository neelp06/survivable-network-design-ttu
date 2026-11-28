"""Random test-network generator.

Places n sites uniformly at random in a 1000 m x 1000 m square and lists every
possible link (complete graph) with its straight-line length in metres as cost.
Output uses the tests/test_inputs format: header 'n m', then 'u v cost', nodes 0..n-1.

The seed fully determines the network, so every algorithm can be given the
identical input and any run can be reproduced.

Usage:
  python3 scripts/generator.py N SEED [OUT]      # OUT defaults to stdout
"""
import math
import random
import sys

SIDE_M = 1000.0


def make_network(n, seed):
    """Return (points, links) for a random n-site network; links are (u, v, cost)."""
    rng = random.Random(seed)
    pts = [(rng.uniform(0, SIDE_M), rng.uniform(0, SIDE_M)) for _ in range(n)]
    links = []
    for u in range(n):
        for v in range(u + 1, n):
            # round to whole metres: brute force reads integer weights
            links.append((u, v, float(round(math.dist(pts[u], pts[v])))))
    return pts, links


def write_network(n, links, f, seed=None):
    if seed is not None:
        f.write(f"# random network: n={n} seed={seed} side={SIDE_M:g} m, cost = straight-line metres\n")
    f.write(f"{n} {len(links)}\n")
    for u, v, c in links:
        f.write(f"{u} {v} {c:g}\n")


def main():
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    n, seed = int(sys.argv[1]), int(sys.argv[2])
    _, links = make_network(n, seed)
    if len(sys.argv) > 3:
        with open(sys.argv[3], 'w') as f:
            write_network(n, links, f, seed)
    else:
        write_network(n, links, sys.stdout, seed)


if __name__ == '__main__':
    main()
