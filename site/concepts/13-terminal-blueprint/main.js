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

/* ---------- drawing frame with zone markers ---------- */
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

/* ---------- navigation: tmux windows + title block ---------- */
const slides = [...document.querySelectorAll('[data-slide]')];
const wins = document.getElementById('wins');
const tbTitle = document.getElementById('tbTitle'), tbSheet = document.getElementById('tbSheet');
slides.forEach((s, i) => {
  const w = document.createElement('span');
  w.className = 'w'; w.textContent = `${i + 1}:${s.dataset.win}`;
  w.addEventListener('click', e => { e.stopPropagation(); go(i + 1); });
  wins.appendChild(w);
});

let cur = 0, run = 0, playing = false, fast = false;
function go(n, animate = !capture) {
  n = Math.min(slides.length, Math.max(1, n));
  if (n === cur) return;
  cur = n;
  slides.forEach(s => s.classList.toggle('active', +s.dataset.slide === n));
  [...wins.children].forEach((w, i) => w.classList.toggle('on', i + 1 === n));
  tbTitle.textContent = slides[n - 1].dataset.sheet;
  tbSheet.textContent = n + '/' + slides.length;
  if (!capture) history.replaceState(null, '', '#' + n);
  run++; playing = false;
  if (animate) play(slides[n - 1]); else finishAll(slides[n - 1]);
}
// First press while a command is still running finishes it; the next press moves on.
function next(d) {
  if (playing && d > 0) { fast = true; slides[cur - 1].getAnimations({ subtree: true }).forEach(a => { try { a.finish(); } catch {} }); return; }
  go(cur + d);
}
addEventListener('keydown', e => {
  if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); next(1); }
  if (['ArrowLeft', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); next(-1); }
  if (e.key === 'Home') go(1);
  if (e.key === 'End') go(slides.length);
});
stage.addEventListener('click', e => {
  if (e.target.closest('.hit, .w, button, a')) return;
  next(e.clientX < innerWidth * 0.2 ? -1 : 1);
});

/* ---------- the shell: type the command, then plot its output ---------- */
const sleep = ms => new Promise(r => setTimeout(r, fast ? 0 : ms));
function finishAll(slide) {
  slide.querySelectorAll('.typed').forEach(t => { if (t.dataset.full) t.textContent = t.dataset.full; });
  slide.querySelectorAll('.pending').forEach(x => x.classList.remove('pending'));
  slide.querySelectorAll('.tmp-cursor').forEach(c => c.remove());
}
function plot(it) {
  // Pen plotter: line work draws itself, lettering fades in after it.
  const svgs = it.matches('svg.plot') ? [it] : [...it.querySelectorAll('svg.plot')];
  let i = 0;
  for (const svg of svgs) {
    svg.querySelectorAll('line, path, polyline, rect:not(.hit), circle').forEach(s => {
      let L = 0; try { L = s.getTotalLength(); } catch { return; }
      if (!L) return;
      const k = Math.min(i++, 140);
      s.animate([{ strokeDasharray: `${L} ${L}`, strokeDashoffset: L, fillOpacity: 0 }, { strokeDasharray: `${L} ${L}`, strokeDashoffset: 0, fillOpacity: 0, offset: 0.85 }, { strokeDasharray: `${L} ${L}`, strokeDashoffset: 0, fillOpacity: 1 }],
        { duration: 650, delay: k * 10, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'backwards' });
    });
    svg.querySelectorAll('text').forEach(t => t.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 300 + Math.min(i, 140) * 10, fill: 'backwards' }));
  }
}
async function play(slide) {
  const id = run; playing = true; fast = false;
  const items = [...slide.querySelectorAll('.cmd, .o')];
  items.forEach(it => it.classList.add('pending'));
  slide.querySelectorAll('.typed').forEach(t => { t.dataset.full ??= t.textContent; t.textContent = ''; });
  slide.querySelectorAll('.tmp-cursor').forEach(c => c.remove());
  for (const it of items) {
    if (id !== run) return;
    it.classList.remove('pending');
    const t = it.querySelector('.typed');
    if (t) {
      const cursor = document.createElement('span'); cursor.className = 'cursor tmp-cursor';
      t.after(cursor);
      await sleep(350);
      for (const ch of t.dataset.full) {
        if (id !== run) return;
        if (fast) { t.textContent = t.dataset.full; break; }
        t.textContent += ch; await sleep(28 + Math.random() * 36);
      }
      await sleep(300);
      if (id !== run) return;
      cursor.remove();
    } else {
      if (!fast) {
        it.animate([{ opacity: 0, clipPath: 'inset(0 0 100% 0)' }, { opacity: 1, clipPath: 'inset(0 0 0 0)' }], { duration: 380, easing: 'steps(8, end)' });
        plot(it);
      }
      await sleep(260);
    }
  }
  if (id !== run) return;
  await Promise.all(slide.getAnimations({ subtree: true }).filter(a => a.effect?.getTiming().iterations !== Infinity).map(a => a.finished.catch(() => {})));
  if (id === run) { playing = false; fast = false; }
}

