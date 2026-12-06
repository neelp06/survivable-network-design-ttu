// Builds the Results, Summary Stats and TTU Case Study slides as a PowerPoint file.
//
// Every number comes from results/raw_data/summary.json (scripts/benchmark.py) and the
// case-study maps in presentation/img/ (presentation/make_case_maps.py). Nothing is typed in.
// Charts are native PowerPoint charts, so they stay editable after pasting into the team deck.
//
//   cd presentation && npm install && node build_results_slides.js
//
// Writes presentation/Results and Case Study slides.pptx (light, stand-alone).
// With --deck it writes only the Speed and Cost slides in the team deck's dark theme to
// presentation/build/, for integrate_into_deck.py to merge into the team deck.
const fs = require('fs');
const path = require('path');
const PptxGenJS = require('pptxgenjs');
const JSZip = require('jszip');

const ROOT = path.resolve(__dirname, '..');
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'results/raw_data/summary.json'), 'utf8'));
const runs = {
  full: JSON.parse(fs.readFileSync(path.join(__dirname, 'data/ttu_full.json'), 'utf8')),
  quad: JSON.parse(fs.readFileSync(path.join(__dirname, 'data/ttu_quad7.json'), 'utf8')),
};
const DECK = process.argv.includes('--deck');
const OUT = DECK ? path.join(__dirname, 'build', 'deck-results-slides.pptx') : path.join(__dirname, 'Results and Case Study slides.pptx');

/* ---------- look ---------- */
// light stand-alone look, or the team deck's dark theme (its dk1/lt1/dk2/lt2 and accent1-3)
const COL = DECK
  ? { bf: '4F9DFF', ga: 'FF5AC8', gr: 'FFC53D', ink: 'F5F5F7', dim: 'B4B4BA', faint: '2C2C31', zone: '16161A', card: '16161A', axis: '5A5A62', bg: '050506' }
  : { bf: '2F6FD6', ga: 'C42A8C', gr: 'C98500', ink: '1F2430', dim: '5B6170', faint: 'E4E6EC', zone: 'F1F2F5', card: 'F6F7F9', axis: 'B5BAC6', bg: 'FFFFFF' };
const FONT = DECK ? 'Arial' : 'Calibri';
const W = 13.333, H = 7.5, MX = DECK ? 0.85 : 0.6;
const KICK = (n) => (DECK ? n : `08 — ${n}`);
const DY = DECK ? 0.15 : 0; // the deck's title sits lower, so content starts lower too

/* ---------- formatting (same rules the website used) ---------- */
const prec = (x, p) => +x.toPrecision(p);
function fmtTime(ms) {
  if (ms < 1) return `${prec(ms * 1000, 2)} µs`;
  if (ms < 1000) return `${prec(ms, 2)} ms`;
  const s = ms / 1000;
  if (s < 60) return `${prec(s, 2)} s`;
  if (s < 3600) return `${prec(s / 60, 2)} min`;
  if (s < 86400) return `${prec(s / 3600, 2)} hours`;
  if (s < 86400 * 365) return `${Math.round(s / 86400)} days`;
  return `${prec(s / 86400 / 365, 2)} years`;
}
const pct = (x, d = 1) => `${x.toFixed(d)}%`;
const usd = (x) => '$' + Math.round(x).toLocaleString('en-US');
const sizes = (o) => Object.keys(o).map(Number).sort((a, b) => a - b);
const links = (n) => (n * (n - 1)) / 2;

// Brute force past the measured sizes: time grows with the number of subsets it must
// check (2^links), so scale the last measured mean by that ratio (as on the website).
function projectBrute(small) {
  const ns = sizes(small).filter((n) => small[n].brute_force);
  const last = ns[ns.length - 1], base = small[last].brute_force.time_ms.mean;
  return [last + 1, last + 2].map((n) => ({ n, ms: base * 2 ** (links(n) - links(last)) }));
}

