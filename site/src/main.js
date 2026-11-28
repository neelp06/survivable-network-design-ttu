import './style.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import QRCode from 'qrcode';

gsap.registerPlugin(ScrollTrigger, SplitText);
// ?capture = PDF export: no motion, every slide in its final state, no chrome
const capture = new URLSearchParams(location.search).has('capture');
const reduced = capture || matchMedia('(prefers-reduced-motion: reduce)').matches;
document.documentElement.classList.add('js');
if (capture) document.documentElement.classList.add('capture');

const REPO = 'https://github.com/neelp06/survivable-network-design-ttu';
const SVGNS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}, parent) => {
  const e = document.createElementNS(SVGNS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  parent?.appendChild(e);
  return e;
};

// ---------- QR codes ----------
document.querySelectorAll('[data-qr]').forEach((c) =>
  QRCode.toCanvas(c, REPO, { margin: 1, width: c.classList.contains('big') ? 400 : 168, color: { dark: '#0a0814', light: '#ffffff' } })
);

// ---------- navigation: dots, counter, progress, keyboard ----------
const slides = [...document.querySelectorAll('.slide')];
const dots = document.getElementById('dots');
const counter = document.getElementById('counter');
const pad = (n) => String(n).padStart(2, '0');
slides.forEach((s) => {
  const a = document.createElement('a');
  a.href = '#' + s.id;
  a.innerHTML = `<span>${s.dataset.title}</span>`;
  a.setAttribute('aria-label', s.dataset.title);
  dots.appendChild(a);
});
let current = 0;
const setCurrent = (i) => {
  current = i;
  [...dots.children].forEach((d, k) => d.classList.toggle('active', k === i));
  counter.textContent = `${pad(i + 1)} / ${pad(slides.length)}`;
  document.body.dataset.accent = slides[i].dataset.accent || '';
};
slides.forEach((s, i) =>
  ScrollTrigger.create({ trigger: s, start: 'top 55%', end: 'bottom 55%', onToggle: (self) => self.isActive && setCurrent(i) })
);
setCurrent(0);
ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (self) => (document.getElementById('progress').style.width = self.progress * 100 + '%') });

const go = (i) => {
  const target = slides[Math.max(0, Math.min(slides.length - 1, i))];
  const present = document.documentElement.classList.contains('present');
  target.scrollIntoView({ behavior: reduced || present ? 'instant' : 'smooth' });
  // in presentation mode, cut to the slide and fade it in, like a keynote dissolve
  if (present && !reduced) gsap.fromTo(target.querySelector('.slide-inner'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.45, ease: 'power2.out' });
};
// presentation mode: show the top bar only while the mouse moves, hide the cursor when idle
let idleTimer;
addEventListener('mousemove', () => {
  const r = document.documentElement;
  r.classList.add('mouse-moved'); r.classList.remove('idle');
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => { r.classList.remove('mouse-moved'); r.classList.add('idle'); }, 2000);
});
addEventListener('keydown', (e) => {
  if (e.target.closest('input, textarea')) return;
  if (['ArrowRight', 'ArrowDown', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); go(current + 1); }
  else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); go(current - 1); }
  else if (e.key === 'Home') go(0);
  else if (e.key === 'End') go(slides.length - 1);
  else if (e.key.toLowerCase() === 'p') togglePresent();
  else if (e.key.toLowerCase() === 'f') document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
});
const togglePresent = () => document.documentElement.classList.toggle('present');
document.getElementById('modeBtn').addEventListener('click', togglePresent);

// ---------- reveal transitions ----------
if (!reduced) {
  slides.forEach((s) => {
    const items = s.querySelectorAll('.reveal:not(h2)');
    gsap.to(items, {
      opacity: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08,
      scrollTrigger: { trigger: s, start: 'top 70%', toggleActions: 'play none none reverse' },
    });
  });
  // headlines rise line by line out of a mask
  document.fonts.ready.then(() => document.querySelectorAll('.slide h2.reveal').forEach((h) => {
    h.classList.remove('reveal');
    SplitText.create(h, {
      type: 'lines', mask: 'lines', autoSplit: true,
      onSplit: (self) => gsap.from(self.lines, { yPercent: 105, duration: 0.8, ease: 'expo.out', stagger: 0.08,
        scrollTrigger: { trigger: h, start: 'top 80%', toggleActions: 'play none none reverse' } }),
    });
  }));
  gsap.to('.hero-net', { yPercent: 18, opacity: 0.15, ease: 'none', scrollTrigger: { trigger: '#title', start: 'top top', end: 'bottom top', scrub: true } });
}

