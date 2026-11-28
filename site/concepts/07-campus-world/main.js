import * as THREE from 'three';
import gsap from 'gsap';
import { runtimeChart, gapChart } from './charts.js';

main();
async function main() {
const DATA = import.meta.env.BASE_URL + 'data/';
const params = new URLSearchParams(location.search);
const CAPTURE = params.has('capture') ? Math.min(4, Math.max(1, +params.get('capture') || 1)) : 0;
if (CAPTURE) document.documentElement.classList.add('capture');

const COL = { bf: 0x6ea8ff, ga: 0xff5fcf, gr: 0xffc83d, cut: 0xff4a4a, ok: 0x57e39a };
const HEX = { brute_force: '#6ea8ff', genetic: '#ff5fcf', greedy: '#ffc83d' };
const H_SCALE = 2.4, H_DEFAULT = 9;
const QUAD = [3, 26, 23, 35]; // Bartoo, Kittrell, Jere Whitson, Memorial Gym -> A B C D

const [campus, bench] = await Promise.all([
  fetch(DATA + 'runs/ttu_full.json').then(r => r.json()),
  fetch(DATA + 'benchmark.json').then(r => r.json()),
]);

// ---------------------------------------------------------------- scene
const canvas = document.getElementById('world');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: !!CAPTURE });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setClearColor(0x070b18);
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x070b18, 900, 2600);
const camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, 5, 6000);

scene.add(new THREE.HemisphereLight(0x8ea4ff, 0x0a0d18, 1.1));
const sun = new THREE.DirectionalLight(0xffffff, 1.6);
sun.position.set(-400, 700, 300);
scene.add(sun);

const ground = new THREE.Mesh(new THREE.CircleGeometry(2600, 64), new THREE.MeshStandardMaterial({ color: 0x0c1226, roughness: 1 }));
ground.rotation.x = -Math.PI / 2;
scene.add(ground);
const grid = new THREE.GridHelper(4000, 100, 0x1d2a52, 0x141d3c);
grid.position.y = 0.2;
grid.material.transparent = true; grid.material.opacity = 0.55;
scene.add(grid);

const W = (n) => new THREE.Vector3(n.x, 0, -n.y);
const nodes = campus.nodes;
const heights = nodes.map(n => (n.height || H_DEFAULT) * H_SCALE);

// buildings
const capMat = new THREE.MeshStandardMaterial({ color: 0x5a6a9c, roughness: .7 });
const sideMat = new THREE.MeshStandardMaterial({ color: 0x27325a, roughness: .85 });
const hiCap = new THREE.MeshStandardMaterial({ color: 0x9fb0f0, emissive: 0x24306a, emissiveIntensity: .5 });
const hiSide = new THREE.MeshStandardMaterial({ color: 0x4c5c9e, emissive: 0x141c44, emissiveIntensity: .5 });
const buildings = nodes.map((n, i) => {
  const pts = n.footprint && n.footprint.length > 3 ? n.footprint : square(n.x, n.y, 18);
  const shape = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const geo = new THREE.ExtrudeGeometry(shape, { depth: heights[i], bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, [capMat, sideMat]);
  scene.add(m);
  return m;
});
function square(x, y, r) { return [[x - r, y - r], [x + r, y - r], [x + r, y + r], [x - r, y + r]]; }

// node markers
const dotTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
})();
const top = (i) => W(nodes[i]).setY(heights[i] + 4);
const markers = new THREE.Group();
nodes.forEach((n, i) => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, color: 0xdfe6ff, transparent: true, depthWrite: false }));
  s.position.copy(top(i)); s.scale.setScalar(16); markers.add(s);
});
scene.add(markers);

// cables as arcs between rooftops
function arc(i, j, lift = 0.16) {
  const a = top(i), b = top(j);
  const mid = a.clone().lerp(b, .5); mid.y += a.distanceTo(b) * lift + 8;
  return new THREE.QuadraticBezierCurve3(a, mid, b);
}
function network(links, color, radius = 1.6) {
  const g = new THREE.Group();
  const core = new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false });
  const glow = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .22, blending: THREE.AdditiveBlending, depthWrite: false });
  const curves = [];
  for (const [i, j] of links) {
    const c = arc(i, j); curves.push(c);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 24, radius, 6, false), core));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 24, radius * 3.2, 6, false), glow));
  }
  g.userData = { core, glow, curves };
  scene.add(g);
  return g;
}
const gaNet = network(campus.results.genetic.chosen, COL.ga);
const grNet = network(campus.results.greedy.chosen, COL.gr);