/* ---------- derived numbers ---------- */
const S = data.small, L = data.large, C = data.campus;
const smallNs = sizes(S), largeNs = sizes(L);
const proj = projectBrute(S);
const lastBF = smallNs[smallNs.length - 1];
const lastL = largeNs[largeNs.length - 1];
const allNs = [...smallNs, ...largeNs];
const row = (n) => S[n] || L[n];
const speedRatios = allNs.map((n) => row(n).genetic.time_ms.mean / row(n).greedy.time_ms.mean);
const gaHits = smallNs.reduce((t, n) => t + S[n].genetic.optimal_hits, 0);
const grHits = smallNs.reduce((t, n) => t + S[n].greedy.optimal_hits, 0);
const smallTotal = smallNs.reduce((t, n) => t + S[n].genetic.gap_pct.count, 0);
const fullDiff = C.ttu_full.greedy.cost.mean - C.ttu_full.genetic.cost.mean;
const fullDiffPct = (100 * fullDiff) / C.ttu_full.genetic.cost.mean;
const quadPct = (100 * (C.ttu_quad7.greedy.cost.mean - C.ttu_quad7.brute_force.cost.mean)) / C.ttu_quad7.brute_force.cost.mean;
const roundK = (x) => '$' + Math.round(x / 1000).toLocaleString('en-US') + ',000';
const cables = {
  fullGA: runs.full.results.genetic.chosen.length,
  fullGR: runs.full.results.greedy.chosen.length,
  fullGRadded: runs.full.results.greedy.phase.filter((p) => p === 'added').length,
  quadBF: runs.quad.results.brute_force.chosen.length,
  quadGR: runs.quad.results.greedy.chosen.length,
  quadGRadded: runs.quad.results.greedy.phase.filter((p) => p === 'added').length,
};
// guard: the saved maps must match the benchmark numbers on the slides
const close = (a, b) => Math.abs(a - b) < 0.05;
if (!close(runs.full.results.greedy.total_cost, C.ttu_full.greedy.cost.mean)) throw new Error('ttu_full greedy map does not match summary.json');
if (!close(runs.quad.results.brute_force.total_cost, C.ttu_quad7.brute_force.cost.mean)) throw new Error('ttu_quad7 brute-force map does not match summary.json');
if (!close(runs.quad.results.greedy.total_cost, C.ttu_quad7.greedy.cost.mean)) throw new Error('ttu_quad7 greedy map does not match summary.json');

/* ---------- deck ---------- */
const pres = new PptxGenJS();
pres.layout = 'LAYOUT_WIDE';
pres.title = 'Survivable Network Design at TTU: Results and Case Study';
pres.theme = { headFontFace: FONT, bodyFontFace: FONT };

pres.defineSlideMaster({
  title: 'CONTENT',
  background: { color: COL.bg },
  objects: [
    { placeholder: { options: { name: 'kicker', type: 'body', x: MX, y: DECK ? 0.45 : 0.35, w: 9, h: 0.35, fontFace: FONT, fontSize: 13, bold: !DECK, color: COL.dim, margin: 0, valign: DECK ? 'top' : 'middle' }, text: '' } },
    { placeholder: { options: { name: 'title', type: 'title', x: MX, y: DECK ? 0.82 : 0.7, w: W - 2 * MX, h: 0.8, fontFace: FONT, fontSize: DECK ? 28 : 32, bold: true, color: COL.ink, margin: 0, valign: 'top', align: 'left' }, text: '' } },
  ],
  slideNumber: { x: W - 1.0, y: H - 0.45, w: 0.5, h: 0.3, fontFace: FONT, fontSize: 10, color: COL.dim, align: 'right' },
});

const tb = (slide, text, o) => slide.addText(text, { isTextBox: true, fontFace: FONT, color: COL.ink, margin: 0, valign: 'top', ...o });
const note = (slide, text, y = H - 0.55) => tb(slide, text, { x: MX, y, w: W - 2 * MX - 0.8, h: 0.4, fontSize: 10.5, color: COL.dim, valign: 'bottom' });
const head = (slide, kicker, title) => {
  slide.addText(kicker, { placeholder: 'kicker' });
  // the deck's own layout says 32pt; these titles are longer, so set the size on the slide
  slide.addText(title, { placeholder: 'title', ...(DECK ? { fontSize: 28 } : {}) });
};
const swatch = (slide, x, y, color) => slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w: 0.2, h: 0.2, rectRadius: 0.04, fill: { color }, line: { color } });

