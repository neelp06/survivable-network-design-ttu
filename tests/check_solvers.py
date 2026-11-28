"""Correctness checks for all three solvers (run with `make test`).

1. Every solver must find the hand-solved answer for tests/test_inputs/square_4.txt (cost 4).
2. On 10 random 6-site networks, every answer must be survivable, genetic and
   greedy must never beat brute force (it is optimal), and we report how often
   each matches the optimum.
"""
import os
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'scripts', 'sim'))
sys.path.insert(0, os.path.join(HERE, '..', 'scripts'))
import run_solvers as rs  # noqa: E402
from netio import read_network, scaled_network  # noqa: E402
from generator import make_network  # noqa: E402

ALGOS = ('brute_force', 'genetic', 'greedy')


def solve(net):
    out = {}
    with tempfile.TemporaryDirectory() as tmp:
        for a in ALGOS:
            res = rs.run(a, EXES[a], net, tmp, 300, 1)
            chosen = [(min(u, v), max(u, v)) for u, v in res['chosen']]
            cost = {(min(u, v), max(u, v)): c for u, v, c in net['links']}
            br, comps = rs.bridges_and_components(net['n'], chosen)
            out[a] = (round(sum(cost[e] for e in chosen), 2), comps == 1 and not br)
    return out


EXES = {}
for a in ALGOS:
    exe, err = rs.compile_solver(a)
    if err:
        sys.exit(f'{a}: {err}')
    EXES[a] = exe

failures = 0
sq = solve(scaled_network(read_network(os.path.join(HERE, 'test_inputs', 'square_4.txt')), rs.SCALE))
for a, (c, ok) in sq.items():
    good = ok and abs(c - 4) < 1e-9
    failures += not good
    print(f'square_4  {a:12s} cost {c:g}  survivable {ok}  {"PASS" if good else "FAIL"}')

hits = {a: 0 for a in ALGOS}
for i in range(10):
    _, links = make_network(6, 9000 + i)
    r = solve(scaled_network({'n': 6, 'links': links}, rs.SCALE))
    opt = r['brute_force'][0]
    for a, (c, ok) in r.items():
        if not ok or c < opt - 1e-9:
            failures += 1
            print(f'random6 #{i} {a}: cost {c} survivable {ok} (optimum {opt}) FAIL')
        hits[a] += abs(c - opt) < 1e-9
print('random 6-site networks matching the optimum:', ', '.join(f'{a} {h}/10' for a, h in hits.items()))
print('ALL PASS' if not failures else f'{failures} FAILURES')
sys.exit(1 if failures else 0)
