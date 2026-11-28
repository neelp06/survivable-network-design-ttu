import gsap from 'gsap';
import { runtimeChart, costChart } from './charts.js';
import { makeNet } from './net.js';

const params = new URLSearchParams(location.search);
const capture = params.has('capture');
if (capture) document.documentElement.classList.add('capture');

const W = 1920;
const stage = document.getElementById('stage');
const strip = document.getElementById('strip');
const slides = [...document.querySelectorAll('[data-slide]')];
const stops = [...document.querySelectorAll('[data-go]')];
const NAMES = ['Start line', 'Rules of the race', 'Finish photo', 'Podium'];
let cur = -1;

function fit() {
  const s = Math.min(innerWidth / 1920, innerHeight / 1080);
  stage.style.transform = `scale(${s}) translate(-50%, -50%)`;
}
addEventListener('resize', fit);
fit();

/* ---------- track ---------- */
const TOP = 890, KERB = 14, LANE = 54;
const laneY = (k) => TOP + KERB + LANE * k + LANE / 2;
const START = 290, FINISH = 3 * W - 520 + 0; // finish line on stage 3
(function drawTrack() {
  const H = 190;
  let s = `<defs>
    <pattern id="kerb" width="60" height="${KERB}" patternUnits="userSpaceOnUse"><rect width="30" height="${KERB}" fill="#d92020"/><rect x="30" width="30" height="${KERB}" fill="#fff"/></pattern>
    <pattern id="chk" width="20" height="20" patternUnits="userSpaceOnUse"><rect width="20" height="20" fill="#fff"/><rect width="10" height="10" fill="#111"/><rect x="10" y="10" width="10" height="10" fill="#111"/></pattern>
  </defs>`;
  s += `<rect y="0" width="7680" height="${H}" fill="#2a2c31"/>`;
  s += `<rect y="0" width="7680" height="${KERB}" fill="url(#kerb)"/><rect y="${H - KERB}" width="7680" height="${KERB}" fill="url(#kerb)"/>`;
  for (let k = 1; k < 3; k++) s += `<line x1="0" x2="7680" y1="${KERB + LANE * k}" y2="${KERB + LANE * k}" stroke="#fff" stroke-opacity=".55" stroke-width="3" stroke-dasharray="40 30"/>`;
  const paint = [['START', 560], ['RULES', W + 120], ['FINISH', 2 * W + 600], ['PODIUM', 3 * W + 120]];
  for (const [t, x] of paint) s += `<text x="${x}" y="${H / 2 + 40}" font-family="Barlow Condensed" font-weight="900" font-style="italic" font-size="120" fill="#fff" fill-opacity=".09" letter-spacing="8">${t}</text>`;
  s += `<rect x="${START}" y="${KERB}" width="40" height="${LANE * 3}" fill="url(#chk)"/>`;
  s += `<rect x="${FINISH}" y="${KERB}" width="40" height="${LANE * 3}" fill="url(#chk)"/>`;
  // distance ticks every 480px
  for (let x = 0; x < 7680; x += 480) s += `<rect x="${x}" y="${KERB}" width="4" height="10" fill="#fff" fill-opacity=".4"/>`;
  document.getElementById('track').innerHTML = s;
})();

/* ---------- cars ---------- */
const cars = { bf: document.querySelector('.car.bf'), ga: document.querySelector('.car.ga'), gr: document.querySelector('.car.gr') };
const lane = { bf: 0, ga: 1, gr: 2 };
const POS = [
  { bf: START - 140, ga: START - 140, gr: START - 140 },
  { bf: W + 560, ga: W + 820, gr: W + 1120 },
  { bf: 2 * W + 220, ga: FINISH - 100, gr: FINISH + 170 },
  { bf: 3 * W + 330, ga: 3 * W + 900, gr: 3 * W + 1470 },
];
for (const k in cars) gsap.set(cars[k], { x: POS[0][k], y: laneY(lane[k]) - 22 });
const stall = document.getElementById('stall');
gsap.set(stall, { x: POS[2].bf + 136, y: laneY(0) - 19, autoAlpha: 0 });

