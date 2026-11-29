// Keynote shell: one fixed 1920×1080 stage scaled to the screen. Each slide has
// numbered builds; → walks through a slide's builds, then dissolves to the next.
// The 3D campus (world.js) fades in behind the title and case-study slides.
// ?capture=N shows slide N (1-based) in its final state with no motion (PDF export).
import './style.css';
import gsap from 'gsap';
import QRCode from 'qrcode';
import { runtimeChart, gapChart, summaryTable, bindNumbers } from './charts.js';

const BASE = import.meta.env.BASE_URL;
const REPO = 'https://github.com/neelp06/survivable-network-design-ttu';
const qs = new URLSearchParams(location.search);
const capArg = qs.get('capture') || '';
const CAPTURE = qs.has('capture') ? parseInt(capArg, 10) || 1 : 0;
const CAP_STEP = capArg.includes('.') ? +capArg.split('.')[1] : null;
if (CAPTURE) document.documentElement.classList.add('capture');
const reduced = CAPTURE || matchMedia('(prefers-reduced-motion: reduce)').matches;
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent?.appendChild(e); return e; };

/* ---------- stage scaling ---------- */
const stage = document.getElementById('stage');
const fit = () => {
  const s = Math.min(innerWidth / 1920, innerHeight / 1080);
  stage.style.transform = `translate(${(innerWidth - 1920 * s) / 2}px, ${(innerHeight - 1080 * s) / 2}px) scale(${s})`;
};
addEventListener('resize', fit); fit();

document.querySelectorAll('[data-qr]').forEach((c) => QRCode.toCanvas(c, REPO, { margin: 1, width: c.classList.contains('big') ? 440 : 200, color: { dark: '#050506', light: '#ffffff' } }));

/* ---------- slide hooks ---------- */
const hooks = {};

