// Results charts, summary table and number bindings, all drawn from
// public/data/benchmark.json (written by scripts/benchmark.py). No hard-coded data.
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, parent) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  parent?.appendChild(e);
  return e;
};
const txt = (parent, x, y, s, attrs = {}) => { const t = el('text', { x, y, ...attrs }, parent); t.textContent = s; return t; };

export const ALGOS = { brute_force: { label: 'Brute force', c: 'var(--bf)' }, genetic: { label: 'Genetic', c: 'var(--ga)' }, greedy: { label: 'Greedy', c: 'var(--gr)' } };

export function fmtTime(ms) {
  if (ms < 1) return `${+(ms * 1000).toPrecision(2)} µs`;
  if (ms < 1000) return `${+ms.toPrecision(2)} ms`;
  const s = ms / 1000;
  if (s < 60) return `${+s.toPrecision(2)} s`;
  if (s < 3600) return `${+(s / 60).toPrecision(2)} min`;
  if (s < 86400) return `${+(s / 3600).toPrecision(2)} hours`;
  if (s < 86400 * 365) return `${Math.round(s / 86400)} days`;
  return `${+(s / 86400 / 365).toPrecision(2)} years`;
}
const pct = (x, d = 1) => `${x.toFixed(d)}%`;
const usd = (x) => '$' + Math.round(x).toLocaleString('en-US');
const sizes = (o) => Object.keys(o).map(Number).sort((a, b) => a - b);
const links = (n) => (n * (n - 1)) / 2;

// Brute force past the measured sizes: time grows with the number of subsets
// it must check (2^links), so scale the last measured mean by that ratio.
export function projectBrute(small) {
  const ns = sizes(small).filter((n) => small[n].brute_force);
  const last = ns[ns.length - 1], base = small[last].brute_force.time_ms.mean;
  return [last + 1, last + 2].map((n) => ({ n, ms: base * 2 ** (links(n) - links(last)) }));
}

// Runtime chart: returns one group per algorithm, in build order (greedy, GA, brute force).
export function runtimeChart(svg, data) {
  const L = 120, R = 700, T = 40, B = 540;
  const proj = projectBrute(data.small);
  const xs = [...new Set([...sizes(data.small), ...proj.map((p) => p.n), ...sizes(data.large)])].sort((a, b) => a - b);
  const X = (n) => L + (xs.indexOf(n) / (xs.length - 1)) * (R - L);
  const vals = [];
  for (const s of ['small', 'large']) for (const n in data[s]) for (const a in data[s][n]) vals.push(data[s][n][a].time_ms.mean);
  proj.forEach((p) => vals.push(p.ms));
  const lo = Math.floor(Math.log10(Math.min(...vals))), hi = Math.log10(Math.max(...vals)) + 0.2;
  const Y = (ms) => B - ((Math.log10(ms) - lo) / (hi - lo)) * (B - T);
  const ax = el('g', { class: 'ax' }, svg);
  const ticks = [[0.001, '1 µs'], [0.01, '10 µs'], [1, '1 ms'], [1000, '1 sec'], [60000, '1 min'], [3.6e6, '1 hour'], [8.64e7, '1 day'], [2.592e9, '1 month']];
  ticks.filter(([v]) => Math.log10(v) >= lo && Math.log10(v) <= hi).forEach(([v, s]) => {
    el('line', { x1: L, x2: R + 10, y1: Y(v), y2: Y(v) }, ax);
    txt(ax, L - 16, Y(v) + 8, s, { 'text-anchor': 'end' });
  });
  xs.forEach((n) => txt(ax, X(n), B + 46, n, { 'text-anchor': 'middle' }));
  txt(ax, (L + R) / 2, B + 92, 'number of buildings (sites)', { 'text-anchor': 'middle', class: 'ttl' });
  txt(ax, 0, 0, 'average time per network (log scale)', { 'text-anchor': 'middle', class: 'ttl ytl', transform: `translate(${L - 112},${(T + B) / 2}) rotate(-90)` });
  el('rect', { x: X(proj[0].n) - 20, y: T, width: X(proj[1].n) - X(proj[0].n) + 40, height: B - T, class: 'proj-zone' }, ax);
  txt(ax, (X(proj[0].n) + X(proj[1].n)) / 2, B - 14, 'projected', { 'text-anchor': 'middle', class: 'proj-label' });

  const groups = [];
  for (const a of ['greedy', 'genetic', 'brute_force']) {
    const g = el('g', { class: 'series', style: `--c:${ALGOS[a].c}` }, svg);
    const pts = xs.map((n) => (data.small[n] || data.large[n] || {})[a]).map((r, i) => r && [xs[i], r.time_ms.mean]).filter(Boolean);
    const path = (ps) => ps.map(([n, v], i) => `${i ? 'L' : 'M'}${X(n).toFixed(1)},${Y(v).toFixed(1)}`).join('');
    el('path', { class: 'ln draw', d: path(pts), pathLength: 1 }, g);
    pts.forEach(([n, v]) => { const c = el('circle', { cx: X(n), cy: Y(v), r: 8 }, g); el('title', {}, c).textContent = `${ALGOS[a].label}, ${n} sites: ${fmtTime(v)} on average`; });
    let end = pts[pts.length - 1];
    if (a === 'brute_force') {
      const pp = [end, ...proj.map((p) => [p.n, p.ms])];
      el('path', { class: 'ln proj', d: path(pp) }, g);
      proj.forEach((p) => el('circle', { cx: X(p.n), cy: Y(p.ms), r: 9, class: 'hollow' }, g));
      txt(g, X(end[0]) - 18, Y(end[1]) - 4, `${end[0]} sites: ${fmtTime(end[1])}`, { class: 'note', 'text-anchor': 'end' });
      const p2 = proj[proj.length - 1];
      txt(g, X(p2.n) + 18, Y(p2.ms) + 8, ALGOS[a].label, { class: 'lab' });
      txt(g, X(p2.n) + 18, Y(p2.ms) + 40, `${p2.n} sites: ~${fmtTime(p2.ms)}`, { class: 'note' });
    } else {
      txt(g, R + 26, Y(end[1]) + 8, ALGOS[a].label, { class: 'lab' });
      txt(g, R + 26, Y(end[1]) + 38, fmtTime(end[1]), { class: 'note' });
    }
    groups.push(g);
  }
  return groups;
}

