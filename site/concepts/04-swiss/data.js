// Loads the benchmark data and reshapes it into plot-ready series.
const BASE = import.meta.env.BASE_URL;

export async function loadJSON(path) {
  const r = await fetch(BASE + path);
  if (!r.ok) throw new Error('Could not load ' + path);
  return r.json();
}

export async function loadBench() {
  const b = await loadJSON('data/benchmark.json');
  const algs = ['brute_force', 'genetic', 'greedy'];
  const time = {}, gapSmall = {}, gapLarge = {};
  for (const a of algs) { time[a] = []; gapSmall[a] = []; gapLarge[a] = []; }
  for (const [n, row] of Object.entries(b.small)) {
    for (const a of algs) if (row[a]) {
      time[a].push({ n: +n, v: row[a].time_ms.mean });
      gapSmall[a].push({ n: +n, v: row[a].gap_pct.mean });
    }
  }
  for (const [n, row] of Object.entries(b.large)) {
    for (const a of algs) if (row[a]) {
      time[a].push({ n: +n, v: row[a].time_ms.mean });
      gapLarge[a].push({ n: +n, v: row[a].gap_pct.mean });
    }
  }
  for (const a of algs) { time[a].sort((p, q) => p.n - q.n); gapSmall[a].sort((p, q) => p.n - q.n); gapLarge[a].sort((p, q) => p.n - q.n); }
  // Brute force beyond 8 sites was not run; projected from the number of designs (facts from the brief).
  const projected = [
    { n: 9, v: 3.5 * 3600 * 1000, label: 'about 3.5 hours' },
    { n: 10, v: 75 * 86400 * 1000, label: 'about 75 days' },
  ];
  return { raw: b, time, gapSmall, gapLarge, projected };
}

// Human time ticks for a log axis (values in ms).
export const TIME_TICKS = [
  { v: 0.001, label: '1 µs' },
  { v: 1, label: '1 ms' },
  { v: 1000, label: '1 s' },
  { v: 60000, label: '1 min' },
  { v: 3600000, label: '1 hour' },
  { v: 86400000, label: '1 day' },
  { v: 2592000000, label: '30 days' },
];

// Site-count axis: 5..10 get equal steps, then 10..50 continue at a compressed scale.
export function sitesScale(x0, x1, split = 0.42) {
  const xs = x0 + (x1 - x0) * split;
  return n => n <= 10 ? x0 + (xs - x0) * (n - 4.5) / 5.5 : xs + (x1 - xs) * (n - 10) / 41;
}