// ---------- hero: ambient network ----------
(function heroNet() {
  const svg = document.getElementById('heroNet');
  const rnd = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
  const pts = Array.from({ length: 34 }, () => ({ x: 40 + rnd() * 1120, y: 40 + rnd() * 620 }));
  const edges = [];
  pts.forEach((p, i) => {
    const near = pts.map((q, j) => ({ j, d: Math.hypot(p.x - q.x, p.y - q.y) })).filter((o) => o.j !== i).sort((a, b) => a.d - b.d).slice(0, 2);
    near.forEach(({ j }) => { if (!edges.some((e) => (e[0] === j && e[1] === i))) edges.push([i, j]); });
  });
  const lines = edges.map(([a, b]) => el('line', { x1: pts[a].x, y1: pts[a].y, x2: pts[b].x, y2: pts[b].y }, svg));
  pts.forEach((p) => el('circle', { cx: p.x, cy: p.y, r: 3 + rnd() * 2.5 }, svg));
  if (reduced) return;
  gsap.from(lines, { attr: { x2: (i) => lines[i].getAttribute('x1'), y2: (i) => lines[i].getAttribute('y1') }, duration: 1.6, ease: 'power2.out', stagger: 0.02 });
  setInterval(() => {
    const l = lines[(Math.random() * lines.length) | 0];
    l.classList.add('hot');
    setTimeout(() => l.classList.remove('hot'), 1400);
  }, 450);
})();