/* ---------- drafting helpers: callouts & dimension lines ---------- */
function callout(g, [px, py], [lx, ly], text, cls = '', anchor = 'start') {
  const c = el('g', { class: 'callout ' + cls }, g);
  const sh = anchor === 'end' ? -24 : anchor === 'middle' ? 0 : 24;
  el('polyline', { points: `${px},${py} ${lx},${ly} ${lx + sh},${ly}` }, c);
  el('circle', { cx: px, cy: py, r: 5 }, c);
  const lines = [].concat(text);
  lines.forEach((t, i) => el('text', { x: lx + sh + (anchor === 'end' ? -8 : anchor === 'middle' ? 0 : 8), y: ly + (anchor === 'middle' ? 28 : 8) + i * 28 - (anchor === 'middle' ? 0 : (lines.length - 1) * 14), 'text-anchor': anchor }, c, t));
  return c;
}
function arrowHead(g, x, y, ang, cls = 'arrow', s = 12) {
  const a = ang, p = [[x, y], [x - s * Math.cos(a - 0.35), y - s * Math.sin(a - 0.35)], [x - s * Math.cos(a + 0.35), y - s * Math.sin(a + 0.35)]];
  return el('path', { d: `M${p[0]}L${p[1]}L${p[2]}Z`, class: cls }, g);
}
function dimH(g, x1, x2, y, yFrom, text) {
  const d = el('g', { class: 'dimn' }, g);
  el('line', { x1, x2: x1, y1: yFrom, y2: y - 10 }, d);
  el('line', { x1: x2, x2, y1: yFrom, y2: y - 10 }, d);
  el('line', { x1, x2, y1: y, y2: y }, d);
  arrowHead(d, x1, y, Math.PI); arrowHead(d, x2, y, 0);
  el('text', { x: (x1 + x2) / 2, y: y - 12, 'text-anchor': 'middle' }, d, text);
  return d;
}

/* ---------- sheet 2: text-art squares drawn on the sheet, click a cable to cut it ---------- */
const NODES = ['A', 'B', 'C', 'D'];
const EDGES = { tree: ['AB', 'BC', 'CD'], ring: ['AB', 'BC', 'CD', 'DA'] };
const nb = (edges, u) => edges.flatMap(e => e[0] === u ? [e[1]] : e[1] === u ? [e[0]] : []);
function bfs(edges, s) { const prev = { [s]: null }; const q = [s]; while (q.length) { const u = q.shift(); for (const v of nb(edges, u)) if (!(v in prev)) { prev[v] = u; q.push(v); } } return prev; }
function analyse(variant, cut) {
  const live = EDGES[variant].filter(e => e !== cut);
  const route = [];
  if (cut) { const prev = bfs(live, cut[1]); if (cut[0] in prev) for (let v = cut[0]; prev[v]; v = prev[v]) route.push(prev[v] + v); }
  const fromA = Object.keys(bfs(live, 'A')); const other = NODES.filter(k => !fromA.includes(k));
  const lost = !cut || !other.length ? [] : other.length <= fromA.length ? other : fromA;
  return { route, lost };
}
const cuts = { tree: 'CD', ring: 'CD' };
const FS = 54, CW = FS * 0.6, RH = 64, X0 = (560 - 13 * CW) / 2, YT = 170;
const COL = { L: X0, R: X0 + 10 * CW };                 // x of "[" of left / right node
const POS = { A: [COL.L, YT], B: [COL.R, YT], C: [COL.R, YT + 3 * RH], D: [COL.L, YT + 3 * RH] };
const center = k => [POS[k][0] + 1.5 * CW, POS[k][1] - 19];

