import gsap from 'gsap';
import { runtimeChart, costChart } from './charts.js';
import { makeNet } from './net.js';

const params = new URLSearchParams(location.search);
const capture = params.has('capture');
if (capture) document.documentElement.classList.add('capture');

const stage = document.getElementById('stage');
const slides = [...document.querySelectorAll('[data-slide]')];
const wipe = document.getElementById('wipe');
let cur = 0;
let busy = false;

function fit() {
  const s = Math.min(innerWidth / 1920, innerHeight / 1080);
  stage.style.transform = `scale(${s}) translate(-50%, -50%)`;
}
addEventListener('resize', fit);
fit();

/* ---------- charts ---------- */
const C = { bf: '#1f3bff', ga: '#ff1f7a', gr: '#ffaa00', grText: '#9a6200' };
const chartBase = {
  w: 856, h: 660, c: C, ink: '#0a0a0a', muted: '#3a3a3a', grid: '#cfcabb', font: 'Archivo', fs: 24, bg: '#F2EFE6',
  names: { bf: 'Brute force', ga: 'Genetic', gr: 'Greedy' },
};
document.getElementById('chartTime').innerHTML = runtimeChart({ ...chartBase, sw: 7, r: 9, m: { l: 112, r: 140, t: 40, b: 76 }, gridW: 2 });
document.getElementById('chartCost').innerHTML = costChart({
  ...chartBase, m: { l: 86, r: 8, t: 76, b: 76 }, gridW: 2, barGap: 5, valueFs: 22,
  panelLabels: ['vs. true cheapest', 'vs. MST floor'],
});

/* ---------- question ---------- */
const offTxt = (res) => [...'ABCD'].filter((k) => !res.online.has(k));
const netTheme = { size: 390, pad: 56, edge: '#fff', edgeW: 16, cut: '#ff2a1f', node: '#fff', nodeText: '#0a0a0a', off: '#4a4a4a', offText: '#9a9a9a', font: 'Archivo', fs: 44, r: 40, square: true };
makeNet(document.getElementById('netTree'), {
  variant: 'tree', cut: 1, theme: netTheme,
  onChange(res) {
    const v = document.getElementById('vTree');
    const off = offTxt(res);
    v.textContent = res.ok ? 'Survives' : 'Breaks';
    v.className = 'verdict ' + (res.ok ? 'good' : 'bad');
    document.getElementById('wTree').textContent = `One cut and ${off.join(' + ')} ${off.length > 1 ? 'are' : 'is'} cut off.`;
  },
});
makeNet(document.getElementById('netRing'), {
  variant: 'ring', cut: 1, theme: { ...netTheme, signal: '#ffd60a' },
  onChange() {
    document.getElementById('wRing').textContent = 'Any one cut: the signal goes the long way around.';
  },
});

/* ---------- navigation ---------- */
function show(i) {
  slides.forEach((s, k) => s.classList.toggle('on', k === i));
  document.body.style.background = slides[i].dataset.bg;
  cur = i;
}
function enter(i) {
  const hits = slides[i].querySelectorAll('.hit');
  gsap.fromTo(hits, { y: 140, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'expo.out', stagger: 0.06, clearProps: 'transform,opacity' });
  const bar = slides[i].querySelector('.bar');
  gsap.fromTo(bar, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.4, ease: 'power4.out', clearProps: 'clipPath' });
}
function go(i) {
  if (i < 0 || i >= slides.length || i === cur || busy) return;
  busy = true;
  const dir = i > cur ? 1 : -1;
  wipe.style.background = slides[i].dataset.bg;
  gsap.timeline({ onComplete: () => (busy = false) })
    .set(wipe, { transformOrigin: dir > 0 ? 'left' : 'right', scaleX: 0 })
    .to(wipe, { scaleX: 1, duration: 0.28, ease: 'power4.in' })
    .add(() => { show(i); enter(i); })
    .set(wipe, { transformOrigin: dir > 0 ? 'right' : 'left' })
    .to(wipe, { scaleX: 0, duration: 0.3, ease: 'power4.out' });
}
addEventListener('keydown', (e) => {
  if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); go(cur + 1); }
  if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); go(cur - 1); }
  if (e.key === 'Home') go(0);
  if (e.key === 'End') go(slides.length - 1);
});
addEventListener('click', (e) => {
  if (e.target.closest('.net')) return;
  go(e.clientX < innerWidth * 0.25 ? cur - 1 : cur + 1);
});

const n = Math.min(4, Math.max(1, parseInt(params.get('capture') || params.get('slide') || '1', 10) || 1));
show(n - 1);
if (!capture) enter(n - 1);