/* ---------- charts ---------- */
const C = { bf: '#2563eb', ga: '#e6337a', gr: '#f2a900', grText: '#8a6100' };
const base = {
  w: 820, h: 560, c: C, ink: '#16181d', muted: '#4b4f58', grid: '#e3ded2', font: 'Barlow', fs: 24, bg: '#fff',
  names: { bf: 'Brute force', ga: 'Genetic', gr: 'Greedy' },
};
document.getElementById('chartTime').innerHTML = runtimeChart({ ...base, sw: 6, r: 9, m: { l: 106, r: 132, t: 28, b: 72 } });
document.getElementById('chartCost').innerHTML = costChart({ ...base, m: { l: 80, r: 6, t: 72, b: 72 }, barGap: 5, valueFs: 22, radius: 3 });

/* ---------- rules diagrams ---------- */
const theme = { size: 330, pad: 52, edge: '#16181d', edgeW: 12, cut: '#d92020', node: '#16181d', nodeText: '#fff', off: '#cfcac0', offText: '#7a7468', font: 'Barlow', fs: 34, r: 32 };
makeNet(document.getElementById('netTree'), {
  variant: 'tree', cut: 1, theme,
  onChange(res) {
    const off = [...'ABCD'].filter((k) => !res.online.has(k));
    document.getElementById('wTree').textContent = `One cut strands ${off.join(' and ')}.`;
  },
});
makeNet(document.getElementById('netRing'), { variant: 'ring', cut: 1, theme: { ...theme, signal: '#1f9d55' } });

/* ---------- navigation ---------- */
function hud(i) {
  document.getElementById('hudN').textContent = `Stage ${i + 1} / 4`;
  document.getElementById('hudName').textContent = NAMES[i];
  stops.forEach((b, k) => { b.classList.toggle('on', k === i); b.classList.toggle('done', k < i); });
  const b = stops[i];
  return b.offsetLeft + b.offsetWidth / 2 - 13;
}
function go(i, animate = true) {
  if (i < 0 || i >= slides.length || i === cur) return;
  const dotX = hud(i);
  const dur = animate ? 1.5 : 0;
  gsap.killTweensOf([strip, stall, ...Object.values(cars)]);
  gsap.to(strip, { x: -i * W, duration: dur, ease: 'power2.inOut' });
  gsap.to('#mmDot', { left: dotX, duration: dur, ease: 'power2.inOut' });
  // the racers drive to their next position; greedy is quickest, brute force slowest
  const speed = { gr: 0.8, ga: 1, bf: 1.15 };
  for (const k in cars) gsap.to(cars[k], { x: POS[i][k], duration: dur * speed[k], ease: 'power2.inOut' });
  gsap.to(stall, { autoAlpha: i === 2 ? 1 : 0, duration: animate ? 0.3 : 0, delay: animate && i === 2 ? dur : 0 });
  if (animate) {
    const kids = slides[i].querySelectorAll('.eyebrow, h1, h2, .lede, .grid-card, .rule-list, .entry, .photo figure, .step');
    gsap.fromTo(kids, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'power3.out', stagger: 0.08, delay: dur * 0.6, clearProps: 'transform,opacity' });
  }
  cur = i;
}
stops.forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); go(+b.dataset.go - 1); }));
addEventListener('keydown', (e) => {
  if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); go(cur + 1); }
  if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); go(cur - 1); }
});
addEventListener('click', (e) => {
  if (e.target.closest('.net, .minimap')) return;
  go(e.clientX < innerWidth * 0.25 ? cur - 1 : cur + 1);
});

const n = Math.min(4, Math.max(1, parseInt(params.get('capture') || params.get('slide') || '1', 10) || 1));
go(n - 1, !capture);