// rounded data-end, square baseline
const barPath = (x, y0, w, y1) => {
  const r = Math.min(6, Math.abs(y0 - y1), w / 2);
  if (y0 - y1 < 0.5) return `M${x},${y0}h${w}`;
  return `M${x},${y0}V${y1 + r}Q${x},${y1} ${x + r},${y1}H${x + w - r}Q${x + w},${y1} ${x + w},${y1 + r}V${y0}Z`;
};

export function gapChart(svg, data) {
  const L = 90, R = 860, T = 90, B = 540, gutter = 50;
  const panels = [
    { suite: 'small', title: 'vs. the true cheapest', sub: '(brute force)' },
    { suite: 'large', title: 'vs. the floor nothing can beat', sub: '(minimum spanning tree)' },
  ];
  const ns = panels.map((p) => sizes(data[p.suite]));
  let vmax = 0;
  panels.forEach((p) => { for (const n in data[p.suite]) for (const a of ['genetic', 'greedy']) { const s = data[p.suite][n][a].gap_pct; vmax = Math.max(vmax, s.mean + s.sd); } });
  vmax = Math.ceil(vmax / 20) * 20;
  const Y = (v) => B - (v / vmax) * (B - T);
  const ax = el('g', { class: 'ax' }, svg);
  for (let v = 0; v <= vmax; v += 20) { el('line', { x1: L, x2: R, y1: Y(v), y2: Y(v), class: v ? '' : 'base' }, ax); txt(ax, L - 14, Y(v) + 8, v ? `+${v}%` : '0%', { 'text-anchor': 'end' }); }
  txt(ax, (L + R) / 2, B + 92, 'number of buildings (sites)', { 'text-anchor': 'middle', class: 'ttl' });
  txt(ax, 0, 0, 'extra cost (% above reference)', { 'text-anchor': 'middle', class: 'ttl ytl', transform: `translate(${L - 86},${(T + B) / 2}) rotate(-90)` });
  const total = ns[0].length + ns[1].length, plotW = R - L - gutter;
  const g = el('g', { class: 'bars' }, svg);
  let x0 = L;
  panels.forEach((p, pi) => {
    const pw = (plotW * ns[pi].length) / total, slot = pw / ns[pi].length, bw = Math.min(30, (slot - 14) / 2);
    txt(ax, x0 + pw / 2, 30, p.title, { 'text-anchor': 'middle', class: 'panel-title' });
    txt(ax, x0 + pw / 2, 60, p.sub, { 'text-anchor': 'middle', class: 'panel-sub' });
    ns[pi].forEach((n, i) => {
      const cx = x0 + slot * (i + 0.5);
      txt(ax, cx, B + 46, n, { 'text-anchor': 'middle' });
      ['genetic', 'greedy'].forEach((a, k) => {
        const s = data[p.suite][n][a].gap_pct, bx = cx - bw - 1 + k * (bw + 2);
        const sg = el('g', { style: `--c:${ALGOS[a].c}` }, g);
        const b = el('path', { d: barPath(bx, Y(0), bw, Y(s.mean)), class: 'bar' }, sg);
        el('title', {}, b).textContent = `${ALGOS[a].label}, ${n} sites: ${pct(s.mean)} extra (± ${pct(s.sd)}; best ${pct(s.min)}, worst ${pct(s.max)})`;
        if (s.sd > 0) el('line', { x1: bx + bw / 2, x2: bx + bw / 2, y1: Y(Math.max(0, s.mean - s.sd)), y2: Y(s.mean + s.sd), class: 'whisker' }, sg);
      });
    });
    if (pi === 0) {
      const hits = ns[0].reduce((t, n) => t + data.small[n].genetic.optimal_hits, 0), tot = ns[0].reduce((t, n) => t + data.small[n].genetic.gap_pct.count, 0);
      txt(g, x0 + pw / 2, Y(vmax * 0.62), `Genetic: 0%`, { class: 'lab', 'text-anchor': 'middle', fill: 'var(--ga)' });
      txt(g, x0 + pw / 2, Y(vmax * 0.62) + 34, `true cheapest in ${hits} of ${tot}`, { class: 'note', 'text-anchor': 'middle' });
      el('line', { x1: x0 + pw + gutter / 2, x2: x0 + pw + gutter / 2, y1: 10, y2: B, class: 'divider' }, ax);
    }
    x0 += pw + gutter;
  });
  // legend
  const lg = el('g', { class: 'legend' }, svg);
  [['genetic', 0], ['greedy', 1]].forEach(([a, k]) => {
    el('rect', { x: R - 250 + k * 140, y: T + 4, width: 22, height: 22, rx: 4, fill: ALGOS[a].c }, lg);
    txt(lg, R - 220 + k * 140, T + 23, ALGOS[a].label, {});
  });
}