// ---------- question: interactive square example ----------
(function squareDemo() {
  const svg = document.getElementById('squareDemo');
  const status = document.getElementById('demoStatus');
  const P = { A: [70, 60], B: [250, 60], C: [250, 200], D: [70, 200] };
  const sets = { tree: [['A', 'B'], ['B', 'C'], ['C', 'D']], ring: [['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'A']] };
  let variant = 'tree';
  const render = () => {
    svg.innerHTML = '';
    const edges = sets[variant];
    const edgeEls = edges.map(([a, b]) => {
      const g = el('g', {}, svg);
      const ln = el('line', { class: 'edge', x1: P[a][0], y1: P[a][1], x2: P[b][0], y2: P[b][1] }, g);
      const hit = el('line', { class: 'hit', x1: P[a][0], y1: P[a][1], x2: P[b][0], y2: P[b][1] }, g);
      return { a, b, ln, hit };
    });
    const nodes = {};
    const groups = {};
    for (const k in P) { groups[k] = el('g', {}, svg); nodes[k] = el('circle', { class: 'node', cx: P[k][0], cy: P[k][1], r: 22 }, groups[k]); el('text', { x: P[k][0], y: P[k][1] }, groups[k]).textContent = k; }
    status.className = 'demo-status';
    status.textContent = `${edges.length} cables · cost ${edges.length}. Cut any cable to test survivability.`;
    edgeEls.forEach((e) => e.hit.addEventListener('click', () => {
      edgeEls.forEach((o) => o.ln.classList.toggle('cut', o === e));
      // search from one end of the cut cable, without it, remembering the route
      const prev = { [e.a]: null }, q = [e.a];
      while (q.length) { const u = q.shift(); for (const o of edgeEls) { if (o === e) continue; const w = o.a === u ? o.b : o.b === u ? o.a : null; if (w && !(w in prev)) { prev[w] = u; q.push(w); } } }
      const seen = new Set(Object.keys(prev));
      const ok = seen.size === 4;
      for (const k in nodes) nodes[k].classList.toggle('lost', !seen.has(k));
      svg.querySelectorAll('.pulse-dot').forEach((d) => d.remove());
      gsap.set(Object.values(groups), { x: 0, y: 0 });
      if (!reduced) gsap.fromTo(e.ln, { x: -6 }, { x: 0, duration: 0.3, ease: 'elastic.out(1, 0.3)' });
      if (ok && !reduced) {
        // a signal takes the long way around: walk the route from e.b back to e.a
        const route = []; for (let k = e.b; k; k = prev[k]) route.push(P[k]);
        const dot = el('circle', { class: 'pulse-dot', r: 9, cx: route[0][0], cy: route[0][1] }, svg);
        const tl = gsap.timeline({ onComplete: () => dot.remove() });
        route.slice(1).forEach(([x, y]) => tl.to(dot, { attr: { cx: x, cy: y }, duration: 0.45, ease: 'none' }));
        const routeEdges = edgeEls.filter((o) => o !== e).map((o) => o.ln);
        tl.fromTo(routeEdges, { stroke: '#4ade80' }, { stroke: '#b49cff', duration: 0.9, delay: 0.3 });
      } else if (!reduced) {
        // the stranded side drifts away so the split is visible
        const lost = Object.keys(nodes).filter((k) => !seen.has(k));
        const away = (k) => { const dx = P[k][0] - 160, dy = P[k][1] - 130, d = Math.hypot(dx, dy) || 1; return { x: (dx / d) * 14, y: (dy / d) * 14 }; };
        lost.forEach((k) => gsap.to(groups[k], { ...away(k), duration: 0.5, ease: 'power2.out' }));
      }
      status.className = 'demo-status ' + (ok ? 'good' : 'bad');
      status.textContent = ok ? `✓ Cut ${e.a}–${e.b}: every office still reachable the long way around.` : `✗ Cut ${e.a}–${e.b} is a bridge: the network splits in two.`;
      if (!reduced) gsap.fromTo(e.ln, { opacity: 1 }, { opacity: 0.6, duration: 0.4 });
    }));
  };
  document.querySelectorAll('.demo-tabs .tab').forEach((t) => t.addEventListener('click', () => {
    document.querySelectorAll('.demo-tabs .tab').forEach((o) => o.classList.toggle('active', o === t));
    variant = t.dataset.variant; render();
  }));
  render();
})();

// ---------- genetic: chromosome crossover illustration ----------
(function chromo() {
  const rows = document.querySelectorAll('.chromo-row');
  const A = [1,0,1,1,0,0,1,0,1,1,0,1], B = [0,1,1,0,1,0,0,1,1,0,1,0];
  const make = (row, bits) => bits.map((b) => { const d = document.createElement('div'); d.className = 'bit' + (b ? ' on' : ''); d.textContent = b; row.appendChild(d); return d; });
  make(rows[0], A);
  make(rows[1], B).forEach((d) => d.classList.add('from-b'));
  const child = make(rows[2], A.map(() => 0));
  const breed = () => {
    const mut = (Math.random() * 12) | 0;
    child.forEach((d, i) => {
      const fromB = Math.random() < 0.5;
      let v = fromB ? B[i] : A[i];
      if (i === mut) v ^= 1;
      d.textContent = v;
      d.className = 'bit' + (v ? ' on' : '') + (fromB ? ' from-b' : '') + (i === mut ? ' mut' : '');
    });
    if (!reduced) gsap.from(child, { scale: 0.6, opacity: 0, duration: 0.4, stagger: 0.03 });
  };
  ScrollTrigger.create({ trigger: '#genetic', start: 'top 60%', onEnter: breed, onEnterBack: breed });
  document.getElementById('genetic').addEventListener('click', (e) => e.target.closest('.chromo') && breed());
})();

// ---------- greedy: tree then repair illustration ----------
(function greedyViz() {
  const svg = document.getElementById('greedyViz');
  const N = [[60, 60], [160, 40], [260, 70], [270, 180], [160, 220], [50, 180]];
  const tree = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]];
  const repair = [[5, 0]];
  const all = [...tree.map((e) => [...e, 'tree']), ...repair.map((e) => [...e, 'repair'])];
  const lines = all.map(([a, b, k]) => el('line', { x1: N[a][0], y1: N[a][1], x2: N[b][0], y2: N[b][1], stroke: k === 'tree' ? '#f1eef8' : '#ffc72c', 'data-k': k }, svg));
  N.forEach(([x, y]) => el('circle', { cx: x, cy: y, r: 13 }, svg));
  el('text', { x: 310, y: 252, 'text-anchor': 'end', fill: '#9a92b8', 'font-family': 'JetBrains Mono', 'font-size': 11 }, svg).textContent = 'illustration only';
  const label = el('text', { x: 160, y: 140, 'text-anchor': 'middle', fill: '#c3bdd9', 'font-family': 'JetBrains Mono', 'font-size': 13 }, svg);
  const tl = gsap.timeline({ paused: true });
  const treeL = lines.filter((l) => l.dataset.k === 'tree'), repL = lines.filter((l) => l.dataset.k === 'repair');
  tl.set(lines, { opacity: 0 })
    .call(() => (label.textContent = '1 · tree: every link is a bridge'))
    .to(treeL, { opacity: 0.85, duration: 0.35, stagger: 0.3 })
    .to(treeL, { stroke: '#ff4d6d', strokeDasharray: '7 7', duration: 0.3 }, '+=0.2')
    .call(() => (label.textContent = '2 · patch: cheapest per bridge'), null, '+=0.6')
    .fromTo(repL[0], { opacity: 0, strokeDasharray: 260, strokeDashoffset: 260 }, { opacity: 1, strokeDashoffset: 0, duration: 0.8, ease: 'power1.inOut' })
    .to(treeL, { stroke: '#4ade80', strokeDasharray: 'none', duration: 0.5 })
    .call(() => (label.textContent = '3 · no bridges left ✓'), null, '+=0.8');
  if (capture) { tl.progress(1); return; }
  ScrollTrigger.create({ trigger: '#greedy', start: 'top 60%', onEnter: () => tl.restart(), onEnterBack: () => tl.restart() });
})();

// ---------- 3D simulation (loaded lazily when the case study comes near) ----------
(function lazySim() {
  const slot = document.getElementById('simSlot');
  const io = new IntersectionObserver(async ([en]) => {
    if (!en.isIntersecting) return;
    io.disconnect();
    try { (await import('./sim.js')).initSim(slot); }
    catch (err) { slot.querySelector('.sim-placeholder b').textContent = 'Simulation failed to load'; console.error(err); }
  }, { rootMargin: '600px' });
  io.observe(slot);
})();

// ---------- results charts ----------
import('./charts.js').then((m) => m.initCharts(import.meta.env.BASE_URL)).catch((err) => console.error('charts', err));
