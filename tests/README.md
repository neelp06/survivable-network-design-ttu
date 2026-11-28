# Tests

- `check_solvers.py` — correctness checks run by `make test`:
  1. Every solver must find the hand-solved answer for `test_inputs/square_4.txt` (cost 4).
  2. On 10 random 6-site networks, every answer must be survivable, and genetic and greedy must never beat brute force (which is optimal).
- `test_inputs/` — networks fed to **all three** algorithms (identical inputs for fairness). Generate more with `python3 scripts/generator.py N SEED OUT`.
- `expected_outputs/` — hand-solved answers for small networks, used to check the brute-force reference.

## Input format

```text
n m
u v cost      # m lines, nodes numbered 0..n-1
```

Lines starting with `#` are comments. A complete graph lists all n(n-1)/2 links.

## Running

```bash
make test
```

or, without make (on Windows use `py`):

```bash
python3 tests/check_solvers.py
```
