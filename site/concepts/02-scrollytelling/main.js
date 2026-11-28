// Sticky-graphic scrollytelling: one SVG stays pinned on the right and morphs
// between states as text steps scroll past on the left.
import gsap from 'gsap';

const NS = 'http://www.w3.org/2000/svg';
const qs = new URLSearchParams(location.search);
const CAPTURE = qs.has('capture') ? Math.min(4, Math.max(1, +qs.get('capture') || 1)) : 0;
if (CAPTURE) document.documentElement.classList.add('capture');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DUR = CAPTURE || reduced ? 0 : 0.9;

const el = (tag, attrs = {}, parent) => {
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(n);
  return n;
};
const txt = (parent, x, y, s, attrs = {}) => { const t = el('text', { x, y, ...attrs }, parent); if (attrs.fill) t.style.fill = attrs.fill; t.textContent = s; return t; };
const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const C = { ink: css('--ink'), dim: css('--dim'), bf: css('--bf'), ga: css('--ga'), gr: css('--gr'), cut: css('--cut'), ok: css('--ok'), bg: css('--bg') };
const ALG = { brute_force: C.bf, genetic: C.ga, greedy: C.gr };
const NAME = { brute_force: 'Brute force', genetic: 'GA', greedy: 'Greedy' };

const svg = document.getElementById('g');
const log = Math.log10;

const [bench, campus] = await Promise.all([
  fetch('../../public/data/benchmark.json').then((r) => r.json()),
  fetch('../../public/data/runs/ttu_full.json').then((r) => r.json()),
]);

/* ---------- campus coordinates ---------- */
const nodes = campus.nodes;
const xs = nodes.map((n) => n.x), ys = nodes.map((n) => n.y);
const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
const sc = Math.min(880 / (x1 - x0), 560 / (y1 - y0));
const CP = nodes.map((n) => [500 + (n.x - (x0 + x1) / 2) * sc, 505 - (n.y - (y0 + y1) / 2) * sc]);

/* ---------- layers (back to front) ---------- */
const L = {};
['campus', 'square', 'rtFull', 'rtHalf', 'costHalf', 'pool', 'letters', 'caps'].forEach((k) => { L[k] = el('g', { opacity: 0 }, svg); });
L.pool.setAttribute('opacity', 1);

// campus edges (GA design)
const campusEdges = campus.results.genetic.chosen.map(([i, j]) => el('line', { class: 'campus-edge', x1: CP[i][0], y1: CP[i][1], x2: CP[j][0], y2: CP[j][1], stroke: '#6d7888' }, L.campus));

// square
const SQ = { A: [320, 260], B: [680, 260], C: [680, 620], D: [320, 620] };
const E = {};
for (const k of ['AB', 'BC', 'CD', 'DA']) { const [a, b] = [SQ[k[0]], SQ[k[1]]]; E[k] = el('line', { class: 'edge', stroke: C.ink, x1: a[0], y1: a[1], x2: b[0], y2: b[1] }, L.square); }
const mid = [(SQ.C[0] + SQ.D[0]) / 2, SQ.C[1]];
const snip = el('g', { opacity: 0 }, L.square);
el('line', { x1: mid[0] - 22, y1: mid[1] - 22, x2: mid[0] + 22, y2: mid[1] + 22, stroke: C.cut, 'stroke-width': 8, 'stroke-linecap': 'round' }, snip);
el('line', { x1: mid[0] + 22, y1: mid[1] - 22, x2: mid[0] - 22, y2: mid[1] + 22, stroke: C.cut, 'stroke-width': 8, 'stroke-linecap': 'round' }, snip);
const pulse = el('circle', { class: 'pulse', r: 13, opacity: 0 }, L.square);
if (!CAPTURE) el('animateMotion', { dur: '2.2s', repeatCount: 'indefinite', path: `M${SQ.D} L${SQ.A} L${SQ.B} L${SQ.C}` }, pulse);
const letters = {};
for (const k in SQ) letters[k] = txt(L.letters, SQ[k][0], SQ[k][1] + 2, k, { class: 'office-t' });
const sqTitle = txt(L.square, 500, 120, '', { class: 'gtitle', 'text-anchor': 'middle', 'font-size': 40 });
const sqVerdict = txt(L.square, 500, 760, '', { 'text-anchor': 'middle', 'font-size': 34, 'font-weight': 800 });