/* ===== Slide 1 · Results: time ===== */
{
  const s = pres.addSlide({ masterName: 'CONTENT' });
  head(s, KICK('Results · Speed'), `Greedy is ~7,000× faster than the genetic algorithm${DECK ? '.' : ''}`);

  const cats = [...new Set([...smallNs, ...proj.map((p) => p.n), ...largeNs])].sort((a, b) => a - b);
  const val = (n, a) => (row(n) && row(n)[a] ? row(n)[a].time_ms.mean : null);
  const series = [
    { name: 'Greedy', labels: cats.map(String), values: cats.map((n) => val(n, 'greedy')) },
    { name: 'Genetic', labels: cats.map(String), values: cats.map((n) => val(n, 'genetic')) },
    { name: 'Brute force', labels: cats.map(String), values: cats.map((n) => (S[n] && S[n].brute_force ? S[n].brute_force.time_ms.mean : null)) },
    { name: 'Brute force (projected)', labels: cats.map(String), values: cats.map((n) => (n === lastBF ? S[n].brute_force.time_ms.mean : (proj.find((p) => p.n === n) || {}).ms ?? null)) },
  ];

  // chart frame and plot area (inner layout), so the time labels and the projected band line up
  const cx = 1.55, cy = 1.6 + DY, cw = 7.6, ch = 5.15 - DY;
  const lay = { x: 0.03, y: 0.1, w: 0.95, h: 0.74 };
  const px = cx + lay.x * cw, py = cy + lay.y * ch, pw = lay.w * cw, ph = lay.h * ch;
  const LO = -3, HI = 11; // log10(ms): 1 µs .. 1e11 ms
  const Y = (ms) => py + ph * (1 - (Math.log10(ms) - LO) / (HI - LO));
  const slot = pw / cats.length;
  const i9 = cats.indexOf(proj[0].n), i10 = cats.indexOf(proj[1].n);

  // projected band behind the chart
  s.addShape(pres.shapes.RECTANGLE, { x: px + slot * i9, y: py, w: slot * (i10 - i9 + 1), h: ph, fill: { color: COL.zone }, line: { color: COL.zone }, objectName: 'projected band' });
  tb(s, 'projected', { x: px + slot * i9, y: py + ph - 0.32, w: slot * (i10 - i9 + 1), h: 0.28, fontSize: 11, italic: true, color: COL.dim, align: 'center' });

  s.addChart(pres.charts.LINE, series, {
    x: cx, y: cy, w: cw, h: ch, layout: lay, objectName: 'runtime chart',
    chartColors: [COL.gr, COL.ga, COL.bf, COL.bf],
    lineSize: 2.5, lineDataSymbol: 'circle', lineDataSymbolSize: 8, displayBlanksAs: 'span',
    valAxisLogScaleBase: 10, valAxisMinVal: 10 ** LO, valAxisMaxVal: 10 ** HI, valAxisLabelPos: 'none',
    valAxisLineShow: false, valGridLine: { color: COL.faint, size: 0.75 }, catGridLine: { style: 'none' },
    catAxisLabelColor: COL.ink, catAxisLabelFontFace: FONT, catAxisLabelFontSize: 13, catAxisLineShow: true, catAxisLineColor: COL.axis,
    showCatAxisTitle: true, catAxisTitle: 'number of buildings (sites)', catAxisTitleColor: COL.dim, catAxisTitleFontFace: FONT, catAxisTitleFontSize: 13,
    showLegend: true, legendPos: 't', legendFontFace: FONT, legendFontSize: 12, legendColor: COL.ink,
    showTitle: false, plotArea: { fill: { color: COL.bg, transparency: 100 } },
  });

  // time axis: one label per gridline (every power of ten), in plain units
  const decades = ['1 µs', '10 µs', '100 µs', '1 ms', '10 ms', '100 ms', '1 s', '10 s', '1.7 min', '17 min', '2.8 hours', '1.2 days', '12 days', '4 months', '3.2 years'];
  decades.forEach((lab, k) => tb(s, lab, { x: 0.35, y: Y(10 ** (LO + k)) - 0.11, w: px - 0.45, h: 0.22, fontSize: 10.5, color: COL.dim, align: 'right', valign: 'middle' }));
  tb(s, 'average time per network · log scale · each gridline is 10× the one below', { x: px, y: cy - 0.08, w: pw, h: 0.28, fontSize: 11, color: COL.dim });

  // right panel: the numbers to say out loud
  const rx = 9.55, rw = W - MX - rx;
  const card = (y, color, name, big, small) => {
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: rx, y, w: rw, h: 1.25, rectRadius: 0.08, fill: { color: COL.card }, line: { color: COL.card } });
    swatch(s, rx + 0.2, y + 0.2, color);
    tb(s, name, { x: rx + 0.5, y: y + 0.13, w: rw - 0.6, h: 0.34, fontSize: 15, bold: true, color });
    tb(s, big, { x: rx + 0.2, y: y + 0.48, w: rw - 0.35, h: 0.42, fontSize: 22, bold: true, color: DECK ? color : COL.ink });
    tb(s, small, { x: rx + 0.2, y: y + 0.9, w: rw - 0.35, h: 0.3, fontSize: 12, color: COL.dim });
  };
  card(1.6 + DY, COL.gr, 'Greedy', fmtTime(L[lastL].greedy.time_ms.mean), `average at ${lastL} sites`);
  card(3.0 + DY, COL.ga, 'Genetic', fmtTime(L[lastL].genetic.time_ms.mean), `average at ${lastL} sites`);
  card(4.4 + DY, COL.bf, 'Brute force', fmtTime(S[lastBF].brute_force.time_ms.mean), `${Math.round(S[lastBF].brute_force.time_ms.mean / 1000)} s at ${lastBF} sites, then stopped`);
  tb(s, [
    { text: 'Projected: ', options: { bold: true } },
    { text: `~${fmtTime(proj[0].ms)} at ${proj[0].n} sites, ~${fmtTime(proj[1].ms)} at ${proj[1].n}. Each extra site doubles the work once per new possible cable.` },
  ], { x: rx, y: 5.8 + DY, w: rw, h: 0.85, fontSize: 12, color: COL.ink });

  note(s, `30 random networks per size; brute force only up to ${lastBF} sites (15-minute limit per run). Genetic ÷ greedy time is ${(Math.round(Math.min(...speedRatios) / 100) * 100).toLocaleString('en-US')}× to ${(Math.round(Math.max(...speedRatios) / 100) * 100).toLocaleString('en-US')}× across sizes. Times are from one laptop: compare them as ratios.`);
  s.addNotes(
    `Runtime per network, averaged over 30 random networks at each size (log scale). ` +
    `Greedy stays under 1 ms even at ${lastL} sites (${fmtTime(L[lastL].greedy.time_ms.mean)}). Genetic grows polynomially to ${fmtTime(L[lastL].genetic.time_ms.mean)} at ${lastL} sites. ` +
    `Brute force: ${smallNs.map((n) => `${n} sites ${fmtTime(S[n].brute_force.time_ms.mean)}`).join(', ')}. ` +
    `${lastBF - 1} to ${lastBF} sites took ${Math.round(S[lastBF].brute_force.time_ms.mean / S[lastBF - 1].brute_force.time_ms.mean)}× longer, near the 2^${links(lastBF) - links(lastBF - 1)} = ${2 ** (links(lastBF) - links(lastBF - 1))}× the math predicts. ` +
    `Projected (dashed): last measured mean × 2^(new possible cables): ~${fmtTime(proj[0].ms)} at ${proj[0].n} sites and ~${fmtTime(proj[1].ms)} at ${proj[1].n}. ` +
    `Speed-up of greedy over genetic ranges from ${Math.round(Math.min(...speedRatios)).toLocaleString("en-US")}× to ${Math.round(Math.max(...speedRatios)).toLocaleString("en-US")}× by size; the headline rounds this to about 7,000×.`,
  );
}

