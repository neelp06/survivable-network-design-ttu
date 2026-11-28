// Hand-written SVG charts for the benchmark data. Pure functions -> SVG strings.
import bench from '../../public/data/benchmark.json';

export const SMALL = [5, 6, 7, 8];
export const LARGE = [10, 20, 30, 40, 50];
export const PROJ = { 9: 3.5 * 3600e3, 10: 75 * 86400e3 }; // projected brute force, ms

export function fmtTime(ms) {
  if (ms < 1) return `${+(ms * 1000).toPrecision(2)} µs`;
  if (ms < 1000) return `${+ms.toPrecision(2)} ms`;
  return `${+(ms / 1000).toPrecision(2)} s`;
}

export function series() {
  const t = (grp, n, a) => bench[grp][n][a].time_ms.mean;
  const g = (grp, n, a) => bench[grp][n][a].gap_pct.mean;
  return {
    bf: SMALL.map((n) => [n, t('small', n, 'brute_force')]),
    ga: [...SMALL.map((n) => [n, t('small', n, 'genetic')]), ...LARGE.map((n) => [n, t('large', n, 'genetic')])],
    gr: [...SMALL.map((n) => [n, t('small', n, 'greedy')]), ...LARGE.map((n) => [n, t('large', n, 'greedy')])],
    gapSmall: SMALL.map((n) => ({ n, ga: g('small', n, 'genetic'), gr: g('small', n, 'greedy') })),
    gapLarge: LARGE.map((n) => ({ n, ga: g('large', n, 'genetic'), gr: g('large', n, 'greedy') })),
  };
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

/* Runtime vs sites. Log time axis with human gridlines. */
export function runtimeChart(o) {
  const {
    w = 900, h = 600, c, ink = '#000', muted = '#555', grid = '#ccc', font = 'sans-serif', fs = 24,
    sw = 5, r = 9, projected = true, m = { l: 120, r: 150, t: 30, b: 80 }, labelFont = font, names = {},
    dash = '10 10', gridW = 1.5,
  } = o;
  const s = series();
  const xs = [5, 6, 7, 8, 9, 10, 20, 30, 40, 50];
  const pw = w - m.l - m.r, ph = h - m.t - m.b;
  const xi = (n) => m.l + (xs.indexOf(n) / (xs.length - 1)) * pw;
  const lo = -3.2, hi = projected ? 10.2 : 5.3;
  const y = (ms) => m.t + (1 - (Math.log10(ms) - lo) / (hi - lo)) * ph;
  const ticks = [[1e-3, '1 µs'], [1, '1 ms'], [1e3, '1 s'], [6e4, '1 min'], [3.6e6, '1 hour'], [8.64e7, '1 day'], [8.64e9, '100 days']]
    .filter(([v]) => Math.log10(v) <= hi);
  let out = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="${font}" font-size="${fs}" role="img" aria-label="Runtime versus number of sites">`;
  for (const [v, l] of ticks) {
    out += `<line x1="${m.l}" x2="${w - m.r + 20}" y1="${y(v)}" y2="${y(v)}" stroke="${grid}" stroke-width="${gridW}"/>`;
    out += `<text x="${m.l - 14}" y="${y(v) + fs * 0.35}" text-anchor="end" fill="${muted}">${l}</text>`;
  }
  // axis break between 10 and 20
  const bx = (xi(10) + xi(20)) / 2;
  out += `<g stroke="${muted}" stroke-width="3"><line x1="${bx - 10}" y1="${h - m.b + 14}" x2="${bx - 2}" y2="${h - m.b - 6}"/><line x1="${bx + 2}" y1="${h - m.b + 14}" x2="${bx + 10}" y2="${h - m.b - 6}"/></g>`;
  for (const n of xs) out += `<text x="${xi(n)}" y="${h - m.b + 38}" text-anchor="middle" fill="${muted}">${n}</text>`;
  out += `<text x="${m.l + pw / 2}" y="${h - 8}" text-anchor="middle" fill="${ink}" font-family="${labelFont}">number of sites</text>`;
  const line = (pts, col, d) => `<polyline fill="none" stroke="${col}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round" ${d ? `stroke-dasharray="${d}"` : ''} points="${pts.map(([n, v]) => `${xi(n)},${y(v)}`).join(' ')}"/>`;
  const dots = (pts, col, hollow) => pts.map(([n, v]) => `<circle cx="${xi(n)}" cy="${y(v)}" r="${r}" fill="${hollow ? o.bg || '#fff' : col}" stroke="${col}" stroke-width="${hollow ? 4 : 0}"/>`).join('');
  out += line(s.gr, c.gr) + line(s.ga, c.ga) + line(s.bf, c.bf);
  if (projected) {
    const p = [s.bf[3], [9, PROJ[9]], [10, PROJ[10]]];
    out += line(p, c.bf, dash) + dots(p.slice(1), c.bf, true);
    out += `<text x="${xi(9) - 18}" y="${y(PROJ[9]) + 6}" text-anchor="end" fill="${c.bfText || c.bf}" font-weight="700">≈3.5 h</text>`;
    out += `<text x="${xi(10) + 18}" y="${y(PROJ[10]) + 8}" fill="${c.bfText || c.bf}" font-weight="700">≈75 days (projected)</text>`;
  }
  out += dots(s.gr, c.gr) + dots(s.ga, c.ga) + dots(s.bf, c.bf);
  const b8 = s.bf[3];
  out += `<text x="${xi(8) - 18}" y="${y(b8[1]) - 16}" text-anchor="end" fill="${c.bfText || c.bf}" font-weight="700">${names.bf || 'Brute force'} · 49 s</text>`;
  const ga50 = s.ga.at(-1), gr50 = s.gr.at(-1);
  out += `<text x="${xi(50) + 18}" y="${y(ga50[1]) + 8}" fill="${c.gaText || c.ga}" font-weight="700">${names.ga || 'Genetic'}</text>`;
  out += `<text x="${xi(50) + 18}" y="${y(ga50[1]) + 8 + fs * 1.1}" fill="${muted}">${fmtTime(ga50[1])}</text>`;
  out += `<text x="${xi(50) + 18}" y="${y(gr50[1]) + 8}" fill="${c.grText || c.gr}" font-weight="700">${names.gr || 'Greedy'}</text>`;
  out += `<text x="${xi(50) + 18}" y="${y(gr50[1]) + 8 + fs * 1.1}" fill="${muted}">${fmtTime(gr50[1])}</text>`;
  return out + '</svg>';
}

/* Extra cost vs benchmark: grouped bars, two panels. */
export function costChart(o) {
  const {
    w = 900, h = 600, c, ink = '#000', muted = '#555', grid = '#ccc', font = 'sans-serif', fs = 24,
    m = { l: 90, r: 20, t: 70, b: 80 }, labelFont = font, valueFs = fs * 0.85, gridW = 1.5, barGap = 6, radius = 0,
    panelLabels = ['vs. true cheapest', 'vs. MST floor'], labelValues = true,
  } = o;
  const s = series();
  const pw = w - m.l - m.r, ph = h - m.t - m.b;
  const groups = [...s.gapSmall, null, ...s.gapLarge];
  const gw = pw / groups.length;
  const max = 60;
  const y = (v) => m.t + (1 - v / max) * ph;
  let out = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="${font}" font-size="${fs}" role="img" aria-label="Extra cost versus the benchmark">`;
  for (const v of [0, 20, 40, 60]) {
    out += `<line x1="${m.l}" x2="${w - m.r}" y1="${y(v)}" y2="${y(v)}" stroke="${v === 0 ? ink : grid}" stroke-width="${v === 0 ? gridW * 2 : gridW}"/>`;
    out += `<text x="${m.l - 12}" y="${y(v) + fs * 0.35}" text-anchor="end" fill="${muted}">+${v}%</text>`;
  }
  const bw = (gw - barGap * 3) / 2;
  groups.forEach((gp, i) => {
    if (!gp) return;
    const x0 = m.l + i * gw + barGap * 1.5;
    [['ga', gp.ga], ['gr', gp.gr]].forEach(([k, v], j) => {
      const x = x0 + j * (bw + barGap);
      const hh = Math.max(y(0) - y(v), v === 0 ? 0 : 2);
      if (v > 0) out += `<rect x="${x}" y="${y(0) - hh}" width="${bw}" height="${hh}" fill="${c[k]}" rx="${radius}"/>`;
      else out += `<rect x="${x}" y="${y(0) - 6}" width="${bw}" height="6" fill="${c[k]}"/>`;
      if (labelValues) out += `<text x="${x + bw / 2}" y="${y(v) - 10}" text-anchor="middle" font-size="${valueFs}" font-weight="700" fill="${c[k + 'Text'] || c[k]}">${Math.round(v)}</text>`;
    });
    out += `<text x="${m.l + i * gw + gw / 2}" y="${h - m.b + 36}" text-anchor="middle" fill="${muted}">${gp.n}</text>`;
  });
  const sepX = m.l + 4.5 * gw;
  out += `<line x1="${sepX}" x2="${sepX}" y1="${m.t - 50}" y2="${h - m.b + 10}" stroke="${muted}" stroke-width="2" stroke-dasharray="6 8"/>`;
  out += `<text x="${m.l + 2 * gw}" y="${m.t - 34}" text-anchor="middle" fill="${ink}" font-family="${labelFont}" font-weight="700">${esc(panelLabels[0])}</text>`;
  out += `<text x="${m.l + 7.5 * gw}" y="${m.t - 34}" text-anchor="middle" fill="${ink}" font-family="${labelFont}" font-weight="700">${esc(panelLabels[1])}</text>`;
  out += `<text x="${m.l + pw / 2}" y="${h - 8}" text-anchor="middle" fill="${ink}" font-family="${labelFont}">number of sites</text>`;
  return out + '</svg>';
}
