// Editorial shell: four magazine pages stacked like a printed feature,
// snap-scrolled one page at a time. Charts are hand-drawn SVG small multiples.
const NS = 'http://www.w3.org/2000/svg';
const qs = new URLSearchParams(location.search);
const CAPTURE = qs.has('capture') ? Math.min(4, Math.max(1, +qs.get('capture') || 1)) : 0;
const root = document.documentElement;
if (CAPTURE) root.classList.add('capture');

const el = (tag, attrs = {}, parent) => {
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(n);
  return n;
};
const txt = (parent, x, y, s, attrs = {}) => { const t = el('text', { x, y, ...attrs }, parent); if (attrs.fill) t.style.fill = attrs.fill; t.textContent = s; return t; };
const css = (v) => getComputedStyle(root).getPropertyValue(v).trim();
const C = { ink: css('--ink'), mute: css('--mute'), bf: css('--bf'), ga: css('--ga'), gr: css('--gr'), cut: css('--cut'), ok: css('--ok'), paper: css('--paper') };
const ALG = { brute_force: C.bf, genetic: C.ga, greedy: C.gr };
const pathOf = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('');
const log = Math.log10;
const money = (v) => '$' + Math.round(v).toLocaleString('en-US');

/* ---------- page scaling & navigation ---------- */
const frames = [...document.querySelectorAll('.frame')];
function fit() {
  const s = CAPTURE ? Math.min(innerWidth / 1920, innerHeight / 1080) : Math.min((innerWidth - 60) / 1920, (innerHeight - 60) / 1080);
  root.style.setProperty('--s', s);
}
addEventListener('resize', fit); fit();
let cur = 0;
const pg = document.getElementById('pg');
const go = (i) => { cur = Math.max(0, Math.min(3, i)); frames[cur].scrollIntoView({ block: 'center', behavior: 'smooth' }); pg.textContent = `${cur + 1} / 4`; };
addEventListener('keydown', (e) => {
  if (['ArrowRight', 'ArrowDown', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); go(cur + 1); }
  else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); go(cur - 1); }
  else if (/^[1-4]$/.test(e.key)) go(+e.key - 1);
});
const io = new IntersectionObserver((ents) => ents.forEach((e) => { if (e.intersectionRatio > 0.6) { cur = frames.indexOf(e.target); pg.textContent = `${cur + 1} / 4`; } }), { threshold: [0.6] });
frames.forEach((f) => io.observe(f));
if (CAPTURE) frames[CAPTURE - 1].classList.add('shown');

/* ---------- fig 1: interactive squares ---------- */
const P = { A: [80, 70], B: [360, 70], C: [360, 350], D: [80, 350] };
function square(fig, edges, startCut) {
  const svg = fig.querySelector('svg');
  const status = fig.querySelector('.status');
  const cut = new Set(startCut);
  const lines = {}, xs = {}, nodes = {};
  for (const k of edges) {
    const [a, b] = [P[k[0]], P[k[1]]];
    lines[k] = el('line', { class: 'cable', x1: a[0], y1: a[1], x2: b[0], y2: b[1] }, svg);
    const hit = el('line', { class: 'hit', x1: a[0], y1: a[1], x2: b[0], y2: b[1] }, svg);
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    xs[k] = el('g', {}, svg);
    el('line', { class: 'xmark', x1: m[0] - 18, y1: m[1] - 18, x2: m[0] + 18, y2: m[1] + 18 }, xs[k]);
    el('line', { class: 'xmark', x1: m[0] + 18, y1: m[1] - 18, x2: m[0] - 18, y2: m[1] + 18 }, xs[k]);
    hit.addEventListener('click', () => { cut.has(k) ? cut.delete(k) : cut.add(k); draw(); });
  }
  for (const k in P) { const g = el('g', { class: 'node' }, svg); el('circle', { cx: P[k][0], cy: P[k][1], r: 36 }, g); txt(g, P[k][0], P[k][1] + 1, k); nodes[k] = g; }
  function draw() {
    const adj = {}; for (const k in P) adj[k] = [];
    for (const k of edges) if (!cut.has(k)) { adj[k[0]].push(k[1]); adj[k[1]].push(k[0]); }
    const seen = new Set(['A']); const st = ['A'];
    while (st.length) for (const n of adj[st.pop()]) if (!seen.has(n)) { seen.add(n); st.push(n); }
    const lost = Object.keys(P).filter((k) => !seen.has(k));
    for (const k of edges) {
      lines[k].classList.toggle('cut', cut.has(k));
      lines[k].classList.toggle('route', cut.size > 0 && !cut.has(k) && lost.length === 0);
      xs[k].style.display = cut.has(k) ? '' : 'none';
    }
    for (const k in nodes) nodes[k].classList.toggle('lost', lost.includes(k));
    if (!cut.size) { status.textContent = 'All offices connected'; status.className = 'status'; }
    else if (lost.length) { status.textContent = `One cut: ${lost.join(', ')} ${lost.length > 1 ? 'are' : 'is'} cut off`; status.className = 'status bad'; }
    else { status.textContent = 'Cut, and still connected: the signal goes the long way'; status.className = 'status good'; }
  }
  draw();
}
square(document.getElementById('sqTree'), ['AB', 'BC', 'CD'], ['CD']);
square(document.getElementById('sqRing'), ['AB', 'BC', 'CD', 'DA'], ['CD']);

