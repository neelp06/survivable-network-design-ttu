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

const stage = document.getElementById('stage');
const fit = () => stage.style.setProperty('--s', Math.min(innerWidth / 1920, innerHeight / 1080));
addEventListener('resize', fit); fit();

/* ---------- navigation: tmux-style windows ---------- */
const slides = [...document.querySelectorAll('[data-slide]')];
const wins = document.getElementById('wins');
const NAMES = ['title', 'question', 'results', 'conclusion'];
slides.forEach((s, i) => {
  const w = document.createElement('span');
  w.className = 'w'; w.textContent = `${i + 1}:${NAMES[i]}`;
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
  if (!capture) history.replaceState(null, '', '#' + n);
  if (animate) play(slides[n - 1]); else finishAll(slides[n - 1]);
}
// First press while a command is still "running" finishes it; the next press moves on.
function next(d) {
  if (playing && d > 0) { fast = true; return; }
  go(cur + d);
}
addEventListener('keydown', e => {
  if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); next(1); }
  if (['ArrowLeft', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); next(-1); }
  if (e.key === 'Home') go(1);
  if (e.key === 'End') go(slides.length);
});
stage.addEventListener('click', e => {
  if (e.target.closest('.e, .w, button, a')) return;
  next(e.clientX < innerWidth * 0.2 ? -1 : 1);
});

/* ---------- the "shell": type commands, then print output ---------- */
const sleep = ms => new Promise(r => setTimeout(r, fast ? 0 : ms));
function finishAll(slide) {
  slide.querySelectorAll('.typed').forEach(t => { if (t.dataset.full) t.textContent = t.dataset.full; });
  slide.querySelectorAll('.pending').forEach(x => x.classList.remove('pending'));
  slide.querySelectorAll('.tmp-cursor').forEach(c => c.remove());
}
async function play(slide) {
  const id = ++run; playing = true; fast = false;
  const items = [...slide.children];
  items.forEach(it => it.classList.add('pending'));
  slide.querySelectorAll('.typed').forEach(t => { t.dataset.full ??= t.textContent; t.textContent = ''; });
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
        t.textContent += ch; await sleep(32 + Math.random() * 40);
      }
      await sleep(260); cursor.remove();
    } else if (it.classList.contains('out')) {
      if (!fast) it.animate([{ opacity: 0, clipPath: 'inset(0 0 100% 0)' }, { opacity: 1, clipPath: 'inset(0 0 0 0)' }], { duration: 420, easing: 'steps(8, end)' });
      await sleep(320);
    }
  }
  if (id === run) { playing = false; fast = false; }
}

/* ---------- slide 2: ASCII square, click to cut ---------- */
const NODES = ['A', 'B', 'C', 'D'];
const EDGES = { tree: ['AB', 'BC', 'CD'], ring: ['AB', 'BC', 'CD', 'DA'] };
const nb = (edges, u) => edges.flatMap(e => e[0] === u ? [e[1]] : e[1] === u ? [e[0]] : []);
function bfs(edges, s) { const prev = { [s]: null }; const q = [s]; while (q.length) { const u = q.shift(); for (const v of nb(edges, u)) if (!(v in prev)) { prev[v] = u; q.push(v); } } return prev; }