// The Question: tree, cut, ring with the long way round, answer
(function question() {
  const P = { A: [100, 80], B: [460, 80], C: [460, 440], D: [100, 440] };
  const build = (svg, edges, ring) => {
    const g = { cables: {}, offices: {} };
    for (const [a, b] of edges) g.cables[a + b] = el('line', { class: 'cable', x1: P[a][0], y1: P[a][1], x2: P[b][0], y2: P[b][1] }, svg);
    const mx = (P.C[0] + P.D[0]) / 2, my = P.C[1];
    g.snip = el('g', { class: 'snip', opacity: 0 }, svg);
    el('line', { x1: mx - 26, y1: my - 26, x2: mx + 26, y2: my + 26 }, g.snip);
    el('line', { x1: mx + 26, y1: my - 26, x2: mx - 26, y2: my + 26 }, g.snip);
    for (const k in P) { const o = el('g', { class: 'office' }, svg); el('circle', { cx: P[k][0], cy: P[k][1], r: 46 }, o); const t = el('text', { x: P[k][0], y: P[k][1] + 2 }, o); t.textContent = k; g.offices[k] = o; }
    if (ring) {
      g.pulse = el('circle', { class: 'pulse', r: 16, opacity: 0, cx: P.D[0], cy: P.D[1] }, svg);
      if (!reduced) el('animateMotion', { dur: '2.4s', repeatCount: 'indefinite', path: `M0,0 L${P.A[0] - P.D[0]},${P.A[1] - P.D[1]} L${P.B[0] - P.D[0]},${P.B[1] - P.D[1]} L${P.C[0] - P.D[0]},${P.C[1] - P.D[1]}` }, g.pulse);
    }
    return g;
  };
  const tree = build(document.querySelector('#figTree svg'), [['A', 'B'], ['B', 'C'], ['C', 'D']]);
  const ring = build(document.querySelector('#figRing svg'), [['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'A']], true);
  const figTree = document.getElementById('figTree'), figRing = document.getElementById('figRing');
  hooks.question = (step) => {
    figTree.classList.toggle('off', step < 1);
    const cutT = step >= 2;
    tree.cables.CD.classList.toggle('cut', cutT); tree.snip.setAttribute('opacity', cutT ? 1 : 0);
    tree.offices.D.classList.toggle('lost', cutT); figTree.querySelector('.verdict').classList.toggle('off', !cutT);
    figRing.classList.toggle('off', step < 3);
    const cutR = step >= 3;
    ring.cables.CD.classList.toggle('cut', cutR); ring.snip.setAttribute('opacity', cutR ? 1 : 0);
    ['DA', 'AB', 'BC'].forEach((k) => ring.cables[k].classList.toggle('route', cutR));
    ring.pulse.setAttribute('opacity', cutR && !reduced ? 1 : 0);
  };
})();

// Brute force: light up the three key code lines with the plain-English steps
hooks.brute = (step) => document.querySelectorAll('#stage [data-slide="brute"] .code .key').forEach((k) => k.classList.toggle('on', +k.dataset.k <= step && step < 4 ? true : step >= 4));

// Genetic: random-key crossover illustration. Each cell is one cable's key;
// the child takes each key from parent A or B, one key mutates to a new random
// value, and sorting the child's keys gives the order the decoder tries cables in.
(function chromo() {
  const rows = document.querySelectorAll('.chromo-row');
  const orderLine = document.querySelector('.chromo-order');
  const A = [0.62, 0.15, 0.33, 0.9, 0.08, 0.47, 0.71, 0.24], B = [0.1, 0.55, 0.3, 0.42, 0.86, 0.19, 0.64, 0.05];
  const fmt = (k) => k.toFixed(2).slice(1); // 0.62 -> ".62"
  const make = (row, keys) => keys.map((k) => { const d = document.createElement('div'); d.className = 'bit key on'; d.textContent = fmt(k); row.appendChild(d); return d; });
  make(rows[0], A); make(rows[1], B).forEach((d) => d.classList.add('from-b'));
  const child = make(rows[2], A);
  let seed = 3; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const breed = () => {
    const mut = (rnd() * A.length) | 0;
    const keys = A.map((a, i) => {
      const fromB = rnd() < 0.5; const k = i === mut ? Math.round(rnd() * 99) / 100 : fromB ? B[i] : a;
      child[i].textContent = fmt(k); child[i].className = 'bit key on' + (fromB ? ' from-b' : '') + (i === mut ? ' mut' : '');
      return k;
    });
    const order = keys.map((k, i) => [k, i + 1]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
    orderLine.innerHTML = '<b>Child tries cables in order:</b> ' + order.join(' → ');
    if (!reduced) gsap.from(child, { scale: 0.6, opacity: 0, duration: 0.4, stagger: 0.03 });
  };
  breed();
  document.querySelector('.chromo').addEventListener('click', (e) => { e.stopPropagation(); breed(); });
})();

// Greedy: tree -> bridges -> patch -> survivable
(function greedyViz() {
  const svg = document.getElementById('greedyViz');
  const N = [[60, 60], [160, 40], [260, 70], [270, 180], [160, 220], [50, 180]];
  const tree = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]];
  const treeL = tree.map(([a, b]) => el('line', { x1: N[a][0], y1: N[a][1], x2: N[b][0], y2: N[b][1], class: 'g-tree' }, svg));
  const rep = el('line', { x1: N[5][0], y1: N[5][1], x2: N[0][0], y2: N[0][1], class: 'g-rep' }, svg);
  N.forEach(([x, y]) => el('circle', { cx: x, cy: y, r: 13 }, svg));
  const label = el('text', { x: 160, y: 262, class: 'g-label' }, svg);
  hooks.greedy = (step) => {
    treeL.forEach((l) => l.classList.toggle('bridge', step === 1));
    treeL.forEach((l) => l.classList.toggle('safe', step >= 2));
    rep.classList.toggle('off', step < 2);
    label.textContent = step < 1 ? '' : step === 1 ? 'tree: every cable is a bridge' : 'patched: no bridges left ✓';
  };
})();

// Results: runtime lines build one at a time, then the cost chart
let rtGroups = [];
hooks.results = (step) => rtGroups.forEach((g, i) => g.classList.toggle('off', step < i + 1));

/* ---------- 3D campus world ---------- */
let world = null;
const canvas = document.getElementById('world');
const worldReady = import('./world.js')
  .then((m) => m.createWorld(canvas, document.getElementById('labels'), BASE, !!CAPTURE))
  .then((w) => {
    world = w;
    document.querySelectorAll('[data-world-count]').forEach((n) => (n.textContent = w.counts[n.dataset.worldCount]));
  })
  .catch((err) => { console.error('world', err); document.documentElement.classList.add('no-world'); });

/* ---------- deck engine ---------- */
const slides = [...document.querySelectorAll('#stage .slide')];
const steps = slides.map((s) => +(s.dataset.steps || 0));
let cur = -1, step = 0;
const count = document.getElementById('count');

function show(i, st, instant) {
  i = Math.max(0, Math.min(slides.length - 1, i));
  const s = slides[i], changed = i !== cur;
  cur = i; step = st;
  slides.forEach((x, k) => x.classList.toggle('on', k === i));
  s.dataset.step = st;
  s.querySelectorAll('[data-b]').forEach((n) => n.classList.toggle('off', +n.dataset.b > st));
  s.querySelectorAll('[data-only]').forEach((n) => n.classList.toggle('off', +n.dataset.only !== st));
  hooks[s.dataset.slide]?.(st);
  // world behind title / case study
  const onWorld = s.classList.contains('world');
  document.body.classList.toggle('show-world', onWorld);
  if (world) {
    if (onWorld) {
      const poses = (s.dataset.worldSteps || s.dataset.world).split(',');
      world.go(poses[Math.min(st, poses.length - 1)], instant || reduced);
      world.start();
      if (CAPTURE) world.render();
    } else world.stop();
  }
  count.textContent = `${i + 1} / ${slides.length}`;
  if (!CAPTURE && changed) history.replaceState(null, '', '#' + (i + 1));
}
const next = () => (step < steps[cur] ? show(cur, step + 1) : cur < slides.length - 1 && show(cur + 1, 0));
const prev = () => (step > 0 ? show(cur, step - 1) : cur > 0 && show(cur - 1, steps[cur - 1]));

addEventListener('keydown', (e) => {
  if (['ArrowRight', 'ArrowDown', ' ', 'PageDown', 'Enter'].includes(e.key)) { e.preventDefault(); next(); }
  else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); prev(); }
  else if (e.key === 'Home') show(0, 0);
  else if (e.key === 'End') show(slides.length - 1, steps[slides.length - 1]);
  else if (e.key.toLowerCase() === 'f') document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
});
addEventListener('click', (e) => { if (e.target.closest('a, button, .chromo')) return; (e.clientX < innerWidth * 0.2 ? prev : next)(); });
let idle; addEventListener('mousemove', () => { document.body.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => document.body.classList.add('idle'), 2000); });