// pulses travelling along GA cables
const pulseMat = new THREE.SpriteMaterial({ map: dotTex, color: 0xffd1f3, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
const pulses = gaNet.userData.curves.filter((_, k) => k % 2 === 0).map((c, k) => {
  const s = new THREE.Sprite(pulseMat); s.scale.setScalar(20); s.userData = { c, ph: (k * 0.137) % 1 }; scene.add(s); return s;
});

// the four-building ring for slide 2 (A-B cut)
const quad = new THREE.Group(); scene.add(quad);
const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false });
const ringGlow = new THREE.MeshBasicMaterial({ color: COL.ok, transparent: true, opacity: .35, blending: THREE.AdditiveBlending, depthWrite: false });
const cutMat = new THREE.MeshBasicMaterial({ color: COL.cut, transparent: true, depthWrite: false });
const ringCurves = [];
[[0, 1], [1, 2], [2, 3], [3, 0]].forEach(([a, b], k) => {
  const c = arc(QUAD[a], QUAD[b], .22);
  ringCurves.push(c);
  if (k === 0) { // the cut cable: two stubs with a gap
    const pts = c.getPoints(40);
    const s1 = new THREE.CatmullRomCurve3(pts.slice(0, 15)), s2 = new THREE.CatmullRomCurve3(pts.slice(26));
    for (const s of [s1, s2]) quad.add(new THREE.Mesh(new THREE.TubeGeometry(s, 16, 2.6, 8, false), cutMat));
  } else {
    quad.add(new THREE.Mesh(new THREE.TubeGeometry(c, 30, 2.4, 8, false), ringMat));
    quad.add(new THREE.Mesh(new THREE.TubeGeometry(c, 30, 7, 8, false), ringGlow));
  }
});
// long way round: A -> D -> C -> B
const longWay = [ringCurves[3], ringCurves[2], ringCurves[1]].map(c => ({ c, rev: true }));
const quadPulseMat = new THREE.SpriteMaterial({ map: dotTex, color: 0xb8ffd8, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
const quadPulses = [0, .33, .66].map(ph => { const s = new THREE.Sprite(quadPulseMat); s.scale.setScalar(30); s.userData.ph = ph; quad.add(s); return s; });

// HTML labels for A-D + cut badge
const labelsEl = document.getElementById('labels');
const qLabels = QUAD.map((bi, k) => {
  const d = document.createElement('div'); d.className = 'blabel';
  d.innerHTML = `<span class="L">${'ABCD'[k]}</span><span class="nm">${nodes[bi].name}</span>`;
  labelsEl.appendChild(d); return { d, p: top(bi).add(new THREE.Vector3(0, 14, 0)) };
});
const cutBadge = document.createElement('div'); cutBadge.className = 'cutmark'; cutBadge.textContent = '✂ cut';
labelsEl.appendChild(cutBadge);
const cutPos = ringCurves[0].getPoint(.5).add(new THREE.Vector3(0, 16, 0));

// ---------------------------------------------------------------- per-slide states
const center = new THREE.Vector3(-150, 0, -60);
const qc = QUAD.map(i => W(nodes[i])).reduce((a, b) => a.add(b), new THREE.Vector3()).multiplyScalar(.25);
const POSES = {
  1: { tgt: center.clone().add(new THREE.Vector3(60, 0, 0)), pos: new THREE.Vector3(80, 1100, 900), shiftX: -.2, shiftY: 0, ga: .55, gr: 0, quad: 0, hi: 0, mk: .9 },
  2: { tgt: qc.clone(), pos: qc.clone().add(new THREE.Vector3(-40, 470, 330)), shiftX: -.24, shiftY: .02, ga: .0, gr: 0, quad: 1, hi: 1, mk: .15 },
  3: { tgt: center.clone().add(new THREE.Vector3(80, 0, 40)), pos: new THREE.Vector3(-560, 900, 980), shiftX: .3, shiftY: 0, ga: 1, gr: 0, quad: 0, hi: 0, mk: 1 },
  4: { tgt: center.clone().add(new THREE.Vector3(10, 0, -10)), pos: new THREE.Vector3(-160, 2450, 440), shiftX: 0, shiftY: .17, ga: 1, gr: 1, quad: 0, hi: 0, mk: 1 },
};
const S = { tgt: new THREE.Vector3(), pos: new THREE.Vector3(), shiftX: 0, shiftY: 0, ga: 0, gr: 0, quad: 0, hi: 0, mk: 1 };
let split = false;

function applyVisuals() {
  gaNet.userData.core.opacity = S.ga; gaNet.userData.glow.opacity = .22 * S.ga;
  grNet.userData.core.opacity = S.gr; grNet.userData.glow.opacity = .22 * S.gr;
  pulseMat.opacity = S.ga;
  ringMat.opacity = S.quad; ringGlow.opacity = .35 * S.quad; cutMat.opacity = S.quad; quadPulseMat.opacity = S.quad;
  quad.visible = S.quad > .01;
  QUAD.forEach(i => { buildings[i].material = S.hi > .5 ? [hiCap, hiSide] : [capMat, sideMat]; });
  markers.children.forEach(m => (m.material.opacity = S.mk));
  qLabels.forEach(l => (l.d.style.opacity = S.quad));
  cutBadge.style.opacity = S.quad;
}

let cur = 0;
function go(n, instant = false) {
  n = Math.max(1, Math.min(4, n));
  if (n === cur) return;
  cur = n;
  document.querySelectorAll('.slide').forEach(s => s.classList.toggle('active', +s.dataset.slide === n));
  chromeBtns.forEach((b, k) => b.classList.toggle('on', k + 1 === n));
  history.replaceState(null, '', CAPTURE ? location.search : '#' + n);
  split = n === 4;
  const P = POSES[n];
  gsap.killTweensOf([S, S.tgt, S.pos]);
  if (instant) {
    S.tgt.copy(P.tgt); S.pos.copy(P.pos);
    for (const k of ['shiftX', 'shiftY', 'ga', 'gr', 'quad', 'hi', 'mk']) S[k] = P[k];
    return;
  }
  const d = 2.2, ease = 'power3.inOut';
  gsap.to(S.tgt, { x: P.tgt.x, y: P.tgt.y, z: P.tgt.z, duration: d, ease });
  gsap.to(S.pos, { x: P.pos.x, y: P.pos.y, z: P.pos.z, duration: d, ease });
  gsap.to(S, { shiftX: P.shiftX, shiftY: P.shiftY, ga: P.ga, gr: P.gr, quad: P.quad, mk: P.mk, duration: d * .8, ease: 'power2.inOut' });
  S.hi = P.hi;
  const panel = document.querySelector(`.slide[data-slide="${n}"]`);
  gsap.fromTo(panel.querySelectorAll('.panel > *, .split-label, .map-note'), { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: .7, stagger: .07, delay: .6, ease: 'power2.out', clearProps: 'transform,opacity' });
}

// ---------------------------------------------------------------- render
let t0 = performance.now();
function setCam(w, h, sx, sy) {
  camera.aspect = w / h;
  camera.position.copy(S.pos); camera.lookAt(S.tgt);
  camera.setViewOffset(w, h, sx * w, sy * h, w, h);
  camera.updateProjectionMatrix();
  const dist = S.pos.distanceTo(S.tgt);
  scene.fog.near = dist * 0.85; scene.fog.far = dist * 2.4;
}
function render(now) {
  const t = CAPTURE ? 2.4 : (now - t0) / 1000;
  applyVisuals();
  pulses.forEach(p => { const u = (t * .22 + p.userData.ph) % 1; p.position.copy(p.userData.c.getPoint(u)); });
  quadPulses.forEach(p => {
    const u = (t * .18 + p.userData.ph) % 1, seg = Math.min(2, Math.floor(u * 3)), lu = u * 3 - seg;
    p.position.copy(longWay[seg].c.getPoint(1 - lu));
  });
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  if (!split) {
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, w, h);
    gaNet.visible = S.ga > .01; grNet.visible = S.gr > .01; pulses.forEach(p => (p.visible = gaNet.visible));
    setCam(w, h, S.shiftX, S.shiftY);
    renderer.render(scene, camera);
    projectLabels(w, h);
  } else {
    renderer.setScissorTest(true);
    const hw = Math.floor(w / 2);
    for (const side of [0, 1]) {
      renderer.setViewport(side * hw, 0, hw, h); renderer.setScissor(side * hw, 0, hw, h);
      gaNet.visible = side === 0; grNet.visible = side === 1; pulses.forEach(p => (p.visible = side === 0));
      setCam(hw, h, S.shiftX, S.shiftY);
      renderer.render(scene, camera);
    }
  }
}
const v = new THREE.Vector3();
function projectLabels(w, h) {
  if (S.quad < .01) return;
  const place = (el, p) => { v.copy(p).project(camera); el.style.left = ((v.x + 1) / 2 * w) + 'px'; el.style.top = ((1 - v.y) / 2 * h) + 'px'; };
  qLabels.forEach(l => place(l.d, l.p));
  place(cutBadge, cutPos);
}
function loop(now) { render(now); requestAnimationFrame(loop); }

// ---------------------------------------------------------------- slide 2 squares (interactive)
const SQ = { A: [50, 40], B: [190, 40], C: [190, 160], D: [50, 160] };
const VARIANTS = { tree: [['A', 'B'], ['B', 'C'], ['C', 'D']], ring: [['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'A']] };
const cutState = { tree: 1, ring: 0 };
function drawSquare(fig) {
  const v = fig.dataset.variant, edges = VARIANTS[v], cut = cutState[v];
  const alive = edges.filter((_, k) => k !== cut);
  // reachability from A
  const seen = new Set(['A']); let grew = true;
  while (grew) { grew = false; for (const [a, b] of alive) { if (seen.has(a) !== seen.has(b)) { seen.add(a); seen.add(b); grew = true; } } }
  const ok = seen.size === 4;
  let s = '';
  edges.forEach(([a, b], k) => {
    const [x1, y1] = SQ[a], [x2, y2] = SQ[b];
    if (k === cut) {
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = (x2 - x1) * .14, dy = (y2 - y1) * .14;
      s += `<line class="cable" x1="${x1}" y1="${y1}" x2="${mx - dx}" y2="${my - dy}" stroke="#ff4a4a" stroke-dasharray="10 8"/>`;
      s += `<line class="cable" x1="${mx + dx}" y1="${my + dy}" x2="${x2}" y2="${y2}" stroke="#ff4a4a" stroke-dasharray="10 8"/>`;
      s += `<text x="${mx}" y="${my + 9}" text-anchor="middle" font-size="28" font-weight="800" fill="#ff4a4a">✕</text>`;
    } else {
      s += `<line class="cable" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${ok ? '#57e39a' : '#c9d2f0'}"/>`;
    }
    s += `<line class="hit" data-k="${k}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  });
  for (const [k, [x, y]] of Object.entries(SQ)) {
    const off = !seen.has(k);
    s += `<circle cx="${x}" cy="${y}" r="22" fill="${off ? '#3a1520' : '#ffffff'}" stroke="${off ? '#ff4a4a' : 'none'}" stroke-width="4"/>`;
    s += `<text x="${x}" y="${y + 9}" text-anchor="middle" font-family="Sora, sans-serif" font-size="25" font-weight="800" fill="${off ? '#ff8a8a' : '#0b1020'}">${k}</text>`;
  }
  fig.querySelector('svg').innerHTML = s;
  const st = fig.querySelector('.st');
  const lost = [...'ABCD'].filter(k => !seen.has(k));
  st.className = 'st ' + (ok ? 'good' : 'bad');
  st.textContent = ok ? '✓ still connected' : `✕ ${lost.join(' and ')} cut off`;
}
document.querySelectorAll('.sq').forEach(fig => {
  drawSquare(fig);
  fig.addEventListener('click', e => {
    e.stopPropagation();
    const k = e.target.dataset?.k; if (k == null) return;
    cutState[fig.dataset.variant] = +k; drawSquare(fig);
  });
});

// ---------------------------------------------------------------- charts
const chartOpts = { w: 1050, h: 262, fs: 21, font: 'IBM Plex Sans, sans-serif', ink: '#f3f5ff', muted: '#b9c1dc', grid: 'rgba(170,190,255,.16)', colors: HEX, labels: { brute_force: 'Brute force', genetic: 'Genetic', greedy: 'Greedy' }, pad: { l: 92, r: 150, t: 14, b: 62 } };
document.getElementById('rtChart').innerHTML = runtimeChart(bench, chartOpts);
document.getElementById('gapChart').innerHTML = gapChart(bench, Object.assign({}, chartOpts, { pad: { l: 92, r: 150, t: 14, b: 62 } }));

// ---------------------------------------------------------------- navigation
const chrome = document.getElementById('chrome');
const chromeBtns = [...document.querySelectorAll('.slide')].map((s, k) => {
  const b = document.createElement('button'); b.textContent = `${k + 1} ${s.dataset.name}`;
  b.addEventListener('click', e => { e.stopPropagation(); go(k + 1); }); chrome.appendChild(b); return b;
});
addEventListener('keydown', e => {
  if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); go(cur + 1); }
  if (['ArrowLeft', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); go(cur - 1); }
  if (e.key === 'Home') go(1); if (e.key === 'End') go(4);
});
canvas.addEventListener('click', () => go(cur + 1));
addEventListener('contextmenu', e => { e.preventDefault(); go(cur - 1); });

const start = CAPTURE || +location.hash.slice(1) || 1;
go(start, true);
if (CAPTURE) {
  document.querySelector('.chrome').style.display = 'none';
  render(0); render(0);
  requestAnimationFrame(() => { render(0); window.__captureReady = true; });
} else {
  requestAnimationFrame(loop);
}
}
