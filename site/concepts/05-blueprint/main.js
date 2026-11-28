import { loadBench, loadJSON, TIME_TICKS, sitesScale } from './data.js';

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

const stage = document.getElementById('stage');
const fit = () => stage.style.setProperty('--s', Math.min(innerWidth / 1920, innerHeight / 1080));
addEventListener('resize', fit); fit();

/* ---------- sheet frame with zone markers ---------- */
(function frame() {
  const f = document.getElementById('frame');
  el('rect', { x: 36, y: 36, width: 1848, height: 1008, class: 'outer' }, f);
  el('rect', { x: 64, y: 64, width: 1792, height: 952, class: 'inner' }, f);
  const cw = 1792 / 8, rh = 952 / 4;
  for (let i = 0; i < 8; i++) {
    const cx = 64 + cw * (i + 0.5);
    el('text', { x: cx, y: 50, class: 'zt' }, f, i + 1);
    el('text', { x: cx, y: 1030, class: 'zt' }, f, i + 1);
    if (i) { const x = 64 + cw * i; el('line', { x1: x, x2: x, y1: 36, y2: 64, class: 'zl' }, f); el('line', { x1: x, x2: x, y1: 1016, y2: 1044, class: 'zl' }, f); }
  }
  'DCBA'.split('').forEach((L, i) => {
    const cy = 64 + rh * (i + 0.5);
    el('text', { x: 50, y: cy, class: 'zt' }, f, L);
    el('text', { x: 1870, y: cy, class: 'zt' }, f, L);
    if (i) { const y = 64 + rh * i; el('line', { x1: 36, x2: 64, y1: y, y2: y, class: 'zl' }, f); el('line', { x1: 1856, x2: 1884, y1: y, y2: y, class: 'zl' }, f); }
  });
})();

/* ---------- navigation ---------- */
const slides = [...document.querySelectorAll('[data-slide]')];
const pager = document.getElementById('pager');
const tbTitle = document.getElementById('tbTitle'), tbSheet = document.getElementById('tbSheet');
slides.forEach((s, i) => {
  const b = document.createElement('button');
  b.setAttribute('aria-label', 'Sheet ' + (i + 1));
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
  tbTitle.textContent = slides[n - 1].dataset.sheet;
  tbSheet.textContent = n + '/' + slides.length;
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

/* Motion: a pen plotter. Lettering fades in, then line work is drawn stroke by stroke. */
function enter(slide) {
  slide.querySelectorAll('.a').forEach((it, i) => {
    it.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: 80 * i, easing: 'ease-out', fill: 'backwards' });
  });
  const strokes = slide.querySelectorAll('svg.plot line:not(.edge-hit), svg.plot path, svg.plot polyline');
  strokes.forEach((s, i) => {
    let L = 0; try { L = s.getTotalLength(); } catch { return; }
    if (!L) return;
    s.animate([{ strokeDasharray: `${L} ${L}`, strokeDashoffset: L }, { strokeDasharray: `${L} ${L}`, strokeDashoffset: 0 }],
      { duration: 700, delay: 250 + Math.min(i, 120) * 12, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'backwards' });
  });
}

/* ---------- helpers: callouts & dimensions ---------- */
function callout(g, [px, py], [lx, ly], text, cls = '', anchor = 'start') {
  const c = el('g', { class: 'callout ' + cls }, g);
  const sh = anchor === 'end' ? -24 : anchor === 'middle' ? 0 : 24;
  el('polyline', { points: `${px},${py} ${lx},${ly} ${lx + sh},${ly}` }, c);
  el('circle', { cx: px, cy: py, r: 5 }, c);
  const lines = [].concat(text);
  lines.forEach((t, i) => el('text', { x: lx + sh + (anchor === 'end' ? -8 : anchor === 'middle' ? 0 : 8), y: ly + (anchor === 'middle' ? 28 : 8) + i * 28 - (lines.length - 1) * 14, 'text-anchor': anchor }, c, t));
  return c;
}
function arrowHead(g, x, y, ang, cls = 'arrow', s = 12) {
  const a = ang, p = [[x, y], [x - s * Math.cos(a - 0.35), y - s * Math.sin(a - 0.35)], [x - s * Math.cos(a + 0.35), y - s * Math.sin(a + 0.35)]];
  return el('path', { d: `M${p[0]}L${p[1]}L${p[2]}Z`, class: cls }, g);
}
function dimH(g, x1, x2, y, yFrom, text) {
  const d = el('g', { class: 'dim' }, g);
  el('line', { x1, x2: x1, y1: yFrom - 14, y2: y - 10 }, d);
  el('line', { x1: x2, x2, y1: yFrom - 14, y2: y - 10 }, d);
  el('line', { x1, x2, y1: y, y2: y }, d);
  arrowHead(d, x1, y, Math.PI); arrowHead(d, x2, y, 0);
  const t = el('text', { x: (x1 + x2) / 2, y: y - 10, 'text-anchor': 'middle' }, d, text);
  return d;
}

