// Results charts and summary table, drawn from site/public/data/benchmark.json
// (written by scripts/benchmark.py). Nothing here is hard-coded data.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, parent) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  parent?.appendChild(e);
  return e;
};
const reduced = new URLSearchParams(location.search).has('capture') || matchMedia('(prefers-reduced-motion: reduce)').matches;

export const ALGOS = [
  { key: 'brute_force', label: 'Brute force', cls: 'bf' },
  { key: 'genetic', label: 'Genetic', cls: 'ga' },
  { key: 'greedy', label: 'Greedy', cls: 'gr' },
];

// ms -> everyday words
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

const TIME_TICKS = [
  [0.001, '1 µs'], [0.01, '10 µs'], [0.1, '0.1 ms'], [1, '1 ms'], [10, '10 ms'], [100, '0.1 sec'], [1000, '1 sec'], [60000, '1 min'], [3.6e6, '1 hour'],
  [8.64e7, '1 day'], [2.592e9, '1 month'], [3.1536e10, '1 year'],
];
const linksFor = (n) => (n * (n - 1)) / 2;

// Brute force beyond the measured sizes: time grows with the number of subsets
// it must check (2^links), so scale the last measured mean by that ratio.
function projectBrute(small) {
  const sizes = Object.keys(small).map(Number).filter((n) => small[n].brute_force).sort((a, b) => a - b);
  const last = sizes[sizes.length - 1];
  const base = small[last].brute_force.time_ms.mean;
  return [last + 1, last + 2].map((n) => ({ n, ms: base * 2 ** (linksFor(n) - linksFor(last)), projected: true }));
}

function tip(node, text) { el('title', {}, node).textContent = text; }

