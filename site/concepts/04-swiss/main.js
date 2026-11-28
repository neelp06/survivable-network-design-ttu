import { loadBench, TIME_TICKS, sitesScale } from './data.js';

const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, parent, text) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text != null) e.textContent = text;
  if (parent) parent.appendChild(e);
  return e;
};

const params = new URLSearchParams(location.search);
const capture = params.has('capture') ? Math.min(4, Math.max(1, +params.get('capture') || 1)) : null;
if (capture) document.documentElement.classList.add('capture');

/* ---------- stage scaling ---------- */
const stage = document.getElementById('stage');
const fit = () => stage.style.setProperty('--s', Math.min(innerWidth / 1920, innerHeight / 1080));
addEventListener('resize', fit); fit();

/* ---------- navigation ---------- */
const slides = [...document.querySelectorAll('[data-slide]')];
const pager = document.getElementById('pager');
slides.forEach((s, i) => {
  const b = document.createElement('button');
  b.setAttribute('aria-label', 'Slide ' + (i + 1));
  b.addEventListener('click', e => { e.stopPropagation(); go(i + 1); });
  pager.appendChild(b);
});
let cur = 0;
function go(n, animate = !capture) {
  n = Math.min(slides.length, Math.max(1, n));
  if (n === cur) return;
  cur = n;
  slides.forEach(s => s.classList.toggle('active', +s.dataset.slide === n));
  [...pager.children].forEach((b, i) => b.classList.toggle('on', i + 1 === n));
  if (!capture) history.replaceState(null, '', '#' + n);
  if (animate) enter(slides[n - 1]);
}
addEventListener('keydown', e => {
  if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); go(cur + 1); }
  if (['ArrowLeft', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); go(cur - 1); }
  if (e.key === 'Home') go(1);
  if (e.key === 'End') go(slides.length);
});
stage.addEventListener('click', e => {
  if (e.target.closest('.edge-hit, button, a')) return;
  go(cur + (e.clientX < innerWidth * 0.2 ? -1 : 1));
});

/* Swiss motion: hard-edged wipes from the left, staggered along the reading order. */
function enter(slide) {
  const items = slide.querySelectorAll('.a');
  items.forEach((it, i) => {
    it.animate(
      [{ clipPath: 'inset(0 100% 0 0)', transform: 'translateX(-24px)' }, { clipPath: 'inset(0 0 0 0)', transform: 'none' }],
      { duration: 620, delay: 90 * i, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'backwards' }
    );
  });
}

/* ---------- slide 2: square demo ---------- */
const P = { A: [70, 70], B: [330, 70], C: [330, 330], D: [70, 330] };
const EDGES = { tree: ['AB', 'BC', 'CD'], ring: ['AB', 'BC', 'CD', 'DA'] };

function reach(edges, from) {
  const seen = new Set([from]); const q = [from];
  while (q.length) { const u = q.shift(); for (const e of edges) { const [a, b] = e; const v = a === u ? b : b === u ? a : null; if (v && !seen.has(v)) { seen.add(v); q.push(v); } } }
  return seen;
}
function pathAround(edges, s, t) {
  const prev = { [s]: null }; const q = [s];
  while (q.length) { const u = q.shift(); for (const e of edges) { const [a, b] = e; const v = a === u ? b : b === u ? a : null; if (v && !(v in prev)) { prev[v] = u; q.push(v); } } }
  const p = []; for (let v = t; v; v = prev[v]) p.unshift(v); return p;
}

