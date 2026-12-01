import gsap from 'gsap';
import { runtimeChart, gapChart } from './charts.js';

const DATA = import.meta.env.BASE_URL + 'data/';
const params = new URLSearchParams(location.search);
const CAPTURE = params.has('capture') ? Math.min(4, Math.max(1, +params.get('capture') || 1)) : 0;
if (CAPTURE) document.documentElement.classList.add('capture');

const C = { bf: '#2f6bd8', ga: '#c8327f', gr: '#b97f00', grFill: '#f2b51c', br: '#6c4fc9', cut: '#e0413f', ok: '#23905a', ink: '#26232e', soft: '#5b5566', line: '#d9cfbd' };
const NS = 'http://www.w3.org/2000/svg';

// ---------- tiny "hand-drawn but crisp" helpers ----------
function rand(seed) { const x = Math.sin(seed * 9301 + 49297) * 233280; return x - Math.floor(x); }
// a line with a gentle, deterministic bow so it feels drawn by hand
function wobble(x1, y1, x2, y2, seed = 1, amt = 1) {
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
  const off = (rand(seed) - .5) * Math.min(14, len * .05) * amt;
  return `M${x1.toFixed(1)} ${y1.toFixed(1)} Q${(mx - dy / len * off).toFixed(1)} ${(my + dx / len * off).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}
const node = (x, y, label, opts = {}) => {
  const r = opts.r || 30, fill = opts.fill || '#fff', stroke = opts.stroke || C.ink, color = opts.color || C.ink;
  return `<g class="${opts.cls || ''}" ${opts.attrs || ''} transform="translate(${x} ${y})">
    <circle r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="4"/>
    <circle r="${r - 1}" fill="none" stroke="${stroke}" stroke-width="1.5" opacity=".35" transform="translate(2 -1.5)"/>
    <text y="${(opts.fs || 30) * .36}" text-anchor="middle" font-family="Nunito, sans-serif" font-weight="800" font-size="${opts.fs || 30}" fill="${color}">${label}</text></g>`;
};

main();
async function main() {
  const [bench, campus] = await Promise.all([
    fetch(DATA + 'benchmark.json').then(r => r.json()),
    fetch(DATA + 'runs/ttu_full.json').then(r => r.json()),
  ]);

  // ================= slide 1: draggable team ring =================
  const team = [
    { k: 'Nick', c: C.bf, x: 190, y: 160 }, { k: 'Neel', c: C.ga, x: 560, y: 130 },
    { k: 'Christian', c: C.grFill, x: 610, y: 450, dark: true }, { k: 'Brady', c: C.br, x: 180, y: 480 },
  ];
  const teamSvg = document.getElementById('teamNet');
  function drawTeam() {
    let s = '';
    team.forEach((a, i) => {
      const b = team[(i + 1) % 4];
      s += `<path d="${wobble(a.x, a.y, b.x, b.y, i + 3, 1.6)}" fill="none" stroke="${C.ink}" stroke-width="6" stroke-linecap="round"/>`;
      s += `<path d="${wobble(a.x, a.y, b.x, b.y, i + 7, 1.2)}" fill="none" stroke="${C.ink}" stroke-width="2" stroke-linecap="round" opacity=".25"/>`;
    });
    team.forEach((a, i) => { s += node(a.x, a.y, a.k, { r: 64, fill: a.c, stroke: C.ink, color: a.dark ? C.ink : '#fff', fs: 28, cls: 'node', attrs: `data-i="${i}"` }); });
    teamSvg.innerHTML = s;
  }
  drawTeam();
  let drag = null;
  const pt = (e) => { const r = teamSvg.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * 760, y: (e.clientY - r.top) / r.height * 640 }; };
  teamSvg.addEventListener('pointerdown', e => { const g = e.target.closest('.node'); if (!g) return; drag = +g.dataset.i; teamSvg.setPointerCapture(e.pointerId); });
  teamSvg.addEventListener('pointermove', e => { if (drag == null) return; const p = pt(e); team[drag].x = Math.max(70, Math.min(690, p.x)); team[drag].y = Math.max(70, Math.min(570, p.y)); drawTeam(); });
  teamSvg.addEventListener('pointerup', () => { drag = null; });

  // ================= slide 2: tree vs ring, snip a cable =================
  const P = { A: [90, 70], B: [330, 70], C: [330, 250], D: [90, 250] };
  const EDGES = { tree: [['A', 'B'], ['B', 'C'], ['C', 'D']], ring: [['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'A']] };
  const cut = { tree: 1, ring: 0 };
  function reach(edges, skip) {
    const alive = edges.filter((_, k) => k !== skip), seen = new Set(['A']);
    let grew = true; while (grew) { grew = false; for (const [a, b] of alive) if (seen.has(a) !== seen.has(b)) { seen.add(a); seen.add(b); grew = true; } }
    return { seen, alive };
  }
  function drawBox(fig) {
    const v = fig.dataset.variant, edges = EDGES[v], k0 = cut[v];
    const { seen } = reach(edges, k0);
    const ok = seen.size === 4;
    let s = '';
    edges.forEach(([a, b], k) => {
      const [x1, y1] = P[a], [x2, y2] = P[b];
      if (k === k0) {
        const t1 = .4, t2 = .6;
        s += `<path d="${wobble(x1, y1, x1 + (x2 - x1) * t1, y1 + (y2 - y1) * t1, k + 1)}" stroke="${C.cut}" stroke-width="7" stroke-linecap="round" fill="none"/>`;
        s += `<path d="${wobble(x1 + (x2 - x1) * t2, y1 + (y2 - y1) * t2, x2, y2, k + 2)}" stroke="${C.cut}" stroke-width="7" stroke-linecap="round" fill="none"/>`;
        const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
        s += `<text x="${mx}" y="${my + 14}" text-anchor="middle" font-size="40" fill="${C.cut}">✂</text>`;
      } else {
        s += `<path d="${wobble(x1, y1, x2, y2, k + 5)}" stroke="${C.ink}" stroke-width="7" stroke-linecap="round" fill="none"/>`;
      }
      s += `<path class="hit" data-k="${k}" d="M${x1} ${y1} L${x2} ${y2}" stroke="transparent" stroke-width="44"/>`;
    });
    if (v === 'ring' && ok) {
      // the long way round, as a dotted green route with a moving message
      const order = longWay(edges, k0);
      const d = order.map(([x, y], i) => (i ? 'L' : 'M') + x + ' ' + y).join(' ');
      s += `<path id="route" d="${d}" fill="none" stroke="${C.ok}" stroke-width="5" stroke-dasharray="2 14" stroke-linecap="round" transform="translate(0 0)" opacity=".9"/>`;
      s += `<circle class="msg" r="12" fill="${C.ok}" stroke="#fff" stroke-width="3"/>`;
    }
    for (const [k, [x, y]] of Object.entries(P)) {
      const lost = !seen.has(k);
      s += node(x, y, k, { r: 32, fill: lost ? '#fde4e3' : '#fff', stroke: lost ? C.cut : C.ink, color: lost ? C.cut : C.ink });
      if (lost) s += `<text x="${x}" y="${y + (y > 150 ? 66 : -46)}" text-anchor="middle" font-family="Caveat, cursive" font-weight="700" font-size="32" fill="${C.cut}">stranded!</text>`;
    }
    const svg = fig.querySelector('svg'); svg.innerHTML = s;
    const vd = fig.querySelector('.verdict');
    const lostL = [...'ABCD'].filter(k => !seen.has(k));
    vd.className = 'verdict ' + (ok ? 'good' : 'bad');
    vd.textContent = ok ? (v === 'ring' ? '✓ Everyone still connected: the long way round' : '✓ Everyone still connected')
      : `✗ ${lostL.join(' and ')} ${lostL.length > 1 ? 'are' : 'is'} cut off`;
    if (v === 'ring' && ok) animateMsg(svg);
  }
  function longWay(edges, k0) {
    const [a, b] = edges[k0];
    const ring = ['A', 'B', 'C', 'D'];
    const ia = ring.indexOf(a), ib = ring.indexOf(b);
    // walk from a to b the other way around
    const out = []; let i = ia; const step = (ib - ia + 4) % 4 === 1 ? -1 : 1;
    while (true) { out.push(P[ring[i]]); if (i === ib) break; i = (i + step + 4) % 4; }
    // inset the route slightly so it sits inside the square
    return out.map(([x, y]) => [x + (x < 200 ? 22 : -22), y + (y < 150 ? 22 : -22)]);
  }
  let msgTween;
  function animateMsg(svg) {
    const route = svg.querySelector('#route'), dot = svg.querySelector('.msg');
    const L = route.getTotalLength();
    const o = { t: CAPTURE ? .55 : 0 };
    const place = () => { const p = route.getPointAtLength(o.t * L); dot.setAttribute('cx', p.x); dot.setAttribute('cy', p.y); };
    place();
    if (msgTween) msgTween.kill();
    if (!CAPTURE) msgTween = gsap.to(o, { t: 1, duration: 2.4, repeat: -1, ease: 'none', onUpdate: place });
  }
  document.querySelectorAll('.box').forEach(fig => {
    drawBox(fig);
    fig.addEventListener('click', e => { const k = e.target.dataset?.k; if (k == null) return; cut[fig.dataset.variant] = +k; drawBox(fig); });
  });

  // ================= slide 3: slider + charts =================
  const bfMs = { 5: bench.small['5'].brute_force.time_ms.mean, 6: bench.small['6'].brute_force.time_ms.mean, 7: bench.small['7'].brute_force.time_ms.mean, 8: bench.small['8'].brute_force.time_ms.mean };
  const PROJ = { 9: { ms: 3.5 * 3600e3, txt: 'about 3.5 hours' }, 10: { ms: 75 * 86400e3, txt: 'about 75 days' } };
  const fmtMs = (ms) => ms >= 1000 ? Math.round(ms / 1000) + ' s' : ms >= 10 ? Math.round(ms) + ' ms' : ms >= 1 ? ms.toFixed(1) + ' ms' : ms.toFixed(2) + ' ms';
  const slider = document.getElementById('sites');
  const waitBar = document.getElementById('waitBar');
  const LO = Math.log10(0.1), HI = Math.log10(100 * 86400e3);
  const bx = (ms) => 20 + 600 * (Math.log10(ms) - LO) / (HI - LO);
  function setSites(n) {
    slider.value = n;
    document.getElementById('nOut').textContent = n;
    const designs = 2n ** BigInt(n * (n - 1) / 2);
    document.getElementById('designs').textContent = designs.toLocaleString('en-US');
    const proj = PROJ[n];
    const ms = proj ? proj.ms : bfMs[n];
    const t = document.getElementById('bfTime');
    t.textContent = proj ? proj.txt : fmtMs(ms);
    t.classList.toggle('proj', !!proj);
    document.getElementById('bfSrc').textContent = proj ? 'projected from the number of layouts' : 'measured: average of 30 networks';
    let s = `<rect x="20" y="26" width="600" height="34" rx="17" fill="#f3ecdd" stroke="${C.ink}" stroke-width="3"/>`;
    s += `<rect x="20" y="26" width="${Math.max(34, bx(ms) - 20)}" height="34" rx="17" fill="${proj ? C.cut : C.bf}"/>`;
    for (const [v, lab] of [[1, '1 ms'], [1000, '1 s'], [3600e3, '1 hour'], [30 * 86400e3, '1 month']]) {
      s += `<line x1="${bx(v)}" x2="${bx(v)}" y1="62" y2="72" stroke="${C.ink}" stroke-width="2.5"/><text x="${bx(v)}" y="100" text-anchor="middle" font-family="Nunito" font-weight="700" font-size="25" fill="${C.soft}">${lab}</text>`;
    }
    s += `<text x="20" y="18" font-family="Caveat" font-weight="700" font-size="32" fill="${C.soft}">how long you'd wait</text>`;
    waitBar.innerHTML = s;
  }
  slider.addEventListener('input', () => setSites(+slider.value));
  setSites(CAPTURE === 3 ? 10 : 8);

  const chartOpts = { w: 1060, h: 290, fs: 22, font: 'Nunito, sans-serif', ink: C.ink, muted: C.soft, grid: 'rgba(38,35,46,.14)', colors: { brute_force: C.bf, genetic: C.ga, greedy: C.gr }, labels: { brute_force: 'Brute force', genetic: 'Genetic', greedy: 'Greedy' }, strokeW: 5, dot: 7, pad: { l: 92, r: 150, t: 16, b: 62 } };
  document.getElementById('rtChart').innerHTML = runtimeChart(bench, chartOpts);
  document.getElementById('gapChart').innerHTML = gapChart(bench, chartOpts);

  // ================= slide 4: campus toggle =================
  const nodes = campus.nodes;
  const xs = nodes.map(n => n.x), ys = nodes.map(n => n.y);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const sc = Math.min(800 / (x1 - x0), 500 / (y1 - y0));
  const ox = (860 - (x1 - x0) * sc) / 2, oy = (560 - (y1 - y0) * sc) / 2;
  const M = (x, y) => [ox + (x - x0) * sc, oy + (y1 - y) * sc];
  const map = document.getElementById('campusMap');
  function drawCampus(algo) {
    let s = '';
    for (const n of nodes) if (n.footprint) s += `<polygon points="${n.footprint.map(([x, y]) => M(x, y).map(v => v.toFixed(1)).join(',')).join(' ')}" fill="#e8e0cf" stroke="#cfc3ab" stroke-width="1.5"/>`;
    const col = algo === 'genetic' ? C.ga : C.grFill;
    campus.results[algo].chosen.forEach(([i, j], k) => {
      const [ax, ay] = M(nodes[i].x, nodes[i].y), [bx2, by] = M(nodes[j].x, nodes[j].y);
      s += `<path d="${wobble(ax, ay, bx2, by, k + 11, .8)}" stroke="${col}" stroke-width="4.5" stroke-linecap="round" fill="none"/>`;
    });
    for (const n of nodes) { const [x, y] = M(n.x, n.y); s += `<circle cx="${x}" cy="${y}" r="5.5" fill="#fff" stroke="${C.ink}" stroke-width="2.5"/>`; }
    map.innerHTML = s;
    document.querySelectorAll('.toggle button').forEach(b => b.classList.toggle('on', b.dataset.algo === algo));
    document.getElementById('campusCap').innerHTML = algo === 'genetic'
      ? `<b style="color:${C.ga}">Genetic algorithm:</b> $410,521 on average for all 54 TTU buildings. <span class="hand">Now flip to greedy →</span>`
      : `<b style="color:${C.gr}">Greedy:</b> $474,482. That's about <b>$64,000 (16%) more</b> for the same campus.`;
  }
  document.querySelectorAll('.toggle button').forEach(b => b.addEventListener('click', () => drawCampus(b.dataset.algo)));
  drawCampus('genetic');

  // ================= navigation =================
  const slides = [...document.querySelectorAll('.slide')];
  let cur = 0;
  function go(n, instant = false) {
    n = Math.max(1, Math.min(4, n)); if (n === cur) return;
    const dir = n > cur ? 1 : -1; cur = n;
    slides.forEach(s => s.classList.toggle('active', +s.dataset.slide === n));
    document.getElementById('pageNo').textContent = `${n} / 4`;
    if (!CAPTURE) history.replaceState(null, '', '#' + n);
    if (instant) return;
    const s = slides[n - 1];
    gsap.fromTo(s.children, { x: 60 * dir, opacity: 0 }, { x: 0, opacity: 1, duration: .6, stagger: .08, ease: 'power3.out', clearProps: 'transform,opacity' });
  }
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); go(cur + 1); }
    if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); go(cur - 1); }
  });
  document.getElementById('next').addEventListener('click', () => go(cur + 1));
  document.getElementById('prev').addEventListener('click', () => go(cur - 1));
  go(CAPTURE || +location.hash.slice(1) || 1, true);
  if (CAPTURE) { await document.fonts.ready; requestAnimationFrame(() => (window.__captureReady = true)); }
}