export function summaryTable(table, data) {
  const cell = (s, f) => (s ? f(s) : '—');
  const tc = (s) => `${fmtTime(s.mean)}<small>${fmtTime(s.min)} – ${fmtTime(s.max)}</small>`;
  const gc = (s) => `${pct(s.mean)} <span class="pm">± ${pct(s.sd)}</span><small>best ${pct(s.min)} · worst ${pct(s.max)}</small>`;
  const rows = [];
  for (const suite of ['small', 'large']) for (const n of sizes(data[suite])) {
    const r = data[suite][n];
    rows.push(`<tr class="${suite}"><th>${n}</th><td>${cell(r.brute_force?.time_ms, tc)}</td><td>${cell(r.genetic?.time_ms, tc)}</td><td>${cell(r.greedy?.time_ms, tc)}</td><td>${cell(r.genetic?.gap_pct, gc)}</td><td>${cell(r.greedy?.gap_pct, gc)}</td></tr>`);
  }
  table.innerHTML = `<thead><tr><th rowspan="2">Sites</th><th colspan="3">Time per network · average <small>(fastest – slowest)</small></th><th colspan="2">Extra cost · average ± spread</th></tr>
    <tr><th class="bf">Brute force</th><th class="ga">Genetic</th><th class="gr">Greedy</th><th class="ga">Genetic</th><th class="gr">Greedy</th></tr></thead><tbody>${rows.join('')}</tbody>`;
}

// fill every [data-bench] / [data-bench-proj] / [data-bench-diff] from the data
export function bindNumbers(root, data) {
  root.querySelectorAll('[data-bench]').forEach((node) => {
    const v = node.dataset.bench.split('.').reduce((o, k) => o?.[k], data);
    if (v == null) return;
    const f = node.dataset.fmt;
    node.textContent = f === 'time' ? fmtTime(v) : f === 'pct' ? pct(v) : f === 'usd' ? usd(v) : v;
  });
  const proj = projectBrute(data.small);
  root.querySelectorAll('[data-bench-proj]').forEach((node) => {
    const p = proj.find((q) => q.n === +node.dataset.benchProj);
    if (p) node.textContent = `~${fmtTime(p.ms)} (projected)`;
  });
  const f = data.campus?.ttu_full;
  if (f) root.querySelectorAll('[data-bench-diff="full"]').forEach((node) => {
    node.textContent = '$' + (Math.round((f.greedy.cost.mean - f.genetic.cost.mean) / 1000)).toLocaleString('en-US') + ',000';
  });
}