// captions
const capCampus = el('g', { opacity: 0 }, L.caps);
txt(capCampus, 500, 110, 'Tennessee Tech campus · 54 buildings', { class: 'gtitle', 'text-anchor': 'middle' });
txt(capCampus, 500, 150, 'one survivable cable plan found by the genetic algorithm', { class: 'gsub', 'text-anchor': 'middle' });
txt(capCampus, 500, 840, 'Building positions: OpenStreetMap', { class: 'gsub', 'text-anchor': 'middle' });
const capFinal = el('g', { opacity: 0 }, L.caps);
const ttu = bench.campus.ttu_full;
const gaCost = ttu.genetic.cost.mean, grCost = ttu.greedy.cost.mean;
const fmt = (v) => '$' + Math.round(v).toLocaleString('en-US');
txt(capFinal, 500, 62, 'On the TTU campus (54 buildings), on average', { class: 'gsub', 'text-anchor': 'middle' });
txt(capFinal, 270, 140, fmt(gaCost), { class: 'bignum', 'text-anchor': 'middle', fill: C.ga });
txt(capFinal, 270, 178, 'genetic algorithm', { class: 'gsub', 'text-anchor': 'middle' });
txt(capFinal, 730, 140, fmt(grCost), { class: 'bignum', 'text-anchor': 'middle', fill: C.gr });
txt(capFinal, 730, 178, `greedy · about $64,000 (${Math.round((grCost / gaCost - 1) * 100)}%) more`, { class: 'gsub', 'text-anchor': 'middle' });
txt(capFinal, 500, 850, 'GA design shown · costs are planning estimates', { class: 'gsub', 'text-anchor': 'middle' });

/* ---------- charts ---------- */
const sm = Object.keys(bench.small).map(Number).sort((a, b) => a - b);
const lg = Object.keys(bench.large).map(Number).sort((a, b) => a - b);
const pathOf = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('');

