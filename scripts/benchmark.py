"""Benchmark brute force, genetic and greedy on identical networks.

What it runs
  * small: 5-8 sites, 30 random networks per size, all three algorithms.
    Brute force gives the true optimum, so cost gap = % above optimal.
  * large: 10-50 sites, 30 random networks per size, genetic and greedy only.
    No optimum is known, so cost gap = % above the minimum spanning tree (MST),
    a lower bound: every survivable network contains a spanning tree.
  * campus: the TTU networks in data/. Genetic runs with 30 seeds (1-30) to
    show seed-to-seed spread; greedy and brute force are deterministic.

Network i of size n uses generator seed 1000*n + i (i = 0..29); the genetic
algorithm on random networks uses seed i + 1. Solvers are compiled from src/
and run unchanged (scripts/sim/run_solvers.py); each answer is re-checked for
bridges here. Times are each solver's own measurement of its algorithm,
excluding reading input and printing.

Outputs
  results/raw_data/benchmark.csv     one row per run
  results/raw_data/summary.json      summary statistics
  site/public/data/benchmark.json    same summary, for the website charts

Usage:  python3 scripts/benchmark.py [--workers 4] [--trials 30] [--suites small,large,campus]
        (with --suites, rows for the other suites are kept from the existing CSV)
"""
import argparse
import csv
import json
import math
import os
import platform
import statistics
import subprocess
import sys
import tempfile
import time
from concurrent.futures import ProcessPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, 'sim'))
sys.path.insert(0, HERE)
import run_solvers as rs  # noqa: E402
from netio import read_network, scaled_network  # noqa: E402
from generator import make_network  # noqa: E402

ROOT = rs.ROOT
SMALL = [5, 6, 7, 8]
LARGE = [10, 20, 30, 40, 50]
CAMPUS = {'ttu_quad7': 'data/ttu_quad7.txt', 'ttu_full': 'data/ttu_full.txt'}
GA_CAMPUS_SEEDS = range(1, 31)
TIMEOUT_S = 900


def mst_cost(n, links):
    root = list(range(n))

    def find(x):
        while root[x] != x:
            root[x] = root[root[x]]
            x = root[x]
        return x
    total = 0.0
    for u, v, c in sorted(links, key=lambda l: l[2]):
        a, b = find(u), find(v)
        if a != b:
            root[a] = b
            total += c
    return total


def random_net(n, i):
    _, links = make_network(n, 1000 * n + i)
    return {'n': n, 'links': links}


def task(job):
    """Run one solver on one network; returns a result row."""
    suite, n, net_id, algo, ga_seed, exe = job
    if suite == 'campus':
        net = scaled_network(read_network(os.path.join(ROOT, CAMPUS[net_id])), rs.SCALE)
    else:
        net = scaled_network(random_net(n, net_id), rs.SCALE)
    cost = {(min(u, v), max(u, v)): c for u, v, c in net['links']}
    with tempfile.TemporaryDirectory() as tmp:
        res = rs.run(algo, exe, net, tmp, TIMEOUT_S, ga_seed)
    row = {'suite': suite, 'n': net['n'], 'network': net_id, 'algo': algo, 'ga_seed': ga_seed,
           'mst_cost': round(mst_cost(net['n'], net['links']), 2), 'status': res.get('status', 'ok')}
    if 'chosen' in res:
        chosen = [(min(u, v), max(u, v)) for u, v in res['chosen']]
        br, comps = rs.bridges_and_components(net['n'], chosen)
        row.update(cost=round(sum(cost[e] for e in chosen), 2), links_used=len(chosen),
                   time_us=res['time_us'], survivable=(comps == 1 and not br))
    return row


def stats(xs):
    xs = [x for x in xs if x is not None]
    if not xs:
        return None
    return {'mean': statistics.fmean(xs), 'sd': statistics.stdev(xs) if len(xs) > 1 else 0.0,
            'min': min(xs), 'max': max(xs), 'count': len(xs)}


def summarise(rows):
    out = {'small': {}, 'large': {}, 'campus': {}}
    ok = [r for r in rows if r.get('cost') is not None]
    opt = {(r['n'], r['network']): r['cost'] for r in ok if r['suite'] == 'small' and r['algo'] == 'brute_force'}
    for suite in ('small', 'large'):
        for n in sorted({r['n'] for r in ok if r['suite'] == suite}):
            out[suite][n] = {}
            for algo in ('brute_force', 'genetic', 'greedy'):
                rs_ = [r for r in ok if r['suite'] == suite and r['n'] == n and r['algo'] == algo]
                if not rs_:
                    continue
                if suite == 'small':
                    gap = [100 * (r['cost'] / opt[(n, r['network'])] - 1) for r in rs_ if (n, r['network']) in opt]
                    hit = sum(1 for r in rs_ if (n, r['network']) in opt and abs(r['cost'] - opt[(n, r['network'])]) < 1e-6)
                else:
                    gap = [100 * (r['cost'] / r['mst_cost'] - 1) for r in rs_]
                    hit = None
                out[suite][n][algo] = {'time_ms': stats([r['time_us'] / 1000 for r in rs_]),
                                       'gap_pct': stats(gap), 'optimal_hits': hit,
                                       'all_survivable': all(r['survivable'] for r in rs_)}
    for name in CAMPUS:
        out['campus'][name] = {}
        for algo in ('brute_force', 'genetic', 'greedy'):
            rs_ = [r for r in ok if r['suite'] == 'campus' and r['network'] == name and r['algo'] == algo]
            if rs_:
                out['campus'][name][algo] = {'cost': stats([r['cost'] for r in rs_]),
                                             'time_ms': stats([r['time_us'] / 1000 for r in rs_]),
                                             'mst_cost': rs_[0]['mst_cost'], 'n': rs_[0]['n'],
                                             'all_survivable': all(r['survivable'] for r in rs_)}
    return out