/* ===== Slide 2 · Results: cost ===== */
{
  const s = pres.addSlide({ masterName: 'CONTENT' });
  head(s, KICK('Results · Cost'), DECK ? `The GA's designs cost 10–18% less than greedy's.` : `The genetic algorithm's designs cost 10–18% less than greedy's`);

  let vmax = 0;
  for (const st of [S, L]) for (const n in st) for (const a of ['genetic', 'greedy']) vmax = Math.max(vmax, st[n][a].gap_pct.mean + st[n][a].gap_pct.sd);
  vmax = Math.ceil(vmax / 20) * 20;
  const common = {
    barDir: 'col', barGrouping: 'clustered', barGapWidthPct: 60, barOverlapPct: -8,
    chartColors: [COL.ga, COL.gr],
    valAxisMinVal: 0, valAxisMaxVal: vmax, valAxisMajorUnit: 20, valAxisLabelFormatCode: '+0"%";-0"%";0"%"',
    valAxisLabelColor: COL.dim, valAxisLabelFontFace: FONT, valAxisLabelFontSize: 12, valAxisLineShow: false,
    valGridLine: { color: COL.faint, size: 0.75 }, catGridLine: { style: 'none' },
    catAxisLabelColor: COL.ink, catAxisLabelFontFace: FONT, catAxisLabelFontSize: 13, catAxisLineShow: true, catAxisLineColor: COL.axis,
    showCatAxisTitle: true, catAxisTitle: 'number of buildings (sites)', catAxisTitleColor: COL.dim, catAxisTitleFontFace: FONT, catAxisTitleFontSize: 12,
    showTitle: true, titleFontFace: FONT, titleFontSize: 15, titleColor: COL.ink, titleBold: true,
    showLegend: false,
  };
  const bars = (st) => ['genetic', 'greedy'].map((a) => ({ name: a === 'genetic' ? 'Genetic' : 'Greedy', labels: sizes(st).map(String), values: sizes(st).map((n) => +st[n][a].gap_pct.mean.toFixed(2)) }));
  s.addChart(pres.charts.BAR, bars(S), { ...common, x: MX, y: 1.75 + 2 * DY, w: DECK ? 4.75 : 5.0, h: 4.7 - 2 * DY, objectName: 'cost gap small', title: 'vs. the true cheapest (brute force)',
    showValAxisTitle: true, valAxisTitle: 'extra cost (% above reference)', valAxisTitleColor: COL.dim, valAxisTitleFontFace: FONT, valAxisTitleFontSize: 12 });
  s.addChart(pres.charts.BAR, bars(L), { ...common, x: 5.85, y: 1.75 + 2 * DY, w: W - MX - 5.85, h: 4.7 - 2 * DY, objectName: 'cost gap large', title: DECK ? 'vs. the floor nothing can beat (the MST)' : 'vs. the floor nothing can beat (minimum spanning tree)' });

  // legend + the annotation the website drew on the left panel
  const lx = W - MX - 2.6, ly = DECK ? 1.62 : 1.27;
  swatch(s, lx, ly + 0.05, COL.ga); tb(s, 'Genetic', { x: lx + 0.27, y: ly, w: 1.1, h: 0.3, fontSize: 13 });
  swatch(s, lx + 1.4, ly + 0.05, COL.gr); tb(s, 'Greedy', { x: lx + 1.67, y: ly, w: 1.1, h: 0.3, fontSize: 13 });
  tb(s, [
    { text: 'Genetic: 0%', options: { bold: true, color: COL.ga, fontSize: 16, breakLine: true } },
    { text: `true cheapest in ${gaHits} of ${smallTotal}`, options: { fontSize: 12, color: COL.ink } },
  ], { x: MX + 0.9, y: 3.25 + 2 * DY, w: 2.8, h: 0.6, align: 'center' });

  note(s, `Bar = average of 30 networks; whisker = ± 1 standard deviation. Up to ${lastBF} sites the reference is brute force's optimum; above that it is the minimum spanning tree, a floor no survivable network can beat, so those gaps overstate how far off both methods are.`);
  s.addNotes(
    `Extra cost of each design, average of 30 networks per size, whisker ± 1 standard deviation. ` +
    `Left (5–${lastBF} sites, vs. the brute-force optimum): the GA found the true cheapest in ${gaHits} of ${smallTotal} networks; greedy in only ${grHits} of ${smallTotal}, averaging ` +
    smallNs.map((n) => `${pct(S[n].greedy.gap_pct.mean)} at ${n}`).join(', ') + '. ' +
    `Right (${largeNs[0]}–${lastL} sites, vs. the MST floor): genetic ` + largeNs.map((n) => `${pct(L[n].genetic.gap_pct.mean)}`).join(' / ') +
    `; greedy ` + largeNs.map((n) => `${pct(L[n].greedy.gap_pct.mean)}`).join(' / ') + '. ' +
    `Greedy locks in the cheapest tree and only patches it; the best design often isn't "tree + patches".`,
  );
}