function runtime(g, box, compact) {
  const { L: l, R: r, T: t, B: b } = box;
  const X = (n) => l + ((log(n) - log(5)) / (log(50) - log(5))) * (r - l);
  const Y = (ms) => b - ((log(ms) + 3) / 13) * (b - t);
  txt(g, l - 110, t - (compact ? 40 : 70), 'How long each method takes', { class: 'gtitle' });
  if (!compact) txt(g, l - 110, t - 36, 'average time per network · log scale', { class: 'gsub' });
  const grid = el('g', { class: 'grid' }, g);
  const ticks = compact ? [[1e-3, '1 µs'], [1, '1 ms'], [1e3, '1 sec'], [3.6e6, '1 hour'], [2.592e9, '1 month']]
    : [[1e-3, '1 µs'], [1, '1 ms'], [1e3, '1 sec'], [6e4, '1 min'], [3.6e6, '1 hour'], [8.64e7, '1 day'], [2.592e9, '1 month']];
  for (const [v, s] of ticks) { el('line', { x1: l, x2: r, y1: Y(v), y2: Y(v) }, grid); txt(g, l - 14, Y(v) + 7, s, { class: 'lbl', 'text-anchor': 'end' }); }
  el('line', { class: 'base', x1: l, x2: r, y1: b + 12, y2: b + 12 }, grid);
  for (const n of [5, 6, 7, 8, 10, 20, 30, 40, 50]) txt(g, X(n), b + 40, n, { class: 'lbl', 'text-anchor': 'middle' });
  if (!compact) txt(g, (l + r) / 2, b + 76, 'number of sites', { class: 'lbl', 'text-anchor': 'middle' });
  else txt(g, r + 40, b + 40, 'sites', { class: 'lbl' });
  const pts = [], lines = [];
  const series = (a, list) => {
    const p = list.map(([n, v]) => [X(n), Y(v)]);
    lines.push(el('path', { class: 'ser', d: pathOf(p), stroke: ALG[a], pathLength: 1, 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1 }, g));
    p.forEach(([x, y]) => pts.push([x, y, ALG[a]]));
    return p;
  };
  const S = bench.small, Lg = bench.large;
  const bfp = series('brute_force', sm.map((n) => [n, S[n].brute_force.time_ms.mean]));
  const all = (a) => [...sm.map((n) => [n, S[n][a].time_ms.mean]), ...lg.map((n) => [n, Lg[n][a].time_ms.mean])];
  const gap = series('genetic', all('genetic'));
  const grp = series('greedy', all('greedy'));
  // projected brute force
  const proj = [[9, 3.5 * 3.6e6], [10, 75 * 8.64e7]].map(([n, v]) => [X(n), Y(v)]);
  el('path', { class: 'proj', d: pathOf([bfp[bfp.length - 1], ...proj]), stroke: C.bf }, g);
  proj.forEach(([x, y]) => el('circle', { cx: x, cy: y, r: 7, fill: C.bg, stroke: C.bf, 'stroke-width': 3 }, g));
  txt(g, proj[1][0] + 16, proj[1][1] + 8, compact ? 'Brute force: ≈ 75 days at 10 (projected)' : '≈ 75 days at 10 sites (projected)', { class: 'lbl-ink', fill: compact ? C.bf : C.ink });
  if (!compact) {
    txt(g, proj[0][0] + 16, proj[0][1] + 8, '≈ 3.5 hours at 9', { class: 'lbl-ink' });
    txt(g, bfp[3][0] - 14, bfp[3][1] + 8, '49 s at 8', { class: 'lbl-ink', 'text-anchor': 'end' });
    txt(g, X(5), Y(3.6e6) - 6, 'Brute force', { class: 'lbl-ink', fill: C.bf });
  }
  const end = (p, a, dy = 8) => txt(g, p[p.length - 1][0] + 16, p[p.length - 1][1] + dy, NAME[a], { class: 'lbl-ink', fill: ALG[a] });
  end(gap, 'genetic'); end(grp, 'greedy');
  return { pts, lines };
}

function cost(g, box) {
  const { T: t, B: b } = box, ymax = 60;
  const Y = (v) => b - (v / ymax) * (b - t);
  txt(g, 40, t - 80, 'How much more each design costs', { class: 'gtitle' });
  const panels = [
    { suite: 'small', l: 150, r: 430, title: '5–8 sites, vs. the true cheapest' },
    { suite: 'large', l: 530, r: 810, title: '10–50 sites, vs. the MST floor' },
  ];
  const grid = el('g', { class: 'grid' }, g);
  for (const v of [0, 20, 40, 60]) {
    txt(g, 136, Y(v) + 7, v ? `+${v}%` : '0%', { class: 'lbl', 'text-anchor': 'end' });
    for (const p of panels) el('line', { class: v ? '' : 'base', x1: p.l - 8, x2: p.r + 8, y1: Y(v), y2: Y(v) }, grid);
  }
  const pts = [], lines = [];
  for (const p of panels) {
    const ns = Object.keys(bench[p.suite]).map(Number).sort((a, c) => a - c);
    const X = (n) => p.l + ((n - ns[0]) / (ns[ns.length - 1] - ns[0])) * (p.r - p.l);
    txt(g, p.l - 8, t - 30, p.title, { class: 'gsub' });
    ns.forEach((n) => txt(g, X(n), b + 36, n, { class: 'lbl', 'text-anchor': 'middle' }));
    for (const a of ['genetic', 'greedy']) {
      const q = ns.map((n) => [X(n), Y(bench[p.suite][n][a].gap_pct.mean)]);
      lines.push(el('path', { class: 'ser', d: pathOf(q), stroke: ALG[a], pathLength: 1, 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1 }, g));
      q.forEach(([x, y]) => pts.push([x, y, ALG[a]]));
      if (p.suite === 'large') txt(g, q[q.length - 1][0] + 16, q[q.length - 1][1] + 8, NAME[a], { class: 'lbl-ink', fill: ALG[a] });
    }
  }
  txt(g, 150, Y(52), 'Greedy: +10–18%', { class: 'lbl-ink', fill: C.gr });
  txt(g, 150, Y(42), 'GA: 0%, every time', { class: 'lbl-ink', fill: C.ga });
  return { pts, lines };
}