/* ---------- data ---------- */
const dataReady = fetch(BASE + 'data/benchmark.json').then((r) => r.json()).then((data) => {
  rtGroups = runtimeChart(document.getElementById('chartRuntime'), data);
  gapChart(document.getElementById('chartGap'), data);
  summaryTable(document.getElementById('statsTable'), data);
  bindNumbers(document, data);
});

const start = CAPTURE ? CAPTURE - 1 : Math.max(0, (+location.hash.slice(1) || 1) - 1);
const startStep = CAPTURE ? (CAP_STEP ?? steps[start]) : 0;
show(start, startStep, true);
window.__ready = Promise.all([dataReady, worldReady, document.fonts.ready]).then(() => {
  show(start, startStep, true);
  if (CAPTURE && world) { world.render(); world.render(); }
  return new Promise((r) => requestAnimationFrame(() => r(true)));
});
// PDF pages: one per slide (final build), plus extra pages listed in data-pdf-steps
window.__deck = {
  count: slides.length,
  pages: slides.flatMap((s, i) => (s.dataset.pdfSteps ? s.dataset.pdfSteps.split(',').map((st) => ({ n: i + 1, step: +st, id: `${s.dataset.slide}-${st}` })) : [{ n: i + 1, step: null, id: s.dataset.slide }])),
};