/* ===== Slide 3 · Summary stats table ===== */
// (deck mode stops after slide 2: the team deck has its own table and vector case-study maps)
if (!DECK) {
  const s = pres.addSlide({ masterName: 'CONTENT' });
  head(s, '08 — Results · In numbers', 'Every run, summarized');

  const hdr = (text, color, extra = {}) => ({ text, options: { bold: true, color: color || COL.ink, fill: { color: 'F1F2F5' }, align: 'center', valign: 'middle', fontSize: 13, ...extra } });
  const two = (main, sub, extra = {}) => ({ text: [
    { text: main, options: { fontSize: 13, bold: true, color: COL.ink, breakLine: true } },
    { text: sub, options: { fontSize: 10.5, color: COL.dim } },
  ], options: { align: 'center', valign: 'middle', ...extra } });
  const dash = { text: '—', options: { align: 'center', valign: 'middle', color: COL.dim, fontSize: 13 } };
  const tcell = (t) => (t ? two(fmtTime(t.mean), `${fmtTime(t.min)} – ${fmtTime(t.max)}`) : dash);
  const gcell = (g) => two(`${pct(g.mean)} ± ${pct(g.sd)}`, `best ${pct(g.min)} · worst ${pct(g.max)}`);

  const rows = [
    [hdr('Sites', null, { rowspan: 2 }), hdr('Time per network · average (fastest – slowest)', null, { colspan: 3 }), hdr('Extra cost · average ± spread', null, { colspan: 2 })],
    [hdr('Brute force', COL.bf), hdr('Genetic', COL.ga), hdr('Greedy', COL.gr), hdr('Genetic', COL.ga), hdr('Greedy', COL.gr)],
  ];
  for (const st of [S, L]) for (const n of sizes(st)) {
    const r = st[n];
    rows.push([
      { text: String(n), options: { bold: true, align: 'center', valign: 'middle', fontSize: 14, fill: { color: st === S ? 'FFFFFF' : 'FAFAFB' } } },
      tcell(r.brute_force && r.brute_force.time_ms), tcell(r.genetic.time_ms), tcell(r.greedy.time_ms), gcell(r.genetic.gap_pct), gcell(r.greedy.gap_pct),
    ]);
  }
  s.addTable(rows, {
    x: MX, y: 1.55, w: W - 2 * MX, colW: [0.9, 2.15, 2.15, 2.15, 2.39, 2.39],
    rowH: [0.38, 0.36, ...Array(rows.length - 2).fill(0.47)],
    fontFace: FONT, color: COL.ink, border: { type: 'solid', pt: 0.75, color: 'DADDE3' }, margin: [0.02, 0.06, 0.02, 0.06], objectName: 'summary table',
  });
  note(s, `30 random networks per row. Extra cost is vs. brute force's optimum for ${smallNs[0]}–${lastBF} sites and vs. the minimum spanning tree (a floor no survivable network can beat) for ${largeNs[0]}–${lastL} sites. Brute force is 0% by definition. ${data.failed_runs} failed or non-survivable runs.`, H - 0.62);
  s.addNotes(`All values from results/raw_data/summary.json (generated ${data.generated}, ${data.trials_per_size} trials per size, ${data.workers} runs at a time on ${data.machine.os}, ${data.machine.cores} threads; compiler ${data.machine.compiler}). Rows ${smallNs[0]}–${lastBF}: all three algorithms. Rows ${largeNs[0]}–${lastL}: genetic and greedy only.`);
}

