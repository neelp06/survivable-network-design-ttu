// Minimal projector-sized line chart on a log y-axis with human time ticks.
// Each series is a <g class="series"> so the engine can build them in one per click.
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent?.appendChild(e); return e; };
const txt = (p, x, y, s, a = {}) => { const t = el('text', { x, y, ...a }, p); t.textContent = s; return t; };
const COLORS = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)'];
const TICKS = [[0.001, '1 µs'], [0.01, '10 µs'], [1, '1 ms'], [1000, '1 sec'], [60000, '1 min'], [3.6e6, '1 hour'], [8.64e7, '1 day']];

export function drawLineChart(svg, series) {
  const L = 120, R = 720, T = 30, B = 470;
  const all = Object.values(series).flatMap((s) => s.points);
  const xs = [...new Set(all.map(([x]) => x))].sort((a, b) => a - b);
  const X = (x) => L + (xs.indexOf(x) / Math.max(1, xs.length - 1)) * (R - L);
  const lo = Math.floor(Math.log10(Math.min(...all.map((p) => p[1])))), hi = Math.log10(Math.max(...all.map((p) => p[1]))) + 0.2;
  const Y = (v) => B - ((Math.log10(v) - lo) / (hi - lo)) * (B - T);
  const ax = el('g', { class: 'ax' }, svg);
  TICKS.filter(([v]) => Math.log10(v) >= lo && Math.log10(v) <= hi).forEach(([v, s]) => {
    el('line', { x1: L, x2: R, y1: Y(v), y2: Y(v) }, ax); txt(ax, L - 14, Y(v) + 8, s, { 'text-anchor': 'end' });
  });
  xs.forEach((x) => txt(ax, X(x), B + 44, x, { 'text-anchor': 'middle' }));
  return Object.values(series).map((s, k) => {
    const g = el('g', { class: 'series', style: `--c:${COLORS[k % COLORS.length]}` }, svg);
    el('path', { class: 'ln', d: s.points.map(([x, v], i) => `${i ? 'L' : 'M'}${X(x)},${Y(v)}`).join(''), pathLength: 1 }, g);
    s.points.forEach(([x, v]) => el('circle', { cx: X(x), cy: Y(v), r: 8 }, g));
    const [lx, lv] = s.points[s.points.length - 1];
    txt(g, X(lx) + 22, Y(lv) + 9, s.label, { class: 'lab' });
    return g;
  });
}
