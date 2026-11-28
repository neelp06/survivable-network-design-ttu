import gsap from 'gsap';
import { runtimeChart, gapChart } from './charts.js';

const DATA = import.meta.env.BASE_URL + 'data/';
const params = new URLSearchParams(location.search);
const CAPTURE = params.has('capture') ? Math.min(4, Math.max(1, +params.get('capture') || 1)) : 0;
if (CAPTURE) document.documentElement.classList.add('capture');
const C = { bf: '#5b9dff', ga: '#ff5fb8', gr: '#ffc23d', br: '#a78bfa', cut: '#ff5151', ok: '#3ddc97', ink: '#f5f6f8', muted: '#a3a8b4' };

// place cards from their c-a-b / r-a-b classes
document.querySelectorAll('.card').forEach(el => {
  for (const cl of el.classList) {
    const m = cl.match(/^([cr])-(\d+)-(\d+)$/);
    if (m) el.style[m[1] === 'c' ? 'gridColumn' : 'gridRow'] = `${m[2]} / ${+m[3] + 1}`;
  }
});

main();
async function main() {
  const [bench, campus] = await Promise.all([
    fetch(DATA + 'benchmark.json').then(r => r.json()),
    fetch(DATA + 'runs/ttu_full.json').then(r => r.json()),
  ]);
  const nodes = campus.nodes;
  const xs = nodes.map(n => n.x), ys = nodes.map(n => n.y);
  const X0 = Math.min(...xs), X1 = Math.max(...xs), Y0 = Math.min(...ys), Y1 = Math.max(...ys);
  const fit = (w, h, pad) => {
    const s = Math.min((w - 2 * pad) / (X1 - X0), (h - 2 * pad) / (Y1 - Y0));
    const ox = (w - (X1 - X0) * s) / 2, oy = (h - (Y1 - Y0) * s) / 2;
    return (n) => [ox + (n.x - X0) * s, oy + (Y1 - n.y) * s];
  };
  function netSvg(w, h, pad, links, color, opts = {}) {
    const P = fit(w, h, pad);
    let s = `<defs><filter id="gl${color.slice(1)}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${opts.blur || 3}" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`;
    s += `<g filter="url(#gl${color.slice(1)})" stroke="${color}" stroke-width="${opts.sw || 2.5}" stroke-linecap="round" opacity="${opts.op || 1}">`;
    for (const [i, j] of links) { const a = P(nodes[i]), b = P(nodes[j]); s += `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}"/>`; }
    s += '</g>';
    for (const n of nodes) { const [x, y] = P(n); s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${opts.r || 3.5}" fill="#fff" opacity="${opts.dotOp || .9}"/>`; }
    return s;
  }

  // slide 1 visuals
  document.getElementById('heroNet').innerHTML = netSvg(1000, 560, 40, campus.results.genetic.chosen, C.br, { op: .55, sw: 1.6, r: 2.6, dotOp: .5, blur: 2 });
  document.getElementById('miniMap').innerHTML = netSvg(300, 200, 12, [], C.ink, { r: 3.2, dotOp: .75 });

  // slide 2: tree vs ring
  const SQ = { A: [70, 50], B: [230, 50], C: [230, 200], D: [70, 200] };
  function square(svg, variant) {
    const edges = variant === 'tree' ? [['A', 'B'], ['B', 'C'], ['C', 'D']] : [['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'A']];
    const cutK = variant === 'tree' ? 1 : 0;
    const lost = variant === 'tree' ? ['C', 'D'] : [];
    let s = `<defs><filter id="g-${variant}" filterUnits="userSpaceOnUse" x="0" y="0" width="300" height="260"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`;
    if (variant === 'ring') {
      // long way: A -> D -> C -> B, drawn as an inner glowing route
      s += `<path d="M90 70 L90 180 L210 180 L210 70" fill="none" stroke="${C.ok}" stroke-width="4" stroke-dasharray="3 11" stroke-linecap="round" filter="url(#g-ring)"/>`;
      s += `<path d="M203 82 L210 68 L217 82" fill="none" stroke="${C.ok}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
    edges.forEach(([a, b], k) => {
      const [x1, y1] = SQ[a], [x2, y2] = SQ[b];
      if (k === cutK) {
        const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = (x2 - x1) * .16, dy = (y2 - y1) * .16;
        s += `<line x1="${x1}" y1="${y1}" x2="${mx - dx}" y2="${my - dy}" stroke="${C.cut}" stroke-width="6" stroke-linecap="round" filter="url(#g-${variant})"/>`;
        s += `<line x1="${mx + dx}" y1="${my + dy}" x2="${x2}" y2="${y2}" stroke="${C.cut}" stroke-width="6" stroke-linecap="round" filter="url(#g-${variant})"/>`;
        s += `<text x="${mx}" y="${my + 9}" text-anchor="middle" font-family="Geist, sans-serif" font-size="26" font-weight="700" fill="${C.cut}">✕</text>`;
      } else {
        s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${lost.length ? '#d6d9e0' : C.ok}" stroke-width="6" stroke-linecap="round" ${lost.length ? '' : `filter="url(#g-${variant})"`}/>`;
      }
    });
    for (const [k, [x, y]] of Object.entries(SQ)) {
      const off = lost.includes(k);
      s += `<circle cx="${x}" cy="${y}" r="24" fill="${off ? '#2a0d10' : '#f5f6f8'}" stroke="${off ? C.cut : 'none'}" stroke-width="3"/>`;
      s += `<text x="${x}" y="${y + 9}" text-anchor="middle" font-family="Geist, sans-serif" font-size="25" font-weight="700" fill="${off ? '#ff8a8a' : '#0a0b0e'}">${k}</text>`;
    }
    svg.innerHTML = s;
  }
  document.querySelectorAll('.viz').forEach(c => square(c.querySelector('svg'), c.dataset.variant));

  // slide 3: charts
  const opts = { w: 1280, h: 318, fs: 21, font: 'Geist, sans-serif', ink: C.ink, muted: C.muted, grid: 'rgba(255,255,255,.08)', colors: { brute_force: C.bf, genetic: C.ga, greedy: C.gr }, labels: { brute_force: 'Brute force', genetic: 'Genetic', greedy: 'Greedy' }, strokeW: 3.5, dot: 5.5, pad: { l: 92, r: 150, t: 12, b: 62 } };
  document.getElementById('rtChart').innerHTML = runtimeChart(bench, opts);
  document.getElementById('gapChart').innerHTML = gapChart(bench, opts);

  // slide 4: spark of brute force time 5..8 sites (log), campus maps
  const bfPts = ['5', '6', '7', '8'].map((n, i) => [40 + i * 105, bench.small[n].brute_force.time_ms.mean]);
  const sy = (ms) => 120 - 105 * (Math.log10(ms) + 1) / 6;
  let sp = `<path d="${bfPts.map(([x, v], i) => (i ? 'L' : 'M') + x + ' ' + sy(v).toFixed(1)).join(' ')}" fill="none" stroke="${C.bf}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" style="filter: drop-shadow(0 0 6px ${C.bf})"/>`;
  bfPts.forEach(([x, v], i) => { sp += `<circle cx="${x}" cy="${sy(v)}" r="6" fill="${C.bf}"/><text x="${x}" y="152" text-anchor="middle" font-family="Geist Mono" font-size="18" fill="${C.muted}">${5 + i} sites</text>${i === 3 ? `<text x="${x + 14}" y="${sy(v) + 7}" font-family="Geist Mono" font-size="20" font-weight="600" fill="${C.bf}">49 s</text>` : ''}`; });
  document.getElementById('sparkBf').innerHTML = sp;
  document.getElementById('mapGa').innerHTML = netSvg(420, 260, 14, campus.results.genetic.chosen, C.ga, { sw: 2.2, r: 2.8 });
  document.getElementById('mapGr').innerHTML = netSvg(420, 260, 14, campus.results.greedy.chosen, C.gr, { sw: 2.2, r: 2.8 });

  // ---------------- navigation + micro-motion ----------------
  const slides = [...document.querySelectorAll('.slide')];
  const tabs = document.getElementById('tabs');
  const tabBtns = slides.map((s, k) => { const b = document.createElement('button'); b.textContent = `0${k + 1} ${s.dataset.name}`; b.onclick = (e) => { e.stopPropagation(); go(k + 1); }; tabs.appendChild(b); return b; });
  let cur = 0;
  function go(n, instant = false) {
    n = Math.max(1, Math.min(4, n)); if (n === cur) return; cur = n;
    slides.forEach(s => s.classList.toggle('active', +s.dataset.slide === n));
    tabBtns.forEach((b, k) => b.classList.toggle('on', k + 1 === n));
    if (!CAPTURE) history.replaceState(null, '', '#' + n);
    if (instant) return;
    const s = slides[n - 1];
    const tl = gsap.timeline();
    tl.fromTo(s.querySelectorAll('.head'), { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: .5, ease: 'power3.out' });
    tl.fromTo(s.querySelectorAll('.card'), { y: 28, opacity: 0, scale: .975 }, { y: 0, opacity: 1, scale: 1, duration: .7, stagger: .055, ease: 'power3.out', clearProps: 'transform,opacity' }, 0.05);
    s.querySelectorAll('[data-count]').forEach(el => { const o = { v: 0 }, to = +el.dataset.count; tl.to(o, { v: to, duration: 1.1, ease: 'power2.out', onUpdate: () => (el.textContent = Math.round(o.v)) }, .2); });
    s.querySelectorAll('.ln').forEach(p => { const L = p.getTotalLength(); tl.fromTo(p, { strokeDasharray: `${L} ${L}`, strokeDashoffset: L }, { strokeDashoffset: 0, duration: 1.1, ease: 'power2.inOut', clearProps: 'strokeDasharray,strokeDashoffset' }, .35); });
    s.querySelectorAll('.bt i, .split-bar .a').forEach(el => tl.from(el, { scaleX: 0, transformOrigin: 'left center', duration: .9, ease: 'power3.out', clearProps: 'transform' }, .4));
  }
  addEventListener('keydown', e => {
    if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); go(cur + 1); }
    if (['ArrowLeft', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); go(cur - 1); }
  });
  addEventListener('click', () => go(cur + 1));
  addEventListener('contextmenu', e => { e.preventDefault(); go(cur - 1); });
  const start = CAPTURE || +location.hash.slice(1) || 1;
  if (CAPTURE) { go(start, true); await document.fonts.ready; requestAnimationFrame(() => (window.__captureReady = true)); }
  else { go(start); }
}