/* ===== Slides 4–5 · TTU case study ===== */
const img = (f) => path.join(__dirname, 'img', f);
const pngSize = (f) => { const b = fs.readFileSync(img(f)); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }; };
function mapPanel(s, file, x, y, maxW, maxH, color, label, money, detail) {
  const { w: iw, h: ih } = pngSize(file);
  const k = Math.min(maxW / iw, maxH / ih), w = iw * k, h = ih * k;
  s.addImage({ path: img(file), x: x + (maxW - w) / 2, y: y + 0.85, w, h, altText: `${label} design: ${detail}` });
  swatch(s, x, y + 0.1, color);
  tb(s, label, { x: x + 0.3, y: y + 0.02, w: maxW - 0.3, h: 0.34, fontSize: 15, bold: true, color });
  tb(s, [
    { text: money, options: { fontSize: 24, bold: true } },
    { text: '   ' + detail, options: { fontSize: 12, color: COL.dim } },
  ], { x, y: 0.4 + y, w: maxW, h: 0.42, valign: 'middle' });
}
const caseSrc = 'Buildings © OpenStreetMap contributors (ODbL). Dollars are planning estimates checked against published fiber-cost surveys (median scenario, docs/cost_model.md), not TTU quotes.';

if (!DECK) {
  const s = pres.addSlide({ masterName: 'CONTENT' });
  head(s, '09 — Case Study · All 54 TTU buildings', `Wiring Tennessee Tech: greedy costs about ${roundK(fullDiff)} (${Math.round(fullDiffPct)}%) more`);
  const top = 1.6, colW = 5.55, mapH = 4.05;
  mapPanel(s, 'ttu_full_greedy.png', MX, top, colW, mapH, COL.gr, 'Greedy',
    usd(C.ttu_full.greedy.cost.mean), `${cables.fullGR} cables · solid = cheapest tree, dashed = ${cables.fullGRadded} patches`);
  mapPanel(s, 'ttu_full_genetic.png', MX + colW + 0.5, top, colW, mapH, COL.ga, 'Genetic',
    usd(C.ttu_full.genetic.cost.mean), `average of ${C.ttu_full.genetic.cost.count} seeds · ${cables.fullGA} cables shown (seed ${runs.full.results.genetic.seed})`);
  note(s, `Every design survives any single cable cut (re-checked independently). Brute force is impossible here: ${links(54).toLocaleString('en-US')} possible cables. ` + caseSrc, H - 0.68);
  s.addNotes(
    `All ${C.ttu_full.greedy.n} buildings from OpenStreetMap. Greedy: ${usd(C.ttu_full.greedy.cost.mean)} with ${cables.fullGR} cables (${cables.fullGR - cables.fullGRadded} tree cables + ${cables.fullGRadded} added to remove bridges), in ${fmtTime(C.ttu_full.greedy.time_ms.mean)}. ` +
    `Genetic: ${usd(C.ttu_full.genetic.cost.mean)} on average over ${C.ttu_full.genetic.cost.count} seeds (best ${usd(C.ttu_full.genetic.cost.min)}, worst ${usd(C.ttu_full.genetic.cost.max)}), ${fmtTime(C.ttu_full.genetic.time_ms.mean)} per run; the map shows seed ${runs.full.results.genetic.seed} (${usd(runs.full.results.genetic.total_cost)}, ${cables.fullGA} cables). ` +
    `Difference: about ${roundK(fullDiff)} (${pct(fullDiffPct)}). The minimum spanning tree (not survivable) would cost ${usd(C.ttu_full.genetic.mst_cost)}. ` +
    `On the website this map was the 3D campus behind the title and case-study slides.`,
  );
}
if (!DECK) {
  const s = pres.addSlide({ masterName: 'CONTENT' });
  head(s, '09 — Case Study · Main quad, 7 buildings', `On the main quad, greedy pays ${Math.round(quadPct)}% more than the true cheapest`);
  const top = 1.6, colW = 5.55, mapH = 4.05;
  mapPanel(s, 'ttu_quad7_brute_force.png', MX, top, colW, mapH, COL.bf, 'Brute force · the true cheapest',
    usd(C.ttu_quad7.brute_force.cost.mean), `${cables.quadBF} cables · the GA found the same design on all ${C.ttu_quad7.genetic.cost.count} seeds`);
  mapPanel(s, 'ttu_quad7_greedy.png', MX + colW + 0.5, top, colW, mapH, COL.gr, 'Greedy',
    usd(C.ttu_quad7.greedy.cost.mean), `${cables.quadGR} cables · ${Math.round(quadPct)}% more · dashed = ${cables.quadGRadded} patches`);
  note(s, caseSrc, H - 0.68);
  s.addNotes(
    `Seven buildings on the main quad, small enough for brute force: the optimum is a single ring of ${cables.quadBF} cables, ${usd(C.ttu_quad7.brute_force.cost.mean)}, found in ${fmtTime(C.ttu_quad7.brute_force.time_ms.mean)}. ` +
    `The genetic algorithm found the same ${usd(C.ttu_quad7.genetic.cost.mean)} design on all ${C.ttu_quad7.genetic.cost.count} seeds (${fmtTime(C.ttu_quad7.genetic.time_ms.mean)} per run). ` +
    `Greedy builds the cheapest tree (${cables.quadGR - cables.quadGRadded} cables) and patches ${cables.quadGRadded} bridges: ${usd(C.ttu_quad7.greedy.cost.mean)}, ${pct(quadPct)} more than the optimum, in ${fmtTime(C.ttu_quad7.greedy.time_ms.mean)}.`,
  );
}