function square(fig) {
  const variant = fig.dataset.variant, svg = fig.querySelector('svg');
  const draw = () => {
    const cut = cuts[variant];
    const { route, lost } = analyse(variant, cut);
    svg.textContent = '';
    dimH(svg, center('A')[0], center('B')[0], 58, YT - 62, 'COST 1 PER CABLE');
    const cls = e => 'art e' + (e === cut ? ' cut' : '') + (route.some(r => r === e || r === e[1] + e[0]) ? ' route' : '');
    const hits = [];
    for (const e of EDGES[variant]) {
      const horiz = e === 'AB' || e === 'CD';
      const [a, b] = horiz ? (e === 'AB' ? ['A', 'B'] : ['D', 'C']) : (e === 'BC' ? ['B', 'C'] : ['A', 'D']);
      if (horiz) {
        const x = POS[a][0] + 3 * CW, y = POS[a][1];
        hits.push(el('rect', { x, y: y - 52, width: 7 * CW, height: 66, class: 'hit', 'data-e': e }));
        el('text', { x, y, textLength: 7 * CW, lengthAdjust: 'spacingAndGlyphs', class: cls(e), 'data-e': e }, svg, e === cut ? '╌╌╌╳╌╌╌' : '━━━━━━━');
      } else {
        const x = POS[a][0] + CW;
        hits.push(el('rect', { x: x - 14, y: YT + 8, width: CW + 28, height: 2 * RH + 6, class: 'hit', 'data-e': e }));
        [0.85, 1.5, 2.15].forEach(r => el('text', { x, y: YT + r * RH, class: cls(e), 'data-e': e }, svg, e === cut ? (r === 1.5 ? '╳' : '╎') : '┃'));
      }
    }
    for (const k of NODES) el('text', { x: POS[k][0], y: POS[k][1], class: 'art nd' + (lost.includes(k) ? ' lost' : '') }, svg, `[${k}]`);
    // annotations: vertical leaders with a dot, lettering at the free end
    const tag = (x, y1, y2, text, cls) => {
      const c = el('g', { class: 'callout ' + cls }, svg);
      el('polyline', { points: `${x},${y1} ${x},${y2}` }, c);
      el('circle', { cx: x, cy: y1, r: 5 }, c);
      el('text', { x, y: y2 > y1 ? y2 + 26 : y2 - 8, 'text-anchor': 'middle' }, c, text);
    };
    if (cut) {
      const [a, b] = [center(cut[0]), center(cut[1])];
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      const nm = `CUT ${[...cut].sort().join('–')}`;
      if (cut === 'AB') tag(mx, my - 26, 108, nm, 'bad');
      else if (cut === 'CD') tag(mx, my + 26, 392, nm, 'bad');
      else if (cut === 'BC') callout(svg, [mx + 24, my], [mx + 60, my], nm, 'bad', 'start');
      else callout(svg, [mx - 24, my], [mx - 60, my], nm, 'bad', 'end');
    }
    for (const k of lost) {
      const [x, y] = center(k);
      if (k === 'A' || k === 'B') tag(x, y + 34, y + 56, 'ISOLATED', 'bad');
      else tag(x, y + 34, 392, 'ISOLATED', 'bad');
    }
    if (variant === 'ring' && cut) {
      const t = el('g', { class: 'callout ok' }, svg);
      el('text', { x: 280, y: YT + 1.1 * RH, 'text-anchor': 'middle' }, t, 'SIGNAL TAKES');
      el('text', { x: 280, y: YT + 1.1 * RH + 30, 'text-anchor': 'middle' }, t, 'THE LONG WAY');
    }
    hits.forEach(h => { svg.appendChild(h); h.addEventListener('click', ev => { ev.stopPropagation(); cuts[variant] = cuts[variant] === h.dataset.e ? null : h.dataset.e; draw(); log(); }); });
  };
  draw();
}
function log() {
  const box = document.getElementById('log');
  const out = [];
  for (const v of ['tree', 'ring']) {
    const cut = cuts[v];
    const nm = cut ? [...cut].sort().join('-') : '';
    out.push(`<div class="ln"><span class="dim">$</span> ${v} ${cut ? '--cut ' + nm : '<span class="dim">(no cut)</span>'}</div>`);
    if (!cut) { out.push('<div class="ln dim">  all offices linked</div>'); continue; }
    const { route, lost } = analyse(v, cut);
    if (lost.length) out.push(`<div class="ln"><span class="bad">✗ FAIL</span>  ${lost.join(', ')} cut off</div>`);
    else { const p = [cut[0], ...route.map(r => r[0])].reverse(); out.push(`<div class="ln"><span class="ok">✓ OK</span>  ${p.join(' → ')}</div>`); }
  }
  out.push('<div class="ln sum">→ one extra cable buys a second path</div>');
  box.innerHTML = out.join('');
}
document.querySelectorAll('.detail').forEach(square);
log();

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
  const svg = document.getElementById('campusPlan');
  el('text', { x: 0, y: 30, class: 'ttl' }, svg, 'PLAN — TTU CAMPUS');
  el('text', { x: 780, y: 30, class: 'sub', 'text-anchor': 'end' }, svg, 'SCALE: NTS');
  el('rect', { x: 0, y: 56, width: 780, height: 540, class: 'vp' }, svg);
  const pts = run.nodes.flatMap(n => n.footprint || [[n.x, n.y]]);
  const f = fitter(pts, 730, 500, 25, 76);
  drawPlan(svg, run, run.results.genetic.chosen, f, '');
  for (const n of run.nodes) { const [x, y] = f([n.x, n.y]); el('circle', { cx: x, cy: y, r: 5, class: 'nd' }, svg); }
  const left = run.nodes.reduce((a, b) => (b.x < a.x ? b : a));
  const lp = f([left.x, left.y]);
  callout(svg, lp, [lp[0] + 26, 660], ['54 BUILDINGS', 'OPENSTREETMAP'], '', 'start');
  const best = run.results.genetic.chosen.map(([i, j]) => { const a = f([run.nodes[i].x, run.nodes[i].y]), b = f([run.nodes[j].x, run.nodes[j].y]); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; })
    .filter(([mx]) => mx > 520).sort((p, q) => q[1] - p[1])[0];
  callout(svg, best, [700, 660], ['GA CABLE LAYOUT', 'SURVIVES ANY 1 CUT'], 'ok', 'end');
}
function quadPlans(run, raw) {
  const pts = run.nodes.flatMap(n => n.footprint || [[n.x, n.y]]);
  const cost = raw.campus.ttu_quad7;
  const ga = cost.genetic.cost.mean, gr = cost.greedy.cost.mean;
  const money = v => '$' + Math.round(v).toLocaleString('en-US');
  [['quadGA', run.results.genetic.chosen, 'ga', 'BRUTE FORCE = GA', money(ga), 'var(--ga)'],
   ['quadGR', run.results.greedy.chosen, 'gr', 'GREEDY', `${money(gr)} · +${Math.round((gr / ga - 1) * 100)}%`, 'var(--gr)']].forEach(([id, links, cls, title, val, col]) => {
    const svg = document.getElementById(id);
    el('text', { x: 0, y: 28, class: 'ttl' }, svg, title);
    el('text', { x: 0, y: 62, class: 'val', fill: col }, svg, val);
    const f = fitter(pts, 340, 240, 20, 86);
    drawPlan(svg, run, links, f, cls);
    for (const n of run.nodes) { const [x, y] = f([n.x, n.y]); el('circle', { cx: x, cy: y, r: 8, class: 'nd' }, svg); }
  });
}