function square(panel) {
  const variant = panel.dataset.variant, pre = panel.querySelector('.grid'), verdict = panel.querySelector('.verdict');
  let cut = 'CD';
  const draw = () => {
    const has = e => EDGES[variant].includes(e);
    const live = EDGES[variant].filter(e => e !== cut);
    const route = [];
    if (cut) { const prev = bfs(live, cut[1]); if (cut[0] in prev) for (let v = cut[0]; prev[v]; v = prev[v]) route.push(prev[v] + v); }
    const fromA = Object.keys(bfs(live, 'A')); const other = NODES.filter(k => !fromA.includes(k));
    const lost = !cut || !other.length ? [] : other.length <= fromA.length ? other : fromA;
    const cls = e => 'e' + (e === cut ? ' cut' : '') + (route.some(r => r === e || r === e[1] + e[0]) ? ' route' : '');
    const node = k => `<span class="n${lost.includes(k) ? ' lost' : ''}">[${k}]</span>`;
    const h = e => has(e) ? `<span class="${cls(e)}" data-e="${e}">${e === cut ? '╌╌╌╳╌╌╌' : '━━━━━━━'}</span>` : '       ';
    const v = (e, row) => has(e) ? `<span class="${cls(e)}" data-e="${e}">${e === cut ? (row ? '╎' : '╳') : '┃'}</span>` : ' ';
    pre.innerHTML = [
      node('A') + h('AB') + node('B'),
      ' ' + v('DA', 0) + '         ' + v('BC', 0) + ' ',
      ' ' + v('DA', 1) + '         ' + v('BC', 1) + ' ',
      node('D') + h('CD') + node('C'),
    ].join('\n');
    pre.querySelectorAll('.e').forEach(s => s.addEventListener('click', ev => { ev.stopPropagation(); cut = cut === s.dataset.e ? null : s.dataset.e; draw(); }));
    const nm = cut ? cut[0] + '–' + cut[1] : '';
    if (!cut) verdict.innerHTML = '<span class="dim">no cable cut · click one</span>';
    else if (lost.length) verdict.innerHTML = `<span class="dim">$ cut ${nm}</span><br><span class="bad">✗ FAIL</span>  office${lost.length > 1 ? 's' : ''} ${lost.join(', ')} cut off`;
    else { const p = [cut[0], ...route.map(r => r[0])].reverse(); verdict.innerHTML = `<span class="dim">$ cut ${nm}</span><br><span class="ok">✓ OK</span>  ${p.join(' → ')} (the long way)`; }
  };
  draw();
}
document.querySelectorAll('.sq').forEach(square);

/* ---------- slide 3: runtime chart (SVG, TUI styling) ---------- */
const fmtTime = ms => ms < 1 ? (ms * 1000).toFixed(0) + ' µs' : ms < 1000 ? ms.toFixed(0) + ' ms' : (ms / 1000).toFixed(1) + ' s';
function timeChart(svg, d) {
  const W = 812, H = 632, L = 112, R = W - 150, T = 20, B = H - 70;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const lo = Math.log10(0.001), hi = Math.log10(1e10);
  const y = v => B - (Math.log10(v) - lo) / (hi - lo) * (B - T);
  const x = sitesScale(L, R);
  const ax = el('g', { class: 'ax' }, svg);
  for (const t of TIME_TICKS) {
    el('line', { x1: L, x2: R, y1: y(t.v), y2: y(t.v), class: 'grid-l' }, ax);
    el('text', { x: L - 16, y: y(t.v) + 8, 'text-anchor': 'end' }, ax, t.label);
  }
  el('line', { x1: L, x2: R, y1: B, y2: B, class: 'base' }, ax);
  el('line', { x1: L, x2: L, y1: T, y2: B, class: 'base' }, ax);
  for (const n of [5, 6, 7, 8, 9, 10, 20, 30, 40, 50]) el('text', { x: x(n), y: B + 34, 'text-anchor': 'middle' }, ax, n);
  el('text', { x: R, y: B + 64, 'text-anchor': 'end', class: 'lbl' }, svg, 'sites → (scale widens after 10)');
  const line = (pts, cls) => el('path', { d: pts.map((p, i) => (i ? 'L' : 'M') + x(p.n) + ' ' + y(p.v)).join(''), class: 'ln ' + cls }, svg);
  const bf = d.time.brute_force;
  line([bf.at(-1), ...d.projected], 'bf proj');
  line(d.time.greedy, 'gr'); line(bf, 'bf'); line(d.time.genetic, 'ga');
  const mk = (p, c, g) => el('text', { x: x(p.n), y: y(p.v), class: 'mk ' + c }, svg, g);
  d.time.greedy.forEach(p => mk(p, 'gr', '■'));
  d.time.genetic.forEach(p => mk(p, 'ga', '●'));
  bf.forEach(p => mk(p, 'bf', '◆')); d.projected.forEach(p => mk(p, 'bf', '◇'));
  const ga50 = d.time.genetic.at(-1), gr50 = d.time.greedy.at(-1);
  el('text', { x: R + 18, y: y(ga50.v) + 2, class: 'lbl ga' }, svg, 'genetic');
  el('text', { x: R + 18, y: y(ga50.v) + 28, class: 'lbl fg' }, svg, fmtTime(ga50.v));
  el('text', { x: R + 18, y: y(gr50.v) + 2, class: 'lbl gr' }, svg, 'greedy');
  el('text', { x: R + 18, y: y(gr50.v) + 28, class: 'lbl fg' }, svg, fmtTime(gr50.v));
  const [p9, p10] = d.projected, bf8 = bf.at(-1);
  el('text', { x: x(8) + 22, y: y(bf8.v) + 8, class: 'lbl bf' }, svg, 'brute force 49 s @ 8');
  el('text', { x: x(9) + 22, y: y(p9.v) + 8, class: 'lbl fg' }, svg, '~3.5 h @ 9  (projected)');
  el('text', { x: x(10) + 22, y: y(p10.v) + 8, class: 'lbl fg' }, svg, '~75 days @ 10  (projected)');
}