def machine():
    info = {'cpu': platform.processor() or platform.machine(), 'cores': os.cpu_count(),
            'os': f"{platform.system()} {platform.release()}", 'python': platform.python_version()}
    try:
        with open('/proc/cpuinfo') as f:
            for line in f:
                if line.startswith('model name'):
                    info['cpu'] = line.split(':', 1)[1].strip()
                    break
        with open('/proc/meminfo') as f:
            kb = int(f.readline().split()[1])
            info['ram_gb'] = round(kb / 1024 / 1024, 1)
    except OSError:
        pass
    try:
        info['compiler'] = subprocess.run(['g++', '--version'], capture_output=True, text=True).stdout.splitlines()[0]
    except (OSError, IndexError):
        pass
    return info


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--workers', type=int, default=max(1, (os.cpu_count() or 2)))
    ap.add_argument('--trials', type=int, default=30)
    ap.add_argument('--suites', default='small,large,campus', help='comma-separated subset to rerun')
    a = ap.parse_args()
    suites = set(a.suites.split(','))

    exes = {}
    for key in ('brute_force', 'genetic', 'greedy'):
        exe, err = rs.compile_solver(key)
        if err:
            sys.exit(f'{key}: {err}')
        exes[key] = exe

    jobs = []
    for n in (SMALL if 'small' in suites else []):
        for i in range(a.trials):
            for algo in ('brute_force', 'genetic', 'greedy'):
                jobs.append(('small', n, i, algo, i + 1 if algo == 'genetic' else None, exes[algo]))
    for n in (LARGE if 'large' in suites else []):
        for i in range(a.trials):
            for algo in ('genetic', 'greedy'):
                jobs.append(('large', n, i, algo, i + 1 if algo == 'genetic' else None, exes[algo]))
    for name in (CAMPUS if 'campus' in suites else []):
        jobs.append(('campus', 0, name, 'greedy', None, exes['greedy']))
        if name == 'ttu_quad7':
            jobs.append(('campus', 0, name, 'brute_force', None, exes['brute_force']))
        for s in GA_CAMPUS_SEEDS:
            jobs.append(('campus', 0, name, 'genetic', s, exes['genetic']))
    # slowest first so the pool stays busy
    jobs.sort(key=lambda j: -(2 ** j[1] if j[3] == 'brute_force' else j[1]))

    t0 = time.time()
    rows = []
    with ProcessPoolExecutor(a.workers) as pool:
        for k, row in enumerate(pool.map(task, jobs), 1):
            rows.append(row)
            if k % 50 == 0 or k == len(jobs):
                print(f'{k}/{len(jobs)} runs done ({time.time() - t0:.0f}s)', flush=True)

    raw = os.path.join(ROOT, 'results', 'raw_data')
    os.makedirs(raw, exist_ok=True)
    old = os.path.join(raw, 'benchmark.csv')
    if suites != {'small', 'large', 'campus'} and os.path.exists(old):
        num = {'n': int, 'cost': float, 'mst_cost': float, 'links_used': int, 'time_us': float}
        with open(old) as f:
            for r in csv.DictReader(f):
                if r['suite'] in suites:
                    continue
                for k, conv in num.items():
                    r[k] = conv(r[k]) if r[k] != '' else None
                r['ga_seed'] = int(r['ga_seed']) if r['ga_seed'] else None
                r['survivable'] = r['survivable'] == 'True'
                rows.append(r)
    fields = ['suite', 'n', 'network', 'algo', 'ga_seed', 'cost', 'mst_cost', 'links_used', 'time_us', 'survivable', 'status']
    rows.sort(key=lambda r: (r['suite'], r['n'], str(r['network']), r['algo'], r['ga_seed'] or 0))
    with open(os.path.join(raw, 'benchmark.csv'), 'w', newline='') as f:
        w = csv.DictWriter(f, fieldnames=fields, extrasaction='ignore')
        w.writeheader()
        w.writerows(rows)

    summary = {'generated': time.strftime('%Y-%m-%d'), 'trials_per_size': a.trials, 'workers': a.workers,
               'machine': machine(), 'cost_scale_note': f'costs scaled x{rs.SCALE} and rounded for every solver',
               **summarise(rows)}
    bad = [r for r in rows if r['status'] != 'ok' or not r.get('survivable')]
    summary['failed_runs'] = len(bad)
    for path in (os.path.join(raw, 'summary.json'), os.path.join(ROOT, 'site', 'public', 'data', 'benchmark.json')):
        with open(path, 'w') as f:
            json.dump(summary, f, indent=1, default=lambda x: None if isinstance(x, float) and math.isnan(x) else x)
    print(f'done in {time.time() - t0:.0f}s; {len(bad)} failed or non-survivable runs')


if __name__ == '__main__':
    main()