const rtFull = runtime(L.rtFull, { L: 160, R: 790, T: 170, B: 740 }, false);
const rtHalf = runtime(L.rtHalf, { L: 160, R: 610, T: 90, B: 360 }, true);
const cHalf = cost(L.costHalf, { T: 590, B: 800 });

/* ---------- the pool of morphing dots ---------- */
const pool = CP.map(([x, y]) => el('circle', { cx: x, cy: y, r: 6, fill: C.ink }, L.pool));

const hide = (x, y) => ({ x, y, r: 0, fill: C.ink, op: 0 });
const STATES = {
  campus: { layers: { campus: 1, caps: 1 }, dots: (i) => ({ x: CP[i][0], y: CP[i][1], r: 7, fill: C.ink, op: 1 }) },
  tree: { layers: { square: 1, letters: 1 }, sq: 'tree' },
  cut: { layers: { square: 1, letters: 1 }, sq: 'cut' },
  ring: { layers: { square: 1, letters: 1 }, sq: 'ring' },
  runtime: { layers: { rtFull: 1 }, dots: (i) => { const p = rtFull.pts[i]; return p ? { x: p[0], y: p[1], r: 8, fill: p[2], op: 1 } : hide(475, 455); } },
  both: { layers: { rtHalf: 1, costHalf: 1 }, dots: (i) => { const p = rtHalf.pts[i] || cHalf.pts[i - rtHalf.pts.length]; return p ? { x: p[0], y: p[1], r: 6.5, fill: p[2], op: 1 } : hide(480, 470); } },
  final: { layers: { campus: 1, caps: 1 }, dots: (i) => ({ x: CP[i][0], y: CP[i][1], r: 7, fill: C.ink, op: 1 }) },
};
// which campus nodes become offices A–D: the ones nearest each square corner
const cornerOf = {};
for (const k of ['A', 'B', 'C', 'D']) {
  let best = -1, bd = 1e9;
  CP.forEach((p, i) => { if (Object.values(cornerOf).includes(i)) return; const d = Math.hypot(p[0] - SQ[k][0], p[1] - SQ[k][1]); if (d < bd) { bd = d; best = i; } });
  cornerOf[k] = best;
}
const officeIdx = Object.fromEntries(Object.entries(cornerOf).map(([k, i]) => [i, k]));
const sqDots = (mode) => (i) => {
  const k = officeIdx[i];
  if (!k) { const near = Object.keys(SQ).reduce((a, c) => (Math.hypot(CP[i][0] - SQ[c][0], CP[i][1] - SQ[c][1]) < Math.hypot(CP[i][0] - SQ[a][0], CP[i][1] - SQ[a][1]) ? c : a)); return hide(SQ[near][0], SQ[near][1]); }
  const lost = mode === 'cut' && k === 'D';
  return { x: SQ[k][0], y: SQ[k][1], r: 40, fill: lost ? '#5a2a2a' : C.ink, op: 1 };
};
['tree', 'cut', 'ring'].forEach((s) => { STATES[s].dots = sqDots(s); });

