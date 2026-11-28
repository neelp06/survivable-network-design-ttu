// Keynote shell: one fixed 1920×1080 stage, four slides that dissolve,
// presenter clicks walk through each slide's builds before advancing.
const NS = 'http://www.w3.org/2000/svg';
const qs = new URLSearchParams(location.search);
const CAPTURE = qs.has('capture') ? Math.min(4, Math.max(1, +qs.get('capture') || 1)) : 0;
if (CAPTURE) document.documentElement.classList.add('capture');

const el = (tag, attrs = {}, parent) => {
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(n);
  return n;
};
const txt = (parent, x, y, s, attrs = {}) => { const t = el('text', { x, y, ...attrs }, parent); t.textContent = s; return t; };

/* ---------- stage scaling ---------- */
const stage = document.getElementById('stage');
const fit = () => { const s = Math.min(innerWidth / 1920, innerHeight / 1080); stage.style.transform = `scale(${s})`; };
addEventListener('resize', fit); fit();

/* ---------- slide 2: the square ---------- */
const P = { A: [100, 80], B: [460, 80], C: [460, 440], D: [100, 440] };
function square(svg, edges, cutEdge, ring) {
  const g = { cables: {}, offices: {} };
  for (const [a, b] of edges) {
    g.cables[a + b] = el('line', { class: 'cable', x1: P[a][0], y1: P[a][1], x2: P[b][0], y2: P[b][1] }, svg);
  }
  const [ca, cb] = cutEdge;
  const mx = (P[ca][0] + P[cb][0]) / 2, my = (P[ca][1] + P[cb][1]) / 2;
  g.snip = el('g', { class: 'snipg', opacity: 0 }, svg);
  el('line', { class: 'snip', x1: mx - 26, y1: my - 26, x2: mx + 26, y2: my + 26 }, g.snip);
  el('line', { class: 'snip', x1: mx + 26, y1: my - 26, x2: mx - 26, y2: my + 26 }, g.snip);
  for (const k in P) {
    const o = el('g', { class: 'office' }, svg);
    el('circle', { cx: P[k][0], cy: P[k][1], r: 46 }, o);
    txt(o, P[k][0], P[k][1] + 2, k);
    g.offices[k] = o;
  }
  if (ring) {
    // signal path the long way round: D → A → B → C
    const d = `M${P.D} L${P.A} L${P.B} L${P.C}`;
    g.pulse = el('circle', { class: 'pulse', r: 16, opacity: 0 }, svg);
    if (!CAPTURE) {
      const m = el('animateMotion', { dur: '2.4s', repeatCount: 'indefinite', path: d, keyPoints: '0;1', keyTimes: '0;1', calcMode: 'linear' }, g.pulse);
      g.motion = m;
    }
  }
  return g;
}
const tree = square(document.querySelector('#figTree svg'), [['A', 'B'], ['B', 'C'], ['C', 'D']], ['C', 'D']);
const ring = square(document.querySelector('#figRing svg'), [['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'A']], ['C', 'D'], true);
const figTree = document.getElementById('figTree');
const figRing = document.getElementById('figRing');
figTree.classList.add('b'); figRing.classList.add('b');
const verdictTree = figTree.querySelector('.verdict');
const verdictRing = figRing.querySelector('.verdict');
verdictTree.classList.add('b');

function setCut(g, on, ringMode) {
  g.cables.CD.classList.toggle('cut', on);
  g.snip.setAttribute('opacity', on ? 1 : 0);
  if (!ringMode) g.offices.D.classList.toggle('lost', on);
  else {
    ['DA', 'AB', 'BC'].forEach((k) => g.cables[k].classList.toggle('route', on));
    g.pulse.setAttribute('opacity', on && !CAPTURE ? 1 : 0);
  }
}

const s2 = {
  steps: 4,
  apply(step) {
    figTree.classList.toggle('off', step < 1);
    setCut(tree, step >= 2, false);
    verdictTree.classList.toggle('off', step < 2);
    figRing.classList.toggle('off', step < 3);
    setCut(ring, step >= 3, true);
  },
};

/* ---------- slide 3: charts ---------- */
const COL = { brute_force: 'var(--bf)', genetic: 'var(--ga)', greedy: 'var(--gr)' };
const NAME = { brute_force: 'Brute force', genetic: 'Genetic', greedy: 'Greedy' };
const log = Math.log10;

function runtimeChart(svg, data) {
  const L = 130, R = 690, T = 70, B = 580;
  const xmin = log(5), xmax = log(50), ymin = -3, ymax = 10;
  const X = (n) => L + ((log(n) - xmin) / (xmax - xmin)) * (R - L);
  const Y = (ms) => B - ((log(ms) - ymin) / (ymax - ymin)) * (B - T);
  const ax = el('g', { class: 'ax' }, svg);
  const yt = [[1e-3, '1 µs'], [1, '1 ms'], [1e3, '1 sec'], [6e4, '1 min'], [3.6e6, '1 hour'], [8.64e7, '1 day'], [2.592e9, '1 month']];
  for (const [v, s] of yt) { el('line', { x1: L, x2: R + 20, y1: Y(v), y2: Y(v) }, ax); txt(ax, L - 18, Y(v) + 8, s, { 'text-anchor': 'end' }); }
  el('line', { class: 'base', x1: L, x2: R + 20, y1: B + 20, y2: B + 20 }, ax);
  for (const n of [5, 6, 7, 8, 10, 20, 30, 40, 50]) txt(ax, X(n), B + 56, n, { 'text-anchor': 'middle' });
  txt(ax, (L + R) / 2, B + 98, 'Number of sites (log scale)', { 'text-anchor': 'middle', class: 'ttl' });

  const series = [];
  const mk = (algo, pts, proj, label, notes) => {
    const g = el('g', { class: 'series off' }, svg);
    const d = pts.map(([n, v], i) => `${i ? 'L' : 'M'}${X(n).toFixed(1)},${Y(v).toFixed(1)}`).join('');
    const ln = el('path', { class: 'ln', d, stroke: COL[algo], pathLength: 1, 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1 }, g);
    let pj;
    if (proj) {
      const last = pts[pts.length - 1];
      const pd = [last, ...proj].map(([n, v], i) => `${i ? 'L' : 'M'}${X(n).toFixed(1)},${Y(v).toFixed(1)}`).join('');
      pj = el('path', { class: 'proj', d: pd, stroke: COL[algo] }, g);
      proj.forEach(([n, v]) => el('circle', { cx: X(n), cy: Y(v), r: 9, fill: 'none', stroke: COL[algo], 'stroke-width': 4 }, g));
    }
    pts.forEach(([n, v]) => el('circle', { cx: X(n), cy: Y(v), r: 8, fill: COL[algo] }, g));
    txt(g, label[0], label[1], NAME[algo], { fill: COL[algo] });
    (notes || []).forEach(([x, y, s, anchor]) => txt(g, x, y, s, { class: 'note', 'text-anchor': anchor || 'start' }));
    series.push({ g, ln });
    return g;
  };
  const S = data.small, Lg = data.large;
  const sm = Object.keys(S).map(Number).sort((a, b) => a - b);
  const lg = Object.keys(Lg).map(Number).sort((a, b) => a - b);
  const all = (a) => [...sm.map((n) => [n, S[n][a].time_ms.mean]), ...lg.map((n) => [n, Lg[n][a].time_ms.mean])];
  const gr = all('greedy'), ga = all('genetic');
  const bf = sm.map((n) => [n, S[n].brute_force.time_ms.mean]);
  const bf8 = S[8].brute_force.time_ms.mean;
  mk('greedy', gr, null, [R + 26, Y(gr[gr.length - 1][1]) + 9], [[R + 26, Y(gr[gr.length - 1][1]) + 42, 'under 1 ms', 'start']]);
  mk('genetic', ga, null, [R + 26, Y(ga[ga.length - 1][1]) + 9], [[R + 26, Y(ga[ga.length - 1][1]) + 42, `${(ga[ga.length - 1][1] / 1000).toFixed(1)} s at 50`, 'start']]);
  mk('brute_force', bf, [[9, 3.5 * 3.6e6], [10, 75 * 8.64e7]], [X(10) + 22, Y(75 * 8.64e7) - 30], [
    [X(8) - 18, Y(bf8) + 8, `${Math.round(bf8 / 1000)} s`, 'end'],
    [X(9) + 22, Y(3.5 * 3.6e6) + 18, '≈ 3.5 hours', 'start'],
    [X(10) + 22, Y(75 * 8.64e7) + 8, '≈ 75 days (projected)', 'start'],
  ]);
  return series; // order: greedy, genetic, brute force
}

function costChart(svg, data) {
  const T = 90, B = 580, ymax = 60;
  const Y = (v) => B - (v / ymax) * (B - T);
  const panels = [
    { suite: 'small', L: 110, R: 380, title: '5–8 sites', sub: 'vs. the true cheapest', algos: ['genetic', 'greedy'] },
    { suite: 'large', L: 470, R: 740, title: '10–50 sites', sub: 'vs. the MST floor', algos: ['genetic', 'greedy'] },
  ];
  const ax = el('g', { class: 'ax' }, svg);
  for (const v of [0, 20, 40, 60]) {
    txt(ax, 92, Y(v) + 8, v ? `+${v}%` : '0%', { 'text-anchor': 'end' });
    for (const p of panels) el('line', { class: v ? '' : 'base', x1: p.L - 10, x2: p.R + 10, y1: Y(v), y2: Y(v) }, ax);
  }
  const g = el('g', { class: 'series off' }, svg);
  const lines = [];
  for (const p of panels) {
    const ns = Object.keys(data[p.suite]).map(Number).sort((a, b) => a - b);
    const X = (n) => p.L + ((n - ns[0]) / (ns[ns.length - 1] - ns[0])) * (p.R - p.L);
    txt(ax, (p.L + p.R) / 2, 22, p.title, { 'text-anchor': 'middle', class: 'panel-title' });
    txt(ax, (p.L + p.R) / 2, 54, p.sub, { 'text-anchor': 'middle', class: 'panel-sub' });
    ns.forEach((n) => txt(ax, X(n), B + 46, n, { 'text-anchor': 'middle' }));
    for (const a of p.algos) {
      const pts = ns.map((n) => [X(n), Y(data[p.suite][n][a].gap_pct.mean)]);
      const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('');
      lines.push(el('path', { class: 'ln', d, stroke: COL[a], pathLength: 1, 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1 }, g));
      pts.forEach(([x, y]) => el('circle', { cx: x, cy: y, r: 8, fill: COL[a] }, g));
      if (p.suite === 'large') { const [x, y] = pts[pts.length - 1]; txt(g, x + 22, y + 10, NAME[a], { fill: COL[a] }); }
    }
  }
  txt(ax, 425, B + 98, 'Number of sites', { 'text-anchor': 'middle', class: 'ttl' });
  // annotations in the small panel
  const gsm = data.small; const ns = Object.keys(gsm);
  const hits = ns.reduce((t, n) => t + gsm[n].genetic.optimal_hits, 0), tot = ns.reduce((t, n) => t + gsm[n].genetic.gap_pct.count, 0);
  txt(g, 245, Y(0) - 22, `GA: true cheapest ${hits} of ${tot}`, { class: 'note', 'text-anchor': 'middle', fill: 'var(--ga)' });
  const gmin = Math.min(...ns.map((n) => gsm[n].greedy.gap_pct.mean)), gmax = Math.max(...ns.map((n) => gsm[n].greedy.gap_pct.mean));
  txt(g, 245, Y(gmax) - 34, `Greedy: +${Math.round(gmin)}–${Math.round(gmax)}%`, { class: 'note', 'text-anchor': 'middle', fill: 'var(--gr)' });
  return [{ g, ln: lines }];
}

let s3series = [];
const s3 = {
  steps: 4,
  apply(step) {
    // steps 1..3 build runtime lines (greedy, GA, brute force), step 4 the cost chart
    s3series.forEach((s, i) => {
      const on = step >= i + 1;
      s.g.classList.toggle('off', !on);
      [].concat(s.ln).forEach((p) => p.setAttribute('stroke-dashoffset', on ? 0 : 1));
    });
  },
};

/* ---------- slide 4 ---------- */
const takes = [...document.querySelectorAll('.take li')];
const s4 = { steps: 3, apply(step) { takes.forEach((li) => li.classList.toggle('off', +li.dataset.b > step)); } };
const s1 = { steps: 0, apply() {} };

/* ---------- deck engine ---------- */
const slides = [...document.querySelectorAll('.slide')];
const ctrl = [s1, s2, s3, s4];
let cur = 0, step = 0;
const count = document.getElementById('count');
function show(i, st) {
  cur = i; step = st;
  slides.forEach((s, k) => s.classList.toggle('on', k === i));
  slides[i].dataset.step = st;
  ctrl[i].apply(st);
  count.textContent = `${i + 1} / 4`;
}
function next() {
  if (step < ctrl[cur].steps) show(cur, step + 1);
  else if (cur < 3) show(cur + 1, 0);
}
function prev() {
  if (step > 0) show(cur, step - 1);
  else if (cur > 0) show(cur - 1, ctrl[cur - 1].steps);
}
addEventListener('keydown', (e) => {
  if (['ArrowRight', 'ArrowDown', ' ', 'PageDown', 'Enter'].includes(e.key)) { e.preventDefault(); next(); }
  else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); prev(); }
  else if (e.key === 'Home') show(0, 0);
  else if (e.key === 'End') show(3, ctrl[3].steps);
  else if (/^[1-4]$/.test(e.key)) show(+e.key - 1, 0);
});
addEventListener('click', (e) => { (e.clientX < innerWidth * 0.2 ? prev : next)(); });

const ready = fetch('../../public/data/benchmark.json').then((r) => r.json()).then((data) => {
  s3series = [...runtimeChart(document.getElementById('runtime'), data), ...costChart(document.getElementById('cost'), data)];
});

if (CAPTURE) {
  // final state, no motion: set before data, then re-apply once charts exist
  show(CAPTURE - 1, ctrl[CAPTURE - 1].steps);
  ready.then(() => show(CAPTURE - 1, ctrl[CAPTURE - 1].steps));
} else {
  show(0, 0);
  ready.then(() => show(cur, step));
}
