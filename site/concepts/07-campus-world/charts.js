// Hand-written SVG charts for the benchmark data (no chart library).
// Both charts share a categorical x axis: 5 6 7 8 | 10 20 30 40 50 sites,
// with a visible break between the small (exact) and large sizes.

export const SMALL = ['5', '6', '7', '8'];
export const LARGE = ['10', '20', '30', '40', '50'];
export const ALGOS = ['brute_force', 'genetic', 'greedy'];

export function seriesFrom(bench) {
  const rt = {}, gap = {};
  for (const a of ALGOS) {
    rt[a] = []; gap[a] = [];
    for (const n of SMALL) {
      const r = bench.small[n]?.[a];
      if (r) { rt[a].push([+n, r.time_ms.mean]); gap[a].push([+n, r.gap_pct.mean]); }
    }
    for (const n of LARGE) {
      const r = bench.large[n]?.[a];
      if (r) { rt[a].push([+n, r.time_ms.mean]); gap[a].push([+n, r.gap_pct.mean]); }
    }
  }
  return { rt, gap };
}

export function fmtTime(ms) {
  if (ms >= 1000) return (ms / 1000 >= 10 ? Math.round(ms / 1000) : (ms / 1000).toFixed(1)) + ' s';
  if (ms >= 1) return (ms >= 10 ? Math.round(ms) : ms.toFixed(1)) + ' ms';
  if (ms >= 0.1) return ms.toFixed(2) + ' ms';
  return Math.round(ms * 1000) + ' µs';
}

const el = (tag, attrs = {}, text) => {
  const a = Object.entries(attrs).map(([k, v]) => `${k}="${v}"`).join(' ');
  return text == null ? `<${tag} ${a}/>` : `<${tag} ${a}>${text}</${tag}>`;
};

// opts: { w, h, colors:{brute_force,genetic,greedy}, labels:{...}, font, ink, muted, grid, fs, pad, strokeW, dot }
function frame(o) {
  const pad = Object.assign({ l: 96, r: 150, t: 24, b: 70 }, o.pad || {});
  const iw = o.w - pad.l - pad.r, ih = o.h - pad.t - pad.b;
  const slots = [...SMALL, null, ...LARGE];
  const step = iw / (slots.length - 1);
  const X = (n) => pad.l + slots.indexOf(String(n)) * step;
  return { pad, iw, ih, X, step, slots };
}

function xAxis(o, f, out) {
  const { pad, ih, X, step } = f;
  const y0 = pad.t + ih;
  for (const n of [...SMALL, ...LARGE]) {
    out.push(el('text', { x: X(n), y: y0 + o.fs * 1.35, 'text-anchor': 'middle', fill: o.muted, 'font-size': o.fs, 'font-family': o.font }, n));
  }
  // axis break marker between 8 and 10
  const bx = X(8) + step;
  out.push(el('line', { x1: bx, x2: bx, y1: pad.t, y2: y0, stroke: o.grid, 'stroke-dasharray': '4 6', 'stroke-width': 2 }));
  out.push(el('text', { x: pad.l + f.iw / 2, y: y0 + o.fs * 2.75, 'text-anchor': 'middle', fill: o.muted, 'font-size': o.fs, 'font-family': o.font }, 'number of sites'));
}

function path(pts) { return pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' '); }

