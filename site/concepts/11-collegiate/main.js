import gsap from 'gsap';
import { runtimeChart, costChart } from './charts.js';
import { makeNet } from './net.js';

const params = new URLSearchParams(location.search);
const capture = params.has('capture');
if (capture) document.documentElement.classList.add('capture');

const stage = document.getElementById('stage');
const slides = [...document.querySelectorAll('[data-slide]')];
const tabs = [...document.querySelectorAll('[data-go]')];
const pg = document.getElementById('pg');
let cur = -1;

function fit() {
  const s = Math.min(innerWidth / 1920, innerHeight / 1080);
  stage.style.transform = `scale(${s}) translate(-50%, -50%)`;
}
addEventListener('resize', fit);
fit();

/* charts */
const C = { bf: '#2e5e9e', ga: '#5b2a91', gr: '#d29b16', grText: '#8f6a0f' };
const base = {
  w: 770, h: 540, c: C, ink: '#241a33', muted: '#5b5068', grid: '#e6dcc7', font: 'Source Sans 3', fs: 24, bg: '#fffdf8',
  labelFont: 'Source Sans 3', names: { bf: 'Brute force', ga: 'Genetic', gr: 'Greedy' },
};
document.getElementById('chartTime').innerHTML = runtimeChart({ ...base, sw: 5, r: 8, m: { l: 104, r: 130, t: 30, b: 74 } });
document.getElementById('chartCost').innerHTML = costChart({ ...base, m: { l: 78, r: 6, t: 76, b: 74 }, barGap: 5, valueFs: 21, radius: 2 });

/* question diagrams */
const theme = { size: 400, pad: 64, edge: '#4a2580', edgeW: 12, cut: '#c62828', node: '#4a2580', nodeText: '#fff', off: '#cfc6d8', offText: '#7a7084', font: 'Source Sans 3', fs: 38, r: 38, nodeStroke: '#e0b43a' };
makeNet(document.getElementById('netTree'), {
  variant: 'tree', cut: 1, theme,
  onChange(res, cut) {
    const off = [...'ABCD'].filter((k) => !res.online.has(k));
    const names = ['A–B', 'B–C', 'C–D'][cut];
    document.getElementById('wTree').textContent = `Cut ${names} and ${off.length > 1 ? 'offices' : 'office'} ${off.join(' and ')} lose${off.length > 1 ? '' : 's'} service.`;
  },
});
makeNet(document.getElementById('netRing'), { variant: 'ring', cut: 1, theme: { ...theme, signal: '#e0b43a', edge: '#e0b43a' } });

/* navigation */
function go(i, animate = true) {
  if (i < 0 || i >= slides.length || i === cur) return;
  slides.forEach((s, k) => s.classList.toggle('on', k === i));
  tabs.forEach((t, k) => t.classList.toggle('on', k === i));
  stage.classList.toggle('dark', i === 0);
  pg.textContent = `${i + 1} / ${slides.length}`;
  cur = i;
  if (animate) {
    const r = slides[i].querySelectorAll('.rise');
    gsap.fromTo(r, { y: 36, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: 'power3.out', stagger: 0.09, delay: 0.15, clearProps: 'transform,opacity' });
  }
}
tabs.forEach((t) => t.addEventListener('click', (e) => { e.stopPropagation(); go(+t.dataset.go - 1); }));
addEventListener('keydown', (e) => {
  if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); go(cur + 1); }
  if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); go(cur - 1); }
});
addEventListener('click', (e) => {
  if (e.target.closest('.net, .tabs')) return;
  go(e.clientX < innerWidth * 0.25 ? cur - 1 : cur + 1);
});

const n = Math.min(4, Math.max(1, parseInt(params.get('capture') || params.get('slide') || '1', 10) || 1));
go(n - 1, !capture);