/* ---------- slide 3: extra cost as block-character bars ---------- */
const EIGHTHS = ['', '▏', '▎', '▍', '▌', '▋', '▊', '▉'];
const blocks = (v, per) => { const u = v / per; const full = Math.floor(u); const r = Math.round((u - full) * 8); return '█'.repeat(full) + (r === 8 ? '█' : EIGHTHS[r]); };
function gapBars(box, d) {
  const per = 1.5; // percent per character cell
  const rows = [];
  const section = (title, sub) => rows.push(`<div class="sec">── ${title} <span class="dim">${sub}</span></div>`);
  const pair = (n, src) => {
    const ga = src.genetic.find(p => p.n === n).v, gr = src.greedy.find(p => p.n === n).v;
    rows.push(`<div class="row"><span class="site">${n}</span><span class="b c-ga">${ga === 0 ? '▏' : blocks(ga, per)}<small>${Math.round(ga)}%${ga === 0 ? ' optimal' : ''}</small></span></div>`);
    rows.push(`<div class="row"><span class="site blank">${n}</span><span class="b c-gr">${blocks(gr, per)}<small>${Math.round(gr)}%</small></span></div>`);
    rows.push('<div class="gap"></div>');
  };
  section('5–8 sites', 'vs. true cheapest (brute force)');
  d.gapSmall.genetic.forEach(p => pair(p.n, d.gapSmall));
  section('10–50 sites', 'vs. cheapest tree (a floor)');
  d.gapLarge.genetic.forEach(p => pair(p.n, d.gapLarge));
  rows.pop();
  rows.push(`<div class="legend"><span class="c-ga">█ genetic</span>   <span class="c-gr">█ greedy</span>   each █ = ${per}%</div><div class="legend">floor = cheapest tree; no survivable design can reach it</div>`);
  box.innerHTML = rows.join('');
}

function campusBars() {
  const max = 474482, cells = 62;
  document.querySelectorAll('.cb .bar').forEach(b => { b.textContent = blocks(+b.dataset.v / max * cells, 1); });
}
campusBars();

const done = () => document.fonts.ready.then(() => requestAnimationFrame(() => { document.documentElement.dataset.ready = '1'; }));
go(capture || +location.hash.slice(1) || 1, !capture);
loadBench().then(d => {
  timeChart(document.getElementById('chartTime'), d);
  gapBars(document.getElementById('gapBars'), d);
  done();
}).catch(err => { console.error(err); done(); });