/* ---------- sheet 2: detail drawings ---------- */
const P = { A: [170, 120], B: [470, 120], C: [470, 410], D: [170, 410] };
const EDGES = { tree: ['AB', 'BC', 'CD'], ring: ['AB', 'BC', 'CD', 'DA'] };
const nb = (edges, u) => edges.flatMap(e => e[0] === u ? [e[1]] : e[1] === u ? [e[0]] : []);
function bfs(edges, s) { const prev = { [s]: null }; const q = [s]; while (q.length) { const u = q.shift(); for (const v of nb(edges, u)) if (!(v in prev)) { prev[v] = u; q.push(v); } } return prev; }

function detail(fig) {
  const variant = fig.dataset.variant, svg = fig.querySelector('svg'), status = fig.querySelector('.status');
  svg.classList.add('sq');
  let cut = 'CD';
  const draw = () => {
    svg.textContent = '';
    dimH(svg, P.A[0], P.B[0], 44, P.A[1] - 36, 'COST 1 PER CABLE');
    const live = EDGES[variant].filter(e => e !== cut);
    const prev = cut ? bfs(live, cut[1]) : bfs(live, 'A');
    const route = [];
    if (cut && cut[0] in prev) { for (let v = cut[0]; prev[v]; v = prev[v]) route.unshift(prev[v] + v); }
    const fromA = Object.keys(bfs(live, 'A')); const other = Object.keys(P).filter(k => !fromA.includes(k));
    const lostNodes = !cut || !other.length ? [] : other.length <= fromA.length ? other : fromA;
    for (const e of EDGES[variant]) {
      const [a, b] = [P[e[0]], P[e[1]]];
      const onRoute = route.some(r => r === e || r === e[1] + e[0]);
      el('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], class: 'edge' + (e === cut ? ' cut' : '') + (onRoute ? ' route' : '') }, svg);
    }
    // route arrows
    for (const r of route) {
      const a = P[r[0]], b = P[r[1]]; const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      const g = el('g', { class: 'callout ok' }, svg);
      arrowHead(g, (a[0] + b[0]) / 2 + 9 * Math.cos(ang), (a[1] + b[1]) / 2 + 9 * Math.sin(ang), ang, '', 22).setAttribute('fill', 'var(--ga)');
    }
    if (cut) {
      const a = P[cut[0]], b = P[cut[1]]; const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      el('path', { d: `M${mx - 18} ${my - 18}L${mx + 18} ${my + 18}M${mx + 18} ${my - 18}L${mx - 18} ${my + 18}`, class: 'x' }, svg);
      let dx = mx - 320, dy = my - 265; const d = Math.hypot(dx, dy); dx /= d; dy /= d;
      const lx = mx + dx * 60, ly = my + dy * 60;
      const anchor = Math.abs(dx) > 0.5 ? (dx > 0 ? 'start' : 'end') : 'middle';
      callout(svg, [mx + dx * 22, my + dy * 22], [lx, ly + (anchor === 'middle' ? -14 : 0)], `CUT ${cut[0]}–${cut[1]}`, 'bad', anchor);
    }
    for (const k of lostNodes) {
      const [x, y] = P[k]; const dx = Math.sign(x - 320), dy = Math.sign(y - 265);
      callout(svg, [x + dx * 30, y + dy * 30], [x + dx * 60, y + dy * 72], 'ISOLATED', 'bad', dx > 0 ? 'start' : 'end');
    }
    if (variant === 'ring' && cut) {
      const t = el('g', { class: 'callout ok' }, svg);
      el('text', { x: 320, y: 255, 'text-anchor': 'middle' }, t, 'SIGNAL TAKES');
      el('text', { x: 320, y: 285, 'text-anchor': 'middle' }, t, 'THE LONG WAY');
    }
    for (const [k, [x, y]] of Object.entries(P)) {
      const g = el('g', { class: 'node' + (lostNodes.includes(k) ? ' lost' : '') }, svg);
      el('circle', { cx: x, cy: y, r: 34 }, g);
      el('text', { x, y: y + 2 }, g, k);
    }
    for (const e of EDGES[variant]) {
      const [a, b] = [P[e[0]], P[e[1]]];
      const hit = el('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], class: 'edge-hit' }, svg);
      hit.addEventListener('click', ev => { ev.stopPropagation(); cut = cut === e ? null : e; draw(); });
    }
    const nm = cut ? cut[0] + '–' + cut[1] : '';
    if (!cut) status.innerHTML = 'No cable cut. Click one to test it.';
    else if (lostNodes.length) status.innerHTML = `<span class="bad">FAILS.</span> Cut ${nm}: office${lostNodes.length > 1 ? 's' : ''} ${lostNodes.join(' and ')} ${lostNodes.length > 1 ? 'are' : 'is'} cut off.`;
    else { const p = [cut[0]]; for (const r of route) p.push(r[1]); status.innerHTML = `<span class="ok">SURVIVES.</span> Cut ${nm}: signal goes ${p.reverse().join(' → ')}.`; }
  };
  draw();
}
document.querySelectorAll('.detail').forEach(detail);

/* ---------- plans (sheet 1 + sheet 4) ---------- */
function fitter(pts, w, h, ox, oy) {
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const s = Math.min(w / (x1 - x0), h / (y1 - y0));
  const dx = ox + (w - (x1 - x0) * s) / 2, dy = oy + (h - (y1 - y0) * s) / 2;
  return ([x, y]) => [dx + (x - x0) * s, dy + (y1 - y) * s];
}
function drawPlan(g, run, links, f, linkCls) {
  for (const n of run.nodes) if (n.footprint) el('path', { d: 'M' + n.footprint.map(p => f(p).map(v => v.toFixed(1)).join(' ')).join('L') + 'Z', class: 'bldg' }, g);
  for (const [i, j] of links) { const a = f([run.nodes[i].x, run.nodes[i].y]), b = f([run.nodes[j].x, run.nodes[j].y]); el('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], class: 'lk ' + linkCls }, g); }
}

function campusPlan(run) {
  const svg = document.getElementById('campusPlan'); svg.classList.add('plan');
  el('rect', { x: 20, y: 60, width: 720, height: 470, class: 'vp' }, svg);
  el('text', { x: 20, y: 30, class: 'ttl' }, svg, 'PLAN — TTU CAMPUS');
  el('text', { x: 740, y: 30, class: 'sub', 'text-anchor': 'end' }, svg, 'SCALE: NTS');
  const pts = run.nodes.flatMap(n => n.footprint || [[n.x, n.y]]);
  const f = fitter(pts, 680, 430, 40, 80);
  drawPlan(svg, run, run.results.genetic.chosen, f, '');
  for (const n of run.nodes) { const [x, y] = f([n.x, n.y]); el('circle', { cx: x, cy: y, r: 4.5, class: 'nd' }, svg); }
  // callouts below the viewport
  const left = run.nodes.reduce((a, b) => (b.x < a.x ? b : a));
  const lp = f([left.x, left.y]);
  callout(svg, lp, [lp[0] + 30, 580], ['54 BUILDINGS', 'FROM OPENSTREETMAP'], '', 'start');
  const [i, j] = run.results.genetic.chosen.reduce((best, l) => {
    const a = f([run.nodes[l[0]].x, run.nodes[l[0]].y]), b = f([run.nodes[l[1]].x, run.nodes[l[1]].y]);
    const my = (a[1] + b[1]) / 2, mx = (a[0] + b[0]) / 2;
    return mx > 500 && my > (best.my ?? -1) ? Object.assign([...l], { my }) : best;
  }, Object.assign([...run.results.genetic.chosen[0]], {}));
  const a = f([run.nodes[i].x, run.nodes[i].y]), b = f([run.nodes[j].x, run.nodes[j].y]);
  const c = el('g', {}, svg);
  callout(c, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], [640, 580], ['GA CABLE LAYOUT', 'SURVIVES ANY 1 CUT'], 'ok', 'end');
}

function quadPlans(run, raw) {
  const pts = run.nodes.flatMap(n => n.footprint || [[n.x, n.y]]);
  const cost = raw.campus.ttu_quad7;
  const ga = cost.genetic.cost.mean, gr = cost.greedy.cost.mean;
  const money = v => '$' + Math.round(v).toLocaleString('en-US');
  [['quadGA', run.results.genetic.chosen, 'ga', 'BRUTE FORCE = GA', money(ga), 'var(--ga)'],
   ['quadGR', run.results.greedy.chosen, 'gr', 'GREEDY', `${money(gr)} · +${Math.round((gr / ga - 1) * 100)}%`, 'var(--gr)']].forEach(([id, links, cls, title, val, col]) => {
    const svg = document.getElementById(id); svg.classList.add('qd');
    el('text', { x: 0, y: 28, class: 'ttl' }, svg, title);
    el('text', { x: 0, y: 62, class: 'val', fill: col }, svg, val);
    el('text', { x: 0, y: 92, class: 'lbl' }, svg, links.length + ' CABLES');
    const f = fitter(pts, 370, 330, 15, 110);
    drawPlan(svg, run, links, f, cls);
    for (const n of run.nodes) { const [x, y] = f([n.x, n.y]); el('circle', { cx: x, cy: y, r: 8, class: 'nd' }, svg); }
  });
}

/* ---------- sheet 3: graphs ---------- */
const fmtTime = ms => ms < 1 ? (ms * 1000).toFixed(0) + ' µs' : ms < 1000 ? ms.toFixed(0) + ' ms' : (ms / 1000).toFixed(1) + ' s';
function timeChart(svg, d) {
  const W = 860, H = 450, L = 110, R = W - 170, T = 30, B = H - 66;
  const lo = Math.log10(0.001), hi = Math.log10(1e10);
  const y = v => B - (Math.log10(v) - lo) / (hi - lo) * (B - T);
  const x = sitesScale(L, R);
  const ax = el('g', { class: 'ax' }, svg);
  for (const t of TIME_TICKS) {
    el('line', { x1: L, x2: R, y1: y(t.v), y2: y(t.v), class: 'grid' }, ax);
    el('line', { x1: L - 8, x2: L, y1: y(t.v), y2: y(t.v), class: 'base' }, ax);
    el('text', { x: L - 16, y: y(t.v) + 8, 'text-anchor': 'end' }, ax, t.label);
  }
  el('line', { x1: L, x2: R, y1: B, y2: B, class: 'base' }, ax);
  el('line', { x1: L, x2: L, y1: T - 10, y2: B, class: 'base' }, ax);
  for (const n of [5, 6, 7, 8, 9, 10, 20, 30, 40, 50]) {
    el('line', { x1: x(n), x2: x(n), y1: B, y2: B + 8, class: 'base' }, ax);
    el('text', { x: x(n), y: B + 34, 'text-anchor': 'middle' }, ax, n);
  }
  el('text', { x: R, y: B + 62, 'text-anchor': 'end', class: 'lbl' }, svg, 'NUMBER OF SITES (SCALE CHANGES AT 10)');
  const line = (pts, cls) => el('path', { d: pts.map((p, i) => (i ? 'L' : 'M') + x(p.n) + ' ' + y(p.v)).join(''), class: 'ln ' + cls }, svg);
  const bf = d.time.brute_force;
  line([bf.at(-1), ...d.projected], 'bf proj');
  line(d.time.greedy, 'gr'); line(bf, 'bf'); line(d.time.genetic, 'ga');
  for (const p of d.time.greedy) el('circle', { cx: x(p.n), cy: y(p.v), r: 6, class: 'pt gr' }, svg);
  for (const p of d.time.genetic) el('circle', { cx: x(p.n), cy: y(p.v), r: 6, class: 'pt ga' }, svg);
  for (const p of [...bf, ...d.projected]) el('circle', { cx: x(p.n), cy: y(p.v), r: 7, class: 'pt bf' }, svg);
  const ga50 = d.time.genetic.at(-1), gr50 = d.time.greedy.at(-1);
  el('text', { x: R + 16, y: y(ga50.v) + 8, class: 'lbl ga' }, svg, 'GENETIC');
  el('text', { x: R + 16, y: y(ga50.v) + 34, class: 'lbl' }, svg, fmtTime(ga50.v));
  el('text', { x: R + 16, y: y(gr50.v) + 8, class: 'lbl gr' }, svg, 'GREEDY');
  el('text', { x: R + 16, y: y(gr50.v) + 34, class: 'lbl' }, svg, fmtTime(gr50.v));
  const bf8 = bf.at(-1), [p9, p10] = d.projected;
  callout(svg, [x(8) + 7, y(bf8.v)], [x(13), y(bf8.v)], 'BRUTE FORCE: 49 s AVG @ 8', '', 'start');
  callout(svg, [x(9) + 7, y(p9.v)], [x(13), y(p9.v)], '≈ 3.5 HOURS @ 9 (PROJ.)', '', 'start');
  callout(svg, [x(10) + 7, y(p10.v)], [x(13), y(p10.v)], '≈ 75 DAYS @ 10 (PROJ.)', '', 'start');
}

function gapChart(svg, d) {
  const W = 846, H = 450, L = 80, R = W - 10, T = 30, B = H - 66;
  const defs = el('defs', {}, svg);
  const pat = el('pattern', { id: 'hatch', width: 10, height: 10, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, defs);
  el('rect', { width: 10, height: 10, fill: 'rgba(255,197,66,.18)' }, pat);
  el('line', { x1: 0, y1: 0, x2: 0, y2: 10, stroke: '#ffc542', 'stroke-width': 4 }, pat);
  const groups = [...d.gapSmall.genetic.map(p => p.n), null, ...d.gapLarge.genetic.map(p => p.n)];
  const gw = (R - L) / groups.length, yMax = 70, y = v => B - v / yMax * (B - T);
  const ax = el('g', { class: 'ax' }, svg);
  for (const t of [0, 20, 40, 60]) {
    el('line', { x1: L, x2: R, y1: y(t), y2: y(t), class: 'grid' }, ax);
    el('text', { x: L - 14, y: y(t) + 8, 'text-anchor': 'end' }, ax, t + '%');
  }
  el('line', { x1: L, x2: R, y1: B, y2: B, class: 'base' }, ax);
  el('line', { x1: L, x2: L, y1: T - 10, y2: B, class: 'base' }, ax);
  const xDiv = L + gw * 4.5;
  el('line', { x1: xDiv, x2: xDiv, y1: T - 10, y2: B, class: 'base', 'stroke-dasharray': '10 6' }, ax);
  el('text', { x: L + 14, y: T + 4, class: 'lbl w' }, svg, 'VS. TRUE CHEAPEST');
  el('text', { x: xDiv + 14, y: T + 4, class: 'lbl w' }, svg, 'VS. CHEAPEST TREE (FLOOR)');
  const bw = 28;
  groups.forEach((n, i) => {
    if (n == null) return;
    const cx = L + gw * (i + 0.5);
    el('text', { x: cx, y: B + 34, 'text-anchor': 'middle', class: 'lbl' }, svg, n);
    const src = n <= 8 ? d.gapSmall : d.gapLarge;
    [['genetic', 'ga', -1], ['greedy', 'gr', 1]].forEach(([a, c, s]) => {
      const v = src[a].find(p => p.n === n).v;
      const bx = cx + (s < 0 ? -bw - 3 : 3), h = Math.max(v === 0 ? 4 : 0, B - y(v));
      el('rect', { x: bx, y: B - h, width: bw, height: h, class: 'bar ' + c }, svg);
      if (v > 0) el('text', { x: bx + bw / 2, y: B - h - 10, 'text-anchor': 'middle', class: 'lbl ' + c }, svg, Math.round(v));
    });
  });
  el('text', { x: R, y: B + 62, 'text-anchor': 'end', class: 'lbl' }, svg, 'NUMBER OF SITES');
  const gaX8 = L + gw * 3.5 - bw / 2 - 3;
  callout(svg, [gaX8, B - 4], [gaX8, y(56)], ['GA: TRUE CHEAPEST', '120 OF 120'], 'ok', 'end');
  el('text', { x: L + 16, y: y(32), class: 'lbl gr' }, svg, 'GREEDY: +10–18%');
}

const done = () => document.fonts.ready.then(() => requestAnimationFrame(() => { document.documentElement.dataset.ready = '1'; }));
go(capture || +location.hash.slice(1) || 1, false);
Promise.all([loadBench(), loadJSON('data/runs/ttu_full.json'), loadJSON('data/runs/ttu_quad7.json')]).then(([d, full, quad]) => {
  campusPlan(full);
  quadPlans(quad, d.raw);
  timeChart(document.getElementById('chartTime'), d);
  gapChart(document.getElementById('chartGap'), d);
  if (!capture && cur) enter(slides[cur - 1]);
  done();
}).catch(err => { console.error(err); done(); });
