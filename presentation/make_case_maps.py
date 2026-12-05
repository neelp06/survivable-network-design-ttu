"""Draw the TTU case-study maps for the PowerPoint slides.

Reads the solvers' saved answers in presentation/data/ (ttu_full.json and
ttu_quad7.json, written by scripts/sim/run_solvers.py) and writes PNGs to
presentation/img/. Buildings are OpenStreetMap footprints (ODbL).

Usage:  python3 presentation/make_case_maps.py      (needs matplotlib)
"""
import json
import os

import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import Polygon

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, 'data')
OUT = os.path.join(HERE, 'img')

# Same three colors as the slides (build_results_slides.js)
COL = {'brute_force': '#2F6FD6', 'genetic': '#C42A8C', 'greedy': '#C98500'}
BLDG = '#D9DCE3'
BLDG_EDGE = '#B5BAC6'
SITE = '#2B2F3A'


def load(name):
    with open(os.path.join(DATA, name + '.json')) as f:
        return json.load(f)


def draw(ax, net, chosen, color, phase=None, highlight=None, labels=False, pad=40):
    nodes = net['nodes']
    for n in nodes:
        fp = n.get('footprint') or []
        if len(fp) > 3:
            ax.add_patch(Polygon(fp, closed=True, fc=BLDG, ec=BLDG_EDGE, lw=0.6, zorder=1))
    for k, (a, b) in enumerate(chosen):
        A, B = nodes[a], nodes[b]
        added = phase is not None and phase[k] == 'added'
        ax.plot([A['x'], B['x']], [A['y'], B['y']], color=color, lw=3.2 if added else 2.4,
                ls=(0, (4, 2.2)) if added else '-', solid_capstyle='round', zorder=3)
    xs = [n['x'] for n in nodes]
    ys = [n['y'] for n in nodes]
    ax.scatter(xs, ys, s=26 if len(nodes) > 10 else 60, c=SITE, edgecolors='white', linewidths=1.2, zorder=4)
    if labels:
        # label placement per building, so names sit clear of the cables
        place = {'T.J. Farr Building': ((-12, 0), 'right', 'center'),
                 'Derryberry Hall': ((12, 0), 'left', 'center'),
                 'Kittrell Hall': ((12, 0), 'left', 'center'),
                 'Bartoo Hall': ((-12, 0), 'right', 'center'),
                 'Memorial Gym': ((0, -12), 'center', 'top'),
                 'Jere Whitson Memorial Building': ((0, -12), 'center', 'top')}
        for n in nodes:
            off, ha, va = place.get(n['name'], ((0, 10), 'center', 'bottom'))
            ax.annotate(n['name'], (n['x'], n['y']), xytext=off, textcoords='offset points',
                        ha=ha, va=va, fontsize=10.5, color=SITE, zorder=5,
                        bbox=dict(boxstyle='round,pad=0.18', fc='white', ec='none', alpha=0.9))
    ax.set_aspect('equal')
    ax.set_xlim(min(xs) - pad, max(xs) + pad)
    ax.set_ylim(min(ys) - pad, max(ys) + pad)
    ax.axis('off')


def save(fig, name):
    path = os.path.join(OUT, name)
    fig.savefig(path, dpi=220, facecolor='white', bbox_inches='tight', pad_inches=0.05)
    plt.close(fig)
    print('wrote', os.path.relpath(path))


def main():
    os.makedirs(OUT, exist_ok=True)
    plt.rcParams['font.family'] = 'DejaVu Sans'
    full, quad = load('ttu_full'), load('ttu_quad7')
    for net in (full, quad):
        for algo, r in net['results'].items():
            if r.get('status') == 'ok':
                assert r['survivable'] and not r['bridges'], (net['name'], algo)

    # Full campus, 54 buildings: greedy and genetic (seed 1, the design the site showed)
    for algo in ('greedy', 'genetic'):
        r = full['results'][algo]
        fig, ax = plt.subplots(figsize=(6.4, 5.6))
        draw(ax, full, r['chosen'], COL[algo], phase=r.get('phase'))
        save(fig, f'ttu_full_{algo}.png')

    # Main quad, 7 buildings: brute force optimum and greedy
    for algo in ('brute_force', 'greedy'):
        r = quad['results'][algo]
        fig, ax = plt.subplots(figsize=(6.4, 5.6))
        draw(ax, quad, r['chosen'], COL[algo], phase=r.get('phase'), labels=True, pad=60)
        save(fig, f'ttu_quad7_{algo}.png')


if __name__ == '__main__':
    main()
