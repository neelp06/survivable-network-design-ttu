// Keynote deck engine. See references/deck-architecture.md.
// - fixed 1920×1080 stage scaled to the window (translate + scale, origin 0 0)
// - data-steps on a slide, data-b="k" / data-only="k" on elements, hooks[slideId](step)
// - ?capture=N (last build) or ?capture=N.S (build S): no motion, resolves window.__ready
// - window.__deck.pages drives scripts/export_pdf.mjs (data-pdf-steps adds pages)
// - optional world layer: slides with class "world" + data-world / data-world-steps
import './style.css';
import { drawLineChart } from './charts.js';

const BASE = import.meta.env.BASE_URL;
const qs = new URLSearchParams(location.search);
const capArg = qs.get('capture') || '';
const CAPTURE = qs.has('capture') ? parseInt(capArg, 10) || 1 : 0;
const CAP_STEP = capArg.includes('.') ? +capArg.split('.')[1] : null;
if (CAPTURE) document.documentElement.classList.add('capture');
export const reduced = !!CAPTURE || matchMedia('(prefers-reduced-motion: reduce)').matches;

/* stage scaling: never centre a scaled stage with grid/flex */
const stage = document.getElementById('stage');
const fit = () => {
  const s = Math.min(innerWidth / 1920, innerHeight / 1080);
  stage.style.transform = `translate(${(innerWidth - 1920 * s) / 2}px, ${(innerHeight - 1080 * s) / 2}px) scale(${s})`;
};
addEventListener('resize', fit); fit();

/* per-slide hooks: hooks[data-slide id] = (step) => {...} */
export const hooks = {};

/* optional world layer: set `world` to an object with go(pose, instant), start(), stop(), render() */
let world = null;
const worldReady = Promise.resolve(); // e.g. import('./world.js').then((m) => m.createWorld(...)).then((w) => (world = w))

/* deck engine */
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
  const onWorld = s.classList.contains('world');
  document.body.classList.toggle('show-world', onWorld);
  if (world) {
    if (onWorld) {
      const poses = (s.dataset.worldSteps || s.dataset.world).split(',');
      world.go(poses[Math.min(st, poses.length - 1)], instant || reduced);
      world.start(); if (CAPTURE) world.render();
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
addEventListener('click', (e) => { if (e.target.closest('a, button, input, [data-interactive]')) return; (e.clientX < innerWidth * 0.2 ? prev : next)(); });
let idle; addEventListener('mousemove', () => { document.body.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => document.body.classList.add('idle'), 2000); });

/* data: every number on screen comes from here */
const fmt = { int: (v) => Math.round(v).toLocaleString('en-US'), pct: (v) => `${(+v).toFixed(1)}%`, usd: (v) => '$' + Math.round(v).toLocaleString('en-US') };
const dataReady = fetch(BASE + 'data/results.json').then((r) => r.json()).then((data) => {
  document.querySelectorAll('[data-bind]').forEach((n) => {
    const v = n.dataset.bind.split('.').reduce((o, k) => o?.[k], data);
    if (v != null) n.textContent = fmt[n.dataset.fmt]?.(v) ?? v;
  });
  const groups = drawLineChart(document.getElementById('chartMain'), data.series);
  hooks.results = (st) => groups.forEach((g, k) => g.classList.toggle('off', st < k + 1));
});

const start = CAPTURE ? CAPTURE - 1 : Math.max(0, (+location.hash.slice(1) || 1) - 1);
const startStep = CAPTURE ? (CAP_STEP ?? steps[start]) : 0;
show(start, startStep, true);
window.__ready = Promise.all([dataReady, worldReady, document.fonts.ready]).then(() => {
  show(start, startStep, true);
  return new Promise((r) => requestAnimationFrame(() => r(true)));
});
window.__deck = {
  count: slides.length,
  pages: slides.flatMap((s, i) => (s.dataset.pdfSteps
    ? s.dataset.pdfSteps.split(',').map((st) => ({ n: i + 1, step: +st, id: `${s.dataset.slide}-${st}` }))
    : [{ n: i + 1, step: null, id: s.dataset.slide }])),
};