export function runtimeChart(svg, data) {
  const W = 640, H = 380, m = { l: 64, r: 104, t: 18, b: 46 };
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const proj = projectBrute(data.small);
  const xs = [...new Set([...Object.keys(data.small), ...proj.map((p) => p.n), ...Object.keys(data.large)].map(Number))].sort((a, b) => a - b);
  const x = (n) => m.l + (xs.indexOf(n) / (xs.length - 1)) * (W - m.l - m.r);
  const all = [];
  for (const suite of ['small', 'large']) for (const n in data[suite]) for (const a in data[suite][n]) all.push(data[suite][n][a].time_ms.min);
  proj.forEach((p) => all.push(p.ms));
  const lo = Math.log10(Math.min(...all)) - 0.3, hi = Math.log10(Math.max(...all)) + 0.3;
  const y = (ms) => m.t + (1 - (Math.log10(ms) - lo) / (hi - lo)) * (H - m.t - m.b);

  const grid = el('g', { class: 'ch-grid' }, svg);
  TIME_TICKS.filter(([v]) => Math.log10(v) >= lo && Math.log10(v) <= hi).forEach(([v, lab]) => {
    el('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v) }, grid);
    el('text', { x: m.l - 10, y: y(v), class: 'ch-ytick' }, grid).textContent = lab;
  });
  xs.forEach((n) => { el('text', { x: x(n), y: H - m.b + 22, class: 'ch-xtick' }, grid).textContent = n; });
  el('text', { x: (m.l + W - m.r) / 2, y: H - 6, class: 'ch-axis' }, grid).textContent = 'number of buildings (sites)';
  // projected zone
  el('rect', { x: x(proj[0].n) - 14, y: m.t, width: x(proj[1].n) - x(proj[0].n) + 28, height: H - m.t - m.b, class: 'ch-proj-zone' }, svg);
  el('text', { x: (x(proj[0].n) + x(proj[1].n)) / 2, y: H - m.b - 8, class: 'ch-note mid' }, svg).textContent = 'projected';

  const series = [];
  for (const a of ALGOS) {
    const pts = xs.map((n) => {
      const r = (data.small[n] || data.large[n] || {})[a.key];
      return r && { n, ms: r.time_ms.mean, min: r.time_ms.min, max: r.time_ms.max };
    }).filter(Boolean);
    const g = el('g', { class: `ch-series ${a.cls}` }, svg);
    // min-max band
    const band = [...pts.map((p) => `${x(p.n)},${y(p.max)}`), ...pts.slice().reverse().map((p) => `${x(p.n)},${y(p.min)}`)].join(' ');
    el('polygon', { points: band, class: 'ch-band' }, g);
    const line = el('polyline', { points: pts.map((p) => `${x(p.n)},${y(p.ms)}`).join(' '), class: 'ch-line' }, g);
    series.push(line);
    let tail = pts[pts.length - 1];
    if (a.key === 'brute_force') {
      const pl = el('polyline', { points: [tail, ...proj].map((p) => `${x(p.n)},${y(p.ms)}`).join(' '), class: 'ch-line dashed' }, g);
      series.push(pl);
      proj.forEach((p) => { const c = el('circle', { cx: x(p.n), cy: y(p.ms), r: 5, class: 'ch-dot hollow' }, g); tip(c, `Brute force, ${p.n} sites: about ${fmtTime(p.ms)} (projected)`); });
      tail = proj[proj.length - 1];
    }
    pts.forEach((p) => { const c = el('circle', { cx: x(p.n), cy: y(p.ms), r: 5, class: 'ch-dot' }, g); tip(c, `${a.label}, ${p.n} sites: ${fmtTime(p.ms)} on average (fastest ${fmtTime(p.min)}, slowest ${fmtTime(p.max)})`); });
    el('text', { x: x(tail.n) + 10, y: y(tail.ms) + (a.key === 'brute_force' ? 4 : 0), class: 'ch-label' }, g).textContent = a.label;
  }
  // callouts on the brute-force story
  const b8 = data.small[Math.max(...Object.keys(data.small).map(Number))].brute_force.time_ms.mean;
  const n8 = Math.max(...Object.keys(data.small).map(Number));
  callout(svg, x(n8), y(b8), `${n8} sites: ${fmtTime(b8)}`, 'left');
  const p2 = proj[proj.length - 1];
  callout(svg, x(p2.n) + 10, y(p2.ms) + 22, `${p2.n} sites: ~${fmtTime(p2.ms)}`, 'right');
  return series;
}

function callout(svg, cx, cy, text, side) {
  const g = el('g', { class: 'ch-callout' }, svg);
  const dx = side === 'left' ? -14 : 0, dy = side === 'left' ? -4 : 0;
  el('text', { x: cx + dx, y: cy + dy, class: side === 'left' ? 'end' : 'start' }, g).textContent = text;
}

// rounded data-end, square baseline
const barPath = (x, y0, w, y1) => {
  const r = Math.min(4, Math.abs(y0 - y1), w / 2);
  if (y0 - y1 < 0.5) return `M${x},${y0}h${w}`;
  return `M${x},${y0}V${y1 + r}Q${x},${y1} ${x + r},${y1}H${x + w - r}Q${x + w},${y1} ${x + w},${y1 + r}V${y0}Z`;
};

export function gapChart(svg, data) {
  const W = 640, H = 380, m = { l: 48, r: 12, t: 46, b: 46 }, gutter = 34;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const panels = [
    { suite: 'small', title: 'vs. the true cheapest (brute force)', algos: ['genetic', 'greedy'] },
    { suite: 'large', title: 'vs. the floor nothing can beat (MST)', algos: ['genetic', 'greedy'] },
  ];
  const sizes = panels.map((p) => Object.keys(data[p.suite]).map(Number).sort((a, b) => a - b));
  const total = sizes[0].length + sizes[1].length;
  const plotW = W - m.l - m.r - gutter;
  let vmax = 0;
  panels.forEach((p) => { for (const n in data[p.suite]) for (const a of p.algos) { const s = data[p.suite][n][a]?.gap_pct; if (s) vmax = Math.max(vmax, s.mean + s.sd); } });
  vmax = Math.ceil(vmax / 10) * 10 || 10;
  const y = (v) => m.t + (1 - v / vmax) * (H - m.t - m.b);
  const grid = el('g', { class: 'ch-grid' }, svg);
  for (let v = 0; v <= vmax; v += vmax <= 40 ? 10 : 20) {
    el('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v) }, grid);
    el('text', { x: m.l - 8, y: y(v), class: 'ch-ytick' }, grid).textContent = v + '%';
  }
  el('text', { x: (m.l + W - m.r) / 2, y: H - 6, class: 'ch-axis' }, grid).textContent = 'number of buildings (sites)';
  const bars = [];
  let x0 = m.l;
  panels.forEach((p, pi) => {
    const pw = (plotW * sizes[pi].length) / total;
    el('text', { x: x0 + pw / 2, y: m.t - 22, class: 'ch-panel' }, svg).textContent = p.title;
    const slot = pw / sizes[pi].length, bw = Math.min(24, (slot - 12) / p.algos.length);
    sizes[pi].forEach((n, i) => {
      const cx = x0 + slot * (i + 0.5);
      el('text', { x: cx, y: H - m.b + 22, class: 'ch-xtick' }, grid).textContent = n;
      p.algos.forEach((a, k) => {
        const s = data[p.suite][n][a]?.gap_pct;
        if (!s) return;
        const bx = cx - (p.algos.length * bw + (p.algos.length - 1) * 2) / 2 + k * (bw + 2);
        const meta = ALGOS.find((o) => o.key === a);
        const g = el('g', { class: `ch-series ${meta.cls}` }, svg);
        const path = el('path', { d: barPath(bx, y(0), bw, y(s.mean)), class: 'ch-bar' }, g);
        el('line', { x1: bx + bw / 2, x2: bx + bw / 2, y1: y(Math.max(0, s.mean - s.sd)), y2: y(s.mean + s.sd), class: 'ch-whisker' }, g);
        tip(path, `${meta.label}, ${n} sites: ${pct(s.mean)} extra on average (spread ±${pct(s.sd)}; best ${pct(s.min)}, worst ${pct(s.max)})`);
        bars.push(path);
        if (i === sizes[pi].length - 1) el('text', { x: bx + bw / 2, y: y(s.mean + s.sd) - 8, class: 'ch-value' }, g).textContent = pct(s.mean, 0);
      });
    });
    if (pi === 0) {
      const allZero = sizes[0].every((n) => data.small[n].genetic?.gap_pct.max === 0);
      if (allZero) el('text', { x: x0 + pw / 2, y: y(vmax * 0.55), class: 'ch-note-strong' }, svg).textContent = 'Genetic: 0% every time';
      if (allZero) el('text', { x: x0 + pw / 2, y: y(vmax * 0.55) + 16, class: 'ch-note mid' }, svg).textContent = `(found the true cheapest in all ${sizes[0].reduce((t, n) => t + data.small[n].genetic.gap_pct.count, 0)})`;
    }
    x0 += pw + gutter;
    if (pi === 0) el('line', { x1: x0 - gutter / 2, x2: x0 - gutter / 2, y1: m.t - 10, y2: H - m.b, class: 'ch-divider' }, svg);
  });
  return bars;
}

export function summaryTable(table, data) {
  const rows = [];
  const cell = (s, f) => (s ? f(s) : '—');
  const timeCell = (s) => `${fmtTime(s.mean)}<small>${fmtTime(s.min)} – ${fmtTime(s.max)}</small>`;
  const gapCell = (s) => `${pct(s.mean)} <span class="pm">± ${pct(s.sd)}</span><small>best ${pct(s.min)} · worst ${pct(s.max)}</small>`;
  for (const suite of ['small', 'large']) {
    for (const n of Object.keys(data[suite]).map(Number).sort((a, b) => a - b)) {
      const r = data[suite][n];
      rows.push(`<tr class="${suite}"><th>${n}</th>
        <td>${cell(r.brute_force?.time_ms, timeCell)}</td><td>${cell(r.genetic?.time_ms, timeCell)}</td><td>${cell(r.greedy?.time_ms, timeCell)}</td>
        <td>${cell(r.genetic?.gap_pct, gapCell)}</td><td>${cell(r.greedy?.gap_pct, gapCell)}</td></tr>`);
    }
  }
  table.innerHTML = `<thead>
    <tr><th rowspan="2">Sites</th><th colspan="3">Time per network · average <small>(fastest – slowest)</small></th><th colspan="2">Extra cost · average ± spread</th></tr>
    <tr><th class="bf">Brute force</th><th class="ga">Genetic</th><th class="gr">Greedy</th><th class="ga">Genetic</th><th class="gr">Greedy</th></tr>
  </thead><tbody>${rows.join('')}</tbody>`;
}

export async function initCharts(base) {
  const data = await fetch(base + 'data/benchmark.json').then((r) => r.json());
  const rt = document.getElementById('chartRuntime');
  const gp = document.getElementById('chartGap');
  const lines = runtimeChart(rt, data);
  const bars = gapChart(gp, data);
  summaryTable(document.getElementById('statsTable'), data);
  document.querySelectorAll('[data-bench]').forEach((node) => {
    const v = node.dataset.bench.split('.').reduce((o, k) => o?.[k], data);
    if (v != null) node.textContent = node.dataset.fmt === 'time' ? fmtTime(v) : node.dataset.fmt === 'pct' ? pct(v) : v;
  });
  const proj = projectBrute(data.small);
  document.querySelectorAll('[data-bench-proj]').forEach((node) => {
    const p = proj.find((q) => q.n === +node.dataset.benchProj);
    if (p) node.textContent = `~${fmtTime(p.ms)} (projected)`;
  });
  if (reduced) return data;
  lines.forEach((l) => { const len = l.getTotalLength(); gsap.set(l, { strokeDasharray: l.classList.contains('dashed') ? '6 6' : len, strokeDashoffset: l.classList.contains('dashed') ? 0 : len }); });
  const tl = gsap.timeline({ paused: true });
  tl.to(lines.filter((l) => !l.classList.contains('dashed')), { strokeDashoffset: 0, duration: 1.4, ease: 'power2.inOut', stagger: 0.15 })
    .from(rt.querySelectorAll('.ch-dot, .ch-label, .ch-callout, .ch-band'), { opacity: 0, duration: 0.5, stagger: 0.01 }, '-=0.6')
    .from(lines.filter((l) => l.classList.contains('dashed')), { opacity: 0, duration: 0.6 }, '-=0.3')
    .from(bars, { scaleY: 0, transformOrigin: 'bottom', duration: 0.8, ease: 'power3.out', stagger: 0.03 }, 0.2)
    .from(gp.querySelectorAll('.ch-value, .ch-whisker'), { opacity: 0, duration: 0.4 }, '-=0.3');
  ScrollTrigger.create({ trigger: '#results', start: 'top 60%', onEnter: () => tl.play(), onEnterBack: () => tl.play() });
  window.__chartsTimeline = tl; // the PDF export jumps this to its end state
  return data;
}