export function runtimeChart(bench, o) {
  const { rt } = seriesFrom(bench);
  const f = frame(o);
  const lo = -3, hi = 5; // 1 µs .. 100 s, in ms
  const Y = (ms) => f.pad.t + f.ih * (1 - (Math.log10(ms) - lo) / (hi - lo));
  const out = [];
  const ticks = [[0.001, '1 µs'], [0.1, '0.1 ms'], [10, '10 ms'], [1000, '1 s'], [100000, '100 s']];
  for (const [v, lab] of ticks) {
    out.push(el('line', { x1: f.pad.l, x2: f.pad.l + f.iw, y1: Y(v), y2: Y(v), stroke: o.grid, 'stroke-width': 1.5 }));
    out.push(el('text', { x: f.pad.l - 14, y: Y(v) + o.fs * 0.35, 'text-anchor': 'end', fill: o.muted, 'font-size': o.fs, 'font-family': o.font }, lab));
  }
  xAxis(o, f, out);
  const ends = [];
  for (const a of ALGOS) {
    const c = o.colors[a];
    const small = rt[a].filter(p => p[0] <= 8).map(p => [f.X(p[0]), Y(p[1])]);
    const large = rt[a].filter(p => p[0] >= 10).map(p => [f.X(p[0]), Y(p[1])]);
    for (const seg of [small, large]) if (seg.length) {
      out.push(el('path', { d: path(seg), fill: 'none', stroke: c, 'stroke-width': o.strokeW || 4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', class: 'ln ln-' + a }));
      for (const p of seg) out.push(el('circle', { cx: p[0], cy: p[1], r: o.dot || 6, fill: c, class: 'dt dt-' + a }));
    }
    const last = rt[a][rt[a].length - 1];
    ends.push({ a, x: f.X(last[0]), y: Y(last[1]), v: last[1] });
  }
  // direct labels at line ends
  for (const e of ends) {
    const dx = 16;
    const anchorY = e.y + o.fs * 0.35;
    out.push(el('text', { x: e.x + dx, y: anchorY, fill: o.colors[e.a], 'font-size': o.fs, 'font-weight': 700, 'font-family': o.font }, `${o.labels[e.a]}`));
    out.push(el('text', { x: e.x + dx, y: anchorY + o.fs * 1.15, fill: o.ink, 'font-size': o.fs * 0.9, 'font-family': o.font }, fmtTime(e.v)));
  }
  return `<svg class="chart" viewBox="0 0 ${o.w} ${o.h}" width="${o.w}" height="${o.h}" role="img" aria-label="Runtime versus number of sites, log scale">${out.join('')}</svg>`;
}

export function gapChart(bench, o) {
  const { gap } = seriesFrom(bench);
  const f = frame(o);
  const top = 60;
  const Y = (p) => f.pad.t + f.ih * (1 - p / top);
  const out = [];
  for (const v of [0, 20, 40, 60]) {
    out.push(el('line', { x1: f.pad.l, x2: f.pad.l + f.iw, y1: Y(v), y2: Y(v), stroke: o.grid, 'stroke-width': 1.5 }));
    out.push(el('text', { x: f.pad.l - 14, y: Y(v) + o.fs * 0.35, 'text-anchor': 'end', fill: o.muted, 'font-size': o.fs, 'font-family': o.font }, '+' + v + '%'));
  }
  xAxis(o, f, out);
  // region captions
  const midS = (f.X(5) + f.X(8)) / 2, midL = (f.X(10) + f.X(50)) / 2;
  out.push(el('text', { x: midS, y: f.pad.t + o.fs * 0.9, 'text-anchor': 'middle', fill: o.ink, 'font-size': o.fs * 0.9, 'font-weight': 600, 'font-family': o.font }, 'vs. true cheapest'));
  out.push(el('text', { x: midL, y: f.pad.t + o.fs * 0.9, 'text-anchor': 'middle', fill: o.ink, 'font-size': o.fs * 0.9, 'font-weight': 600, 'font-family': o.font }, 'vs. MST lower bound'));
  for (const a of ['greedy', 'genetic', 'brute_force']) {
    const c = o.colors[a];
    const small = gap[a].filter(p => p[0] <= 8).map(p => [f.X(p[0]), Y(p[1])]);
    const large = gap[a].filter(p => p[0] >= 10).map(p => [f.X(p[0]), Y(p[1])]);
    for (const seg of [small, large]) if (seg.length) {
      const dash = a === 'brute_force' ? { 'stroke-dasharray': '2 10' } : {};
      out.push(el('path', Object.assign({ d: path(seg), fill: 'none', stroke: c, 'stroke-width': (o.strokeW || 4) + (a === 'brute_force' ? 2 : 0), 'stroke-linejoin': 'round', 'stroke-linecap': 'round', class: 'ln ln-' + a }, dash)));
      if (a !== 'brute_force') for (const p of seg) out.push(el('circle', { cx: p[0], cy: p[1], r: o.dot || 6, fill: c, class: 'dt dt-' + a }));
    }
  }
  const gl = gap.greedy[gap.greedy.length - 1], ga = gap.genetic[gap.genetic.length - 1];
  out.push(el('text', { x: f.X(50) + 16, y: Y(gl[1]) + o.fs * 0.35, fill: o.colors.greedy, 'font-size': o.fs, 'font-weight': 700, 'font-family': o.font }, o.labels.greedy));
  out.push(el('text', { x: f.X(50) + 16, y: Y(ga[1]) + o.fs * 0.35, fill: o.colors.genetic, 'font-size': o.fs, 'font-weight': 700, 'font-family': o.font }, o.labels.genetic));
  out.push(el('text', { x: f.X(5) + 10, y: Y(0) - o.fs * 0.7, fill: o.ink, 'font-size': o.fs * 0.85, 'font-family': o.font }, 'brute force &amp; GA: 0%'));
  return `<svg class="chart" viewBox="0 0 ${o.w} ${o.h}" width="${o.w}" height="${o.h}" role="img" aria-label="Extra cost versus the benchmark">${out.join('')}</svg>`;
}