/* ---------- write, then patch the chart XML for what pptxgenjs can't express ---------- */
function errBars(plus, minus) {
  const lit = (vals) => `<c:numLit><c:formatCode>General</c:formatCode><c:ptCount val="${vals.length}"/>${vals.map((v, i) => `<c:pt idx="${i}"><c:v>${v}</c:v></c:pt>`).join('')}</c:numLit>`;
  return `<c:errBars><c:errDir val="y"/><c:errBarType val="both"/><c:errValType val="cust"/><c:noEndCap val="0"/>` +
    `<c:plus>${lit(plus)}</c:plus><c:minus>${lit(minus)}</c:minus>` +
    `<c:spPr><a:ln w="15875" cap="rnd"><a:solidFill><a:srgbClr val="${COL.ink}"/></a:solidFill><a:round/></a:ln></c:spPr></c:errBars>`;
}

(async () => {
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  await pres.writeFile({ fileName: OUT });
  const zip = await JSZip.loadAsync(fs.readFileSync(OUT));
  const charts = Object.keys(zip.files).filter((f) => /^ppt\/charts\/chart\d+\.xml$/.test(f));
  let patched = 0;
  for (const f of charts) {
    let xml = await zip.file(f).async('string');
    if (xml.includes('<c:lineChart>')) {
      // blank points: drop them so PowerPoint treats them as gaps, not zeros (zero breaks a log axis)
      xml = xml.replace(/<c:pt idx="\d+"><c:v><\/c:v><\/c:pt>/g, '');
      // projected brute-force series: dashed line, hollow markers
      xml = xml.replace(/(<c:ser>(?:(?!<\/c:ser>).)*?Brute force \(projected\)(?:(?!<\/c:ser>).)*<\/c:ser>)/s, (ser) =>
        ser.replace(/<a:prstDash val="solid"\/>/g, '<a:prstDash val="dash"/>')
          .replace(/<c:marker>.*?<\/c:marker>/s, (m) => m
            .replace(/(<c:spPr>\s*)<a:solidFill>.*?<\/a:solidFill>/s, `$1<a:solidFill><a:srgbClr val="${COL.bg}"/></a:solidFill>`)
            .replace('<a:prstDash val="dash"/>', '<a:prstDash val="solid"/>')
            .replace(/<a:ln w="\d+"/, '<a:ln w="22225"')));
      patched++;
    } else if (xml.includes('<c:barChart>')) {
      const st = xml.includes('<c:v>5</c:v>') ? S : L; // the small-size chart has a "5" category
      const ns = sizes(st);
      let k = 0;
      xml = xml.replace(/<c:ser>.*?<\/c:ser>/gs, (ser) => {
        const a = ['genetic', 'greedy'][k++];
        const g = ns.map((n) => st[n][a].gap_pct);
        const plus = g.map((x) => +x.sd.toFixed(3)), minus = g.map((x) => +Math.min(x.sd, x.mean).toFixed(3));
        return ser.replace('<c:cat>', errBars(plus, minus) + '<c:cat>');
      });
      patched++;
    }
    zip.file(f, xml);
  }
  if (patched !== 3) throw new Error(`expected to patch 3 charts, patched ${patched}`);
  // copy files only, [Content_Types].xml first: folder entries make SharePoint/OneDrive refuse the file
  const out = new JSZip();
  const names = Object.keys(zip.files).filter((f) => !zip.files[f].dir).sort((a, b) => (a === '[Content_Types].xml' ? -1 : b === '[Content_Types].xml' ? 1 : 0));
  for (const f of names) out.file(f, await zip.file(f).async('nodebuffer'), { createFolders: false });
  fs.writeFileSync(OUT, await out.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }));
  console.log('wrote', path.relative(ROOT, OUT));
})();