/* ---------- data ---------- */
const [bench, campus] = await Promise.all([
  fetch('../../public/data/benchmark.json').then((r) => r.json()),
  fetch('../../public/data/runs/ttu_full.json').then((r) => r.json()),
]);

/* ---------- cover map ---------- */
{
  const svg = document.getElementById('campus');
  const n = campus.nodes;
  const xs = n.map((d) => d.x), ys = n.map((d) => d.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const sc = Math.min(780 / (x1 - x0), 560 / (y1 - y0));
  const X = (d) => 430 + (d.x - (x0 + x1) / 2) * sc, Y = (d) => 320 - (d.y - (y0 + y1) / 2) * sc;
  for (const d of n) if (d.footprint) el('path', { d: pathOf(d.footprint.map(([fx, fy]) => [X({ x: fx }), Y({ y: fy })])) + 'Z', fill: '#ddd3bf' }, svg);
  for (const [i, j] of campus.results.genetic.chosen) el('line', { x1: X(n[i]), y1: Y(n[i]), x2: X(n[j]), y2: Y(n[j]), stroke: C.ga, 'stroke-width': 3, 'stroke-linecap': 'round' }, svg);
  for (const d of n) el('circle', { cx: X(d), cy: Y(d), r: 6, fill: C.paper, stroke: C.ink, 'stroke-width': 2.5 }, svg);
  txt(svg, 24, 620, '54 buildings · GA design', { class: 'psub' });
}

/* ---------- results: runtime small multiples ---------- */
const sm = Object.keys(bench.small).map(Number).sort((a, b) => a - b);
const lg = Object.keys(bench.large).map(Number).sort((a, b) => a - b);
const series = {
  brute_force: sm.map((n) => [n, bench.small[n].brute_force.time_ms.mean]),
  genetic: [...sm.map((n) => [n, bench.small[n].genetic.time_ms.mean]), ...lg.map((n) => [n, bench.large[n].genetic.time_ms.mean])],
  greedy: [...sm.map((n) => [n, bench.small[n].greedy.time_ms.mean]), ...lg.map((n) => [n, bench.large[n].greedy.time_ms.mean])],
};
{
  const svg = document.getElementById('sm-time');
  const T = 60, B = 300, W = 330, GAP = 70, L0 = 110;
  const Y = (ms) => B - ((log(ms) + 3) / 13) * (B - T);
  const panels = [
    { a: 'brute_force', title: 'Brute force' },
    { a: 'genetic', title: 'Genetic algorithm' },
    { a: 'greedy', title: 'Greedy' },
  ];
  panels.forEach((p, k) => {
    const l = L0 + k * (W + GAP), r = l + W;
    const X = (n) => l + ((log(n) - log(5)) / (log(50) - log(5))) * W;
    const ax = el('g', { class: 'ax' }, svg);
    txt(svg, l, 24, p.title, { class: 'ptitle', fill: ALG[p.a] });
    for (const [v, s] of [[1e-3, '1 µs'], [1, '1 ms'], [1e3, '1 sec'], [3.6e6, '1 hour'], [2.592e9, '1 month']]) {
      el('line', { x1: l, x2: r, y1: Y(v), y2: Y(v) }, ax);
      if (k === 0) txt(svg, l - 12, Y(v) + 7, s, { class: 'tick', 'text-anchor': 'end' });
    }
    el('line', { class: 'base', x1: l, x2: r, y1: B, y2: B }, ax);
    for (const n of [5, 10, 20, 50]) txt(svg, X(n), B + 28, n, { class: 'tick', 'text-anchor': 'middle' });
    // ghosts of the other methods
    for (const a in series) if (a !== p.a) el('path', { class: 'ln', d: pathOf(series[a].map(([n, v]) => [X(n), Y(v)])), stroke: '#d3cab8', 'stroke-width': 3 }, svg);
    const pts = series[p.a].map(([n, v]) => [X(n), Y(v)]);
    if (p.a === 'brute_force') {
      const proj = [[9, 3.5 * 3.6e6], [10, 75 * 8.64e7]].map(([n, v]) => [X(n), Y(v)]);
      el('path', { class: 'proj', d: pathOf([pts[pts.length - 1], ...proj]), stroke: C.bf }, svg);
      proj.forEach(([x, y]) => el('circle', { cx: x, cy: y, r: 5.5, fill: C.paper, stroke: C.bf, 'stroke-width': 2.5 }, svg));
      const [px, py] = proj[1];
      el('path', { class: 'leader', d: `M${px + 8},${py} L${px + 40},${py}` }, svg);
      txt(svg, px + 46, py + 7, '≈ 75 days at 10', { class: 'note' });
      txt(svg, px + 46, py + 33, '(projected)', { class: 'note' });
      const [bx, by] = pts[pts.length - 1];
      el('path', { class: 'leader', d: `M${bx + 8},${by + 4} L${bx + 72},${by + 30}` }, svg);
      txt(svg, bx + 78, by + 38, '49 s at 8 sites', { class: 'note' });
    }
    el('path', { class: 'ln', d: pathOf(pts), stroke: ALG[p.a] }, svg);
    pts.forEach(([x, y]) => el('circle', { cx: x, cy: y, r: 4.5, fill: ALG[p.a] }, svg));
    const [ex, ey] = pts[pts.length - 1];
    if (p.a === 'genetic') { el('path', { class: 'leader', d: `M${ex},${ey - 8} L${ex},${ey - 40}` }, svg); txt(svg, ex, ey - 48, `${(series.genetic.at(-1)[1] / 1000).toFixed(1)} s at 50 sites`, { class: 'note', 'text-anchor': 'end' }); }
    if (p.a === 'greedy') { el('path', { class: 'leader', d: `M${ex},${ey - 8} L${ex},${ey - 40}` }, svg); txt(svg, ex, ey - 48, 'under 1 ms at 50 sites', { class: 'note', 'text-anchor': 'end' }); }
  });
}

/* ---------- results: extra-cost small multiples ---------- */
{
  const svg = document.getElementById('sm-cost');
  const T = 66, B = 250, W = 470, GAP = 130, L0 = 110, ymax = 60;
  const Y = (v) => B - (v / ymax) * (B - T);
  const panels = [
    { suite: 'small', title: '5–8 sites, vs. the true cheapest', sub: '(found by brute force)' },
    { suite: 'large', title: '10–50 sites, vs. the MST floor', sub: '(a floor no survivable design can reach)' },
  ];
  panels.forEach((p, k) => {
    const l = L0 + k * (W + GAP), r = l + W;
    const ns = Object.keys(bench[p.suite]).map(Number).sort((a, b) => a - b);
    const X = (n) => l + ((n - ns[0]) / (ns.at(-1) - ns[0])) * W;
    const ax = el('g', { class: 'ax' }, svg);
    txt(svg, l, 24, p.title, { class: 'ptitle' });
    txt(svg, l, 50, p.sub, { class: 'psub' });
    for (const v of [0, 20, 40, 60]) {
      el('line', { class: v ? '' : 'base', x1: l, x2: r, y1: Y(v), y2: Y(v) }, ax);
      txt(svg, l - 12, Y(v) + 7, v ? `+${v}%` : '0%', { class: 'tick', 'text-anchor': 'end' });
    }
    ns.forEach((n) => txt(svg, X(n), B + 28, n, { class: 'tick', 'text-anchor': 'middle' }));
    for (const a of ['greedy', 'genetic']) {
      const pts = ns.map((n) => [X(n), Y(bench[p.suite][n][a].gap_pct.mean)]);
      el('path', { class: 'ln', d: pathOf(pts), stroke: ALG[a] }, svg);
      pts.forEach(([x, y]) => el('circle', { cx: x, cy: y, r: 5, fill: ALG[a] }, svg));
      const [ex, ey] = pts.at(-1);
      if (p.suite === 'large') txt(svg, ex + 14, ey + 7, a === 'genetic' ? 'GA' : 'Greedy', { class: 'ptitle', fill: ALG[a] });
    }
    if (p.suite === 'small') {
      const g = ns.map((n) => bench.small[n].greedy.gap_pct.mean);
      txt(svg, l + 10, Y(36), 'GA: the true cheapest, every time', { class: 'note', fill: C.ga });
      txt(svg, l + 10, Y(48), `greedy: +${Math.round(Math.min(...g))}% to +${Math.round(Math.max(...g))}%`, { class: 'note', fill: C.gr });
    }
  });
}

/* ---------- conclusion: case-study bars ---------- */
{
  const svg = document.getElementById('caseBars');
  const c = bench.campus;
  const groups = [
    { title: 'Whole campus · 54 buildings', x: 0, rows: [['GA', c.ttu_full.genetic.cost.mean, C.ga], ['Greedy', c.ttu_full.greedy.cost.mean, C.gr]], note: 'greedy: about $64,000 (16%) more' },
    { title: '7-building quad', x: 880, rows: [['Brute force', c.ttu_quad7.brute_force.cost.mean, C.bf], ['GA', c.ttu_quad7.genetic.cost.mean, C.ga], ['Greedy', c.ttu_quad7.greedy.cost.mean, C.gr]], note: 'greedy: 27% more' },
  ];
  for (const g of groups) {
    const max = Math.max(...g.rows.map((r) => r[1]));
    txt(svg, g.x, 30, g.title, { class: 'ptitle' });
    g.rows.forEach(([name, v, col], i) => {
      const y = 52 + i * 50, w = (v / max) * 440;
      txt(svg, g.x, y + 28, name, { class: 'bar-l' });
      el('rect', { x: g.x + 150, y: y + 6, width: w, height: 32, fill: col }, svg);
      txt(svg, g.x + 160 + w, y + 31, money(v), { class: 'bar-v', fill: col });
    });
    txt(svg, g.x + 150, 52 + g.rows.length * 50 + 24, g.note, { class: 'bar-n' });
  }
}

if (CAPTURE) scrollTo(0, 0);