function squareDemo(fig) {
  const variant = fig.dataset.variant; const svg = fig.querySelector('svg'); const status = fig.querySelector('.q-status');
  let cut = 'CD';
  const draw = () => {
    svg.textContent = '';
    const live = EDGES[variant].filter(e => e !== cut);
    let route = [];
    if (cut && variant === 'ring') { const p = pathAround(live, cut[1], cut[0]); for (let i = 0; i < p.length - 1; i++) route.push(p[i] + p[i + 1]); }
    const inA = reach(live, cut ? cut[0] : 'A');
    for (const e of EDGES[variant]) {
      const [a, b] = [P[e[0]], P[e[1]]];
      const isRoute = route.some(r => r === e || r === e[1] + e[0]);
      el('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], class: 'edge' + (e === cut ? ' cut' : '') + (isRoute ? ' route' : '') }, svg);
      if (e === cut) {
        const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        el('path', { d: `M${mx - 20} ${my - 20}L${mx + 20} ${my + 20}M${mx + 20} ${my - 20}L${mx - 20} ${my + 20}`, class: 'x' }, svg);
      }
      const hit = el('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], class: 'edge-hit' }, svg);
      hit.addEventListener('click', ev => { ev.stopPropagation(); cut = cut === e ? null : e; draw(); });
    }
    const other = Object.keys(P).filter(k => !inA.has(k));
    const lost = !cut || !other.length ? [] : other.length <= inA.size ? other : [...inA];
    for (const [k, [x, y]] of Object.entries(P)) {
      const g = el('g', { class: 'node' + (lost.includes(k) ? ' lost' : '') }, svg);
      el('rect', { x: x - 34, y: y - 34, width: 68, height: 68 }, g);
      el('text', { x, y: y + 1 }, g, k);
    }
    const name = cut ? cut[0] + '–' + cut[1] : '';
    if (!cut) status.innerHTML = 'No cable cut. Click one to test it.';
    else if (lost.length) {
      const who = lost.length === 1 ? `office ${lost[0]} is cut off` : `offices ${lost.join(' and ')} are cut off`;
      status.innerHTML = `Cut ${name}: <span class="v">${who}.</span>`;
    } else {
      const p = pathAround(live, cut[1], cut[0]);
      status.innerHTML = `Cut ${name}: still works. The signal goes the long way, ${p.join(' → ')}.`;
    }
  };
  draw();
}
document.querySelectorAll('.q-fig').forEach(squareDemo);

/* ---------- slide 3: charts ---------- */
const W = 840, H = 480;
const NAMES = { brute_force: 'Brute force', genetic: 'Genetic algorithm', greedy: 'Greedy' };
const CLS = { brute_force: 'bf', genetic: 'ga', greedy: 'gr' };
const fmtTime = ms => ms < 1 ? (ms * 1000).toFixed(0) + ' µs' : ms < 1000 ? ms.toFixed(0) + ' ms' : (ms / 1000).toFixed(ms < 10000 ? 1 : 0) + ' s';

function timeChart(svg, d) {
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const L = 96, R = W - 190, T = 46, B = H - 70;
  const lo = Math.log10(0.001), hi = Math.log10(1e10);
  const y = v => B - (Math.log10(v) - lo) / (hi - lo) * (B - T);
  const x = sitesScale(L, R);
  const ax = el('g', { class: 'ax' }, svg);
  for (const t of TIME_TICKS) {
    el('line', { x1: L, x2: R, y1: y(t.v), y2: y(t.v), class: 'tick' }, ax);
    el('text', { x: L - 14, y: y(t.v) + 8, 'text-anchor': 'end' }, ax, t.label);
  }
  el('line', { x1: L, x2: R, y1: B, y2: B, class: 'base' }, ax);
  for (const n of [5, 6, 7, 8, 9, 10, 20, 30, 40, 50]) {
    el('line', { x1: x(n), x2: x(n), y1: B, y2: B + 10, class: 'base' }, ax);
    el('text', { x: x(n), y: B + 36, 'text-anchor': 'middle' }, ax, n);
  }
  el('text', { x: L, y: B + 66, class: 'lbl b' }, svg, 'Number of sites');
  el('text', { x: x(30), y: B + 66, class: 'lbl', 'text-anchor': 'middle' }, svg, 'scale widens after 10 →');
  // region divider
  el('line', { x1: x(9.5), x2: x(9.5), y1: T - 30, y2: B, stroke: '#0a0a0a', 'stroke-width': 2 }, svg);
  el('text', { x: L, y: T - 14, class: 'lbl b' }, svg, '5–8 sites');
  el('text', { x: x(9.5) + 12, y: T - 14, class: 'lbl b' }, svg, '10–50 sites');

  const line = (pts, cls) => el('path', { d: pts.map((p, i) => (i ? 'L' : 'M') + x(p.n) + ' ' + y(p.v)).join(''), class: 'ln ' + cls }, svg);
  const bf = d.time.brute_force;
  line([bf[bf.length - 1], ...d.projected], 'bf proj');
  for (const a of ['greedy', 'brute_force', 'genetic']) line(d.time[a], CLS[a]);
  for (const a of ['greedy', 'genetic']) for (const p of d.time[a]) el('circle', { cx: x(p.n), cy: y(p.v), r: 6, class: 'dot ' + CLS[a] }, svg);
  for (const p of [...bf, ...d.projected]) el('circle', { cx: x(p.n), cy: y(p.v), r: 7, class: 'dot bf' }, svg);

  // direct labels
  const ga50 = d.time.genetic.at(-1), gr50 = d.time.greedy.at(-1), bf8 = bf.at(-1);
  el('text', { x: R + 16, y: y(ga50.v) + 8, class: 'lbl b r' }, svg, 'Genetic');
  el('text', { x: R + 16, y: y(ga50.v) + 34, class: 'lbl r' }, svg, fmtTime(ga50.v) + ' at 50');
  el('text', { x: R + 16, y: y(gr50.v) + 8, class: 'lbl b' }, svg, 'Greedy');
  el('text', { x: R + 16, y: y(gr50.v) + 34, class: 'lbl' }, svg, fmtTime(gr50.v) + ' at 50');
  el('text', { x: x(8) - 16, y: y(bf8.v) - 30, class: 'lbl b', 'text-anchor': 'end' }, svg, 'Brute force');
  el('text', { x: x(8) - 14, y: y(bf8.v) + 8, class: 'lbl', 'text-anchor': 'end' }, svg, '49 s');
  const p9 = d.projected[0], p10 = d.projected[1];
  el('text', { x: x(9) - 14, y: y(p9.v) + 8, class: 'lbl', 'text-anchor': 'end' }, svg, '≈ 3.5 h');
  el('text', { x: x(10) + 16, y: y(p10.v) + 8, class: 'lbl b' }, svg, '≈ 75 days');
  el('text', { x: x(10) + 16, y: y(p10.v) + 34, class: 'lbl' }, svg, 'projected, never run');
}

function gapChart(svg, d) {
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const L = 70, R = W - 10, T = 46, B = H - 70;
  const groups = [...d.gapSmall.genetic.map(p => p.n), null, ...d.gapLarge.genetic.map(p => p.n)];
  const gw = (R - L) / groups.length;
  const yMax = 70; const y = v => B - v / yMax * (B - T);
  const ax = el('g', { class: 'ax' }, svg);
  for (const t of [0, 20, 40, 60]) {
    el('line', { x1: L, x2: R, y1: y(t), y2: y(t), class: 'tick' }, ax);
    el('text', { x: L - 12, y: y(t) + 8, 'text-anchor': 'end' }, ax, t + '%');
  }
  el('line', { x1: L, x2: R, y1: B, y2: B, class: 'base' }, ax);
  const xDiv = L + gw * 4.5;
  el('line', { x1: xDiv, x2: xDiv, y1: T - 30, y2: B, stroke: '#0a0a0a', 'stroke-width': 2 }, svg);
  el('text', { x: L, y: T - 14, class: 'lbl b' }, svg, 'vs. true cheapest');
  el('text', { x: xDiv + 12, y: T - 14, class: 'lbl b' }, svg, 'vs. cheapest tree (a floor)');
  const bw = 30;
  groups.forEach((n, i) => {
    if (n == null) return;
    const cx = L + gw * (i + 0.5);
    el('text', { x: cx, y: B + 36, 'text-anchor': 'middle', class: 'lbl' }, svg, n);
    const src = n <= 8 ? d.gapSmall : d.gapLarge;
    [['genetic', -1], ['greedy', 1]].forEach(([a, s]) => {
      const v = src[a].find(p => p.n === n).v;
      const bx = cx + (s < 0 ? -bw - 2 : 2);
      const h = Math.max(v === 0 ? 5 : 0, B - y(v));
      el('rect', { x: bx, y: B - h, width: bw, height: h, class: 'bar ' + CLS[a] }, svg);
      el('text', { x: bx + bw / 2, y: B - h - 10, 'text-anchor': 'middle', class: 'lbl b' + (a === 'genetic' ? ' r' : '') }, svg, Math.round(v));
    });
  });
  el('text', { x: L, y: B + 66, class: 'lbl b' }, svg, 'Number of sites');
  // legend
  const lg = el('g', { transform: `translate(${L + 12}, ${T + 20})` }, svg);
  el('rect', { x: 0, y: 0, width: 26, height: 26, class: 'bar ga' }, lg); el('text', { x: 38, y: 21, class: 'lbl b r' }, lg, 'Genetic algorithm');
  el('rect', { x: 0, y: 40, width: 26, height: 26, class: 'bar gr' }, lg); el('text', { x: 38, y: 61, class: 'lbl b' }, lg, 'Greedy');
}

const done = () => {
  document.fonts.ready.then(() => requestAnimationFrame(() => { document.documentElement.dataset.ready = '1'; }));
};

go(capture || +location.hash.slice(1) || 1, false);
loadBench().then(d => {
  timeChart(document.getElementById('chartTime'), d);
  gapChart(document.getElementById('chartGap'), d);
  done();
}).catch(err => { console.error(err); done(); });