let current = null;
function setState(name, instant) {
  if (name === current) return;
  current = name;
  const S = STATES[name];
  const d = instant ? 0 : DUR;
  for (const k of Object.keys(L)) if (k !== 'pool') gsap.to(L[k], { attr: { opacity: S.layers[k] ? 1 : 0 }, duration: d * 0.7, delay: S.layers[k] ? d * 0.35 : 0 });
  pool.forEach((c, i) => {
    const t = S.dots(i);
    gsap.to(c, { attr: { cx: t.x, cy: t.y, r: t.r, fill: t.fill, opacity: t.op }, duration: d, ease: 'power2.inOut', delay: instant ? 0 : (i % 22) * 0.006 });
  });
  // chart lines draw in
  const drawSets = { runtime: rtFull.lines, both: [...rtHalf.lines, ...cHalf.lines] };
  for (const key in drawSets) for (const p of drawSets[key]) {
    if (key === name) gsap.fromTo(p, { attr: { 'stroke-dashoffset': instant ? 0 : 1 } }, { attr: { 'stroke-dashoffset': 0 }, duration: instant ? 0 : 1.3, delay: instant ? 0 : 0.5, ease: 'power2.inOut' });
  }
  // campus colouring and captions
  gsap.to(campusEdges, { attr: { stroke: name === 'final' ? C.ga : '#6d7888' }, duration: d });
  gsap.to(capCampus, { attr: { opacity: name === 'campus' ? 1 : 0 }, duration: d * 0.6 });
  gsap.to(capFinal, { attr: { opacity: name === 'final' ? 1 : 0 }, duration: d * 0.6 });
  // square details
  if (S.sq) {
    const m = S.sq;
    const edgeCol = (k) => (k === 'CD' && m !== 'tree' ? C.cut : m === 'ring' ? C.ok : C.ink);
    for (const k in E) {
      const on = k === 'DA' ? m === 'ring' : true;
      gsap.to(E[k], { attr: { stroke: edgeCol(k), opacity: on ? 1 : 0 }, duration: d * 0.6 });
      E[k].setAttribute('stroke-dasharray', k === 'CD' && m !== 'tree' ? '16 14' : 'none');
    }
    gsap.to(snip, { attr: { opacity: m === 'tree' ? 0 : 1 }, duration: d * 0.5 });
    pulse.setAttribute('opacity', m === 'ring' && !CAPTURE ? 1 : 0);
    letters.D.setAttribute('fill', m === 'cut' ? '#c9a3a3' : C.bg);
    sqTitle.textContent = m === 'ring' ? 'Ring · 4 cables · cost 4' : 'Tree · 3 cables · cost 3';
    sqVerdict.textContent = { tree: 'Connected, as long as nothing breaks', cut: 'One cut: office D is cut off', ring: 'Any one cut: still connected' }[m];
    sqVerdict.style.fill = { tree: C.dim, cut: C.cut, ring: C.ok }[m];
  }
}

/* ---------- scroll + keys ---------- */
const steps = [...document.querySelectorAll('.step')];
let idx = 0;
const activate = (i, instant) => {
  idx = i;
  steps.forEach((s, k) => s.classList.toggle('active', k === i));
  setState(steps[i].dataset.state, instant);
};
const io = new IntersectionObserver((ents) => {
  for (const e of ents) if (e.isIntersecting) activate(steps.indexOf(e.target), false);
}, { rootMargin: '-45% 0px -45% 0px' });
const centerOn = (i, behavior) => {
  const r = steps[i].getBoundingClientRect();
  scrollTo({ top: scrollY + r.top + r.height / 2 - innerHeight / 2, behavior });
};
addEventListener('keydown', (e) => {
  if (['ArrowDown', 'ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); centerOn(Math.min(steps.length - 1, idx + 1), 'smooth'); }
  else if (['ArrowUp', 'ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); centerOn(Math.max(0, idx - 1), 'smooth'); }
  else if (/^[1-4]$/.test(e.key)) { const s = document.querySelector(`[data-slide="${e.key}"] .step`); centerOn(steps.indexOf(s), 'smooth'); }
});
const bar = document.getElementById('bar');
addEventListener('scroll', () => { bar.style.width = (scrollY / (document.documentElement.scrollHeight - innerHeight)) * 100 + '%'; }, { passive: true });

if (CAPTURE) {
  history.scrollRestoration = 'manual';
  const last = [...document.querySelectorAll(`[data-slide="${CAPTURE}"] .step`)].pop();
  const i = steps.indexOf(last);
  centerOn(i, 'instant');
  activate(i, true);
} else {
  activate(0, true);
  steps.forEach((s) => io.observe(s));
}