/* ---------- sheet 3: annotated graphs ---------- */
const fmtTime = ms => ms < 1 ? (ms * 1000).toFixed(0) + ' µs' : ms < 1000 ? ms.toFixed(0) + ' ms' : (ms / 1000).toFixed(1) + ' s';
function timeChart(svg, d) {
  const W = 860, H = 560, L = 110, R = W - 170, T = 30, B = H - 72;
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
  el('text', { x: R, y: B + 64, 'text-anchor': 'end', class: 'lbl' }, svg, 'NUMBER OF SITES (SCALE CHANGES AT 10)');
  const line = (pts, cls) => el('path', { d: pts.map((p, i) => (i ? 'L' : 'M') + x(p.n) + ' ' + y(p.v)).join(''), class: 'ln ' + cls }, svg);
  const bf = d.time.brute_force;
  line([bf.at(-1), ...d.projected], 'bf proj');
  line(d.time.greedy, 'gr'); line(bf, 'bf'); line(d.time.genetic, 'ga');
  const mk = (p, c, g) => el('text', { x: x(p.n), y: y(p.v), class: 'mk ' + c }, svg, g);
  d.time.greedy.forEach(p => mk(p, 'gr', '■'));
  d.time.genetic.forEach(p => mk(p, 'ga', '●'));
  bf.forEach(p => mk(p, 'bf', '◆')); d.projected.forEach(p => mk(p, 'bf', '◇'));
  const ga50 = d.time.genetic.at(-1), gr50 = d.time.greedy.at(-1);
  el('text', { x: R + 18, y: y(ga50.v) + 2, class: 'lbl ga big' }, svg, 'GENETIC');
  el('text', { x: R + 18, y: y(ga50.v) + 30, class: 'lbl w' }, svg, fmtTime(ga50.v));
  el('text', { x: R + 18, y: y(gr50.v) + 2, class: 'lbl gr big' }, svg, 'GREEDY');
  el('text', { x: R + 18, y: y(gr50.v) + 30, class: 'lbl w' }, svg, fmtTime(gr50.v));
  const bf8 = bf.at(-1), [p9, p10] = d.projected;
  callout(svg, [x(8) + 16, y(bf8.v)], [x(14), y(bf8.v)], 'BRUTE FORCE: 49 s @ 8', 'nodot', 'start');
  callout(svg, [x(9) + 16, y(p9.v)], [x(14), y(p9.v)], '≈ 3.5 HOURS @ 9 (PROJ.)', 'nodot', 'start');
  callout(svg, [x(10) + 16, y(p10.v)], [x(14), y(p10.v)], '≈ 75 DAYS @ 10 (PROJ.)', 'nodot', 'start');
}
function gapChart(svg, d) {
  const W = 820, H = 560, L = 76, R = W - 6, T = 40, B = H - 72;
  const defs = el('defs', {}, svg);
  const pat = el('pattern', { id: 'hatch', width: 10, height: 10, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, defs);
  el('rect', { width: 10, height: 10, fill: 'rgba(255,197,66,.18)' }, pat);
  el('line', { x1: 0, y1: 0, x2: 0, y2: 10, stroke: '#ffc542', 'stroke-width': 4 }, pat);
  const groups = [...d.gapSmall.genetic.map(p => p.n), null, ...d.gapLarge.genetic.map(p => p.n)];
  const gw = (R - L) / groups.length, yMax = 66, y = v => B - v / yMax * (B - T);
  const ax = el('g', { class: 'ax' }, svg);
  for (const t of [0, 20, 40, 60]) {
    el('line', { x1: L, x2: R, y1: y(t), y2: y(t), class: 'grid' }, ax);
    el('text', { x: L - 14, y: y(t) + 8, 'text-anchor': 'end' }, ax, t + '%');
  }
  el('line', { x1: L, x2: R, y1: B, y2: B, class: 'base' }, ax);
  el('line', { x1: L, x2: L, y1: T - 30, y2: B, class: 'base' }, ax);
  const xDiv = L + gw * 4.5;
  el('line', { x1: xDiv, x2: xDiv, y1: T - 30, y2: B, class: 'base', 'stroke-dasharray': '10 6' }, ax);
  el('text', { x: L + 14, y: T - 8, class: 'lbl w' }, svg, 'VS. TRUE CHEAPEST');
  el('text', { x: xDiv + 14, y: T - 8, class: 'lbl w' }, svg, 'VS. CHEAPEST TREE (FLOOR)');
  const bw = 27;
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
  // legend under the axis
  el('rect', { x: L, y: B + 46, width: 22, height: 22, class: 'bar ga' }, svg);
  el('text', { x: L + 32, y: B + 64, class: 'lbl ga' }, svg, 'GENETIC');
  el('rect', { x: L + 160, y: B + 46, width: 22, height: 22, class: 'bar gr' }, svg);
  el('text', { x: L + 192, y: B + 64, class: 'lbl gr' }, svg, 'GREEDY');
  el('text', { x: R, y: B + 64, 'text-anchor': 'end', class: 'lbl' }, svg, 'NUMBER OF SITES');
  const gaX5 = L + gw * 0.5 - bw / 2 - 3;
  callout(svg, [gaX5, B - 4], [gaX5 + 6, y(52)], ['GA: TRUE CHEAPEST', '120 OF 120'], 'ok', 'start');
  el('text', { x: L + 30, y: y(30), class: 'lbl gr big' }, svg, 'GREEDY: +10–18%');
}

/* ---------- sheet 4: campus bars (block characters) ---------- */
const EIGHTHS = ['', '▏', '▎', '▍', '▌', '▋', '▊', '▉'];
const blocks = (u) => { const full = Math.floor(u); const r = Math.round((u - full) * 8); return '█'.repeat(full) + (r === 8 ? '█' : EIGHTHS[r]); };
document.querySelectorAll('.cb .bar').forEach(b => { b.textContent = blocks(+b.dataset.v / 474482 * 26); });

const done = () => document.fonts.ready.then(() => requestAnimationFrame(() => { document.documentElement.dataset.ready = '1'; }));
const start = capture || +location.hash.slice(1) || 1;
Promise.all([loadBench(), loadJSON('data/runs/ttu_full.json'), loadJSON('data/runs/ttu_quad7.json')]).then(([d, full, quad]) => {
  campusPlan(full);
  quadPlans(quad, d.raw);
  timeChart(document.getElementById('chartTime'), d);
  gapChart(document.getElementById('chartGap'), d);
}).catch(err => console.error(err)).finally(() => { go(start, !capture); done(); });
