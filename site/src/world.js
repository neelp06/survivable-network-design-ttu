// Persistent 3D TTU campus behind the keynote stage (title + case study).
// Buildings: OpenStreetMap footprints from public/data/runs/ttu_full.json.
// Networks: the solvers' saved answers (ttu_full.json, ttu_quad7.json).
import * as THREE from 'three';
import gsap from 'gsap';

const COL = { bf: 0x4f9dff, ga: 0xff5ac8, gr: 0xffc53d };
const H_SCALE = 2.4, H_DEFAULT = 9;

export async function createWorld(canvas, labelsEl, base, capture) {
  const [full, quad] = await Promise.all([
    fetch(base + 'data/runs/ttu_full.json').then((r) => r.json()),
    fetch(base + 'data/runs/ttu_quad7.json').then((r) => r.json()),
  ]);
  const nodes = full.nodes;
  const byName = Object.fromEntries(nodes.map((n, i) => [n.name, i]));
  const quadIdx = quad.nodes.map((n) => byName[n.name]); // quad node k -> full-campus index

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: capture });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.setClearColor(0x050506);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x050506, 900, 2600);
  const camera = new THREE.PerspectiveCamera(38, 16 / 9, 5, 6000);
  scene.add(new THREE.HemisphereLight(0x9aa8ff, 0x0a0a12, 1.1));
  const sun = new THREE.DirectionalLight(0xffffff, 1.5); sun.position.set(-400, 700, 300); scene.add(sun);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(2600, 64), new THREE.MeshStandardMaterial({ color: 0x0b0b12, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; scene.add(ground);
  const grid = new THREE.GridHelper(4000, 100, 0x1e1e30, 0x15151f);
  grid.position.y = 0.2; grid.material.transparent = true; grid.material.opacity = 0.6; scene.add(grid);

  const W = (n) => new THREE.Vector3(n.x, 0, -n.y);
  const heights = nodes.map((n) => (n.height || H_DEFAULT) * H_SCALE);
  const capMat = new THREE.MeshStandardMaterial({ color: 0x5c6070, roughness: 0.7 });
  const sideMat = new THREE.MeshStandardMaterial({ color: 0x272a36, roughness: 0.85 });
  const hiCap = new THREE.MeshStandardMaterial({ color: 0xc9cde0, emissive: 0x30344a, emissiveIntensity: 0.6 });
  const hiSide = new THREE.MeshStandardMaterial({ color: 0x5a5f78, emissive: 0x1a1c2a, emissiveIntensity: 0.6 });
  const square = (x, y, r) => [[x - r, y - r], [x + r, y - r], [x + r, y + r], [x - r, y + r]];
  const buildings = nodes.map((n, i) => {
    const pts = n.footprint && n.footprint.length > 3 ? n.footprint : square(n.x, n.y, 18);
    const geo = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth: heights[i], bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, [capMat, sideMat]); scene.add(m); return m;
  });

  const dotTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
  })();
  const top = (i) => W(nodes[i]).setY(heights[i] + 4);
  const markerMat = new THREE.SpriteMaterial({ map: dotTex, color: 0xe6e8ff, transparent: true, depthWrite: false });
  nodes.forEach((n, i) => { const s = new THREE.Sprite(markerMat); s.position.copy(top(i)); s.scale.setScalar(16); scene.add(s); });

  const arc = (i, j, lift = 0.16) => {
    const a = top(i), b = top(j); const mid = a.clone().lerp(b, 0.5); mid.y += a.distanceTo(b) * lift + 8;
    return new THREE.QuadraticBezierCurve3(a, mid, b);
  };
  function network(links, color, radius, lift) {
    const g = new THREE.Group();
    const core = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false });
    const glow = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const curves = [];
    for (const [i, j] of links) {
      const c = arc(i, j, lift); curves.push(c);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 24, radius, 6, false), core));
      g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 24, radius * 3.2, 6, false), glow));
    }
    const pulseMat = new THREE.SpriteMaterial({ map: dotTex, color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const pulses = curves.filter((_, k) => k % 2 === 0).map((c, k) => {
      const s = new THREE.Sprite(pulseMat); s.scale.setScalar(radius * 12); s.userData = { c, ph: (k * 0.137) % 1 }; g.add(s); return s;
    });
    scene.add(g);
    return { g, core, glow, pulseMat, pulses, set(o) { core.opacity = o; glow.opacity = 0.22 * o; pulseMat.opacity = o; g.visible = o > 0.01; } };
  }
  const mapQuad = (links) => links.map(([a, b]) => [quadIdx[a], quadIdx[b]]);
  const nets = {
    ga: network(full.results.genetic.chosen, COL.ga, 1.6, 0.16),
    gr: network(full.results.greedy.chosen, COL.gr, 1.6, 0.16),
    qbf: network(mapQuad(quad.results.brute_force.chosen), COL.bf, 2.6, 0.24),
    qgr: network(mapQuad(quad.results.greedy.chosen), COL.gr, 2.6, 0.24),
  };

  // labels for the quad buildings
  const qLabels = quadIdx.map((bi) => {
    const d = document.createElement('div'); d.className = 'blabel'; d.textContent = nodes[bi].name;
    labelsEl.appendChild(d); return { d, p: top(bi).add(new THREE.Vector3(0, 16, 0)) };
  });

  const center = new THREE.Vector3(-150, 0, -60);
  const qc = quadIdx.map((i) => W(nodes[i])).reduce((a, b) => a.add(b), new THREE.Vector3()).multiplyScalar(1 / quadIdx.length);
  const POSES = {
    title: { tgt: center.clone().add(new THREE.Vector3(60, 0, 0)), pos: new THREE.Vector3(80, 1100, 900), sx: -0.22, ga: 0.6, gr: 0, qbf: 0, qgr: 0, hi: 0, lab: 0 },
    caseGreedy: { tgt: center.clone().add(new THREE.Vector3(80, 0, 40)), pos: new THREE.Vector3(-560, 950, 980), sx: -0.2, ga: 0, gr: 1, qbf: 0, qgr: 0, hi: 0, lab: 0 },
    caseGA: { tgt: center.clone().add(new THREE.Vector3(80, 0, 40)), pos: new THREE.Vector3(-560, 950, 980), sx: -0.2, ga: 1, gr: 0.18, qbf: 0, qgr: 0, hi: 0, lab: 0 },
    quadBF: { tgt: qc.clone(), pos: qc.clone().add(new THREE.Vector3(-60, 560, 420)), sx: -0.2, ga: 0, gr: 0, qbf: 1, qgr: 0, hi: 1, lab: 1 },
    quadGR: { tgt: qc.clone(), pos: qc.clone().add(new THREE.Vector3(-60, 560, 420)), sx: -0.2, ga: 0, gr: 0, qbf: 0.15, qgr: 1, hi: 1, lab: 1 },
  };
  const S = { tgt: POSES.title.tgt.clone(), pos: POSES.title.pos.clone(), sx: POSES.title.sx, ga: 0, gr: 0, qbf: 0, qgr: 0, hi: 0, lab: 0 };
  const KEYS = ['sx', 'ga', 'gr', 'qbf', 'qgr', 'lab'];

  function go(name, instant) {
    const P = POSES[name];
    gsap.killTweensOf([S, S.tgt, S.pos]);
    S.hi = P.hi;
    if (instant) { S.tgt.copy(P.tgt); S.pos.copy(P.pos); KEYS.forEach((k) => (S[k] = P[k])); return; }
    const d = 2, ease = 'power3.inOut';
    gsap.to(S.tgt, { x: P.tgt.x, y: P.tgt.y, z: P.tgt.z, duration: d, ease });
    gsap.to(S.pos, { x: P.pos.x, y: P.pos.y, z: P.pos.z, duration: d, ease });
    gsap.to(S, { ...Object.fromEntries(KEYS.map((k) => [k, P[k]])), duration: d * 0.7, ease: 'power2.inOut' });
  }

  const v = new THREE.Vector3();
  let running = false, t0 = performance.now();
  function render(now) {
    const t = capture ? 2.4 : (now - t0) / 1000;
    for (const k of ['ga', 'gr', 'qbf', 'qgr']) nets[k].set(S[k]);
    Object.values(nets).forEach((n) => n.pulses.forEach((p) => p.position.copy(p.userData.c.getPoint((t * 0.22 + p.userData.ph) % 1))));
    quadIdx.forEach((i) => (buildings[i].material = S.hi ? [hiCap, hiSide] : [capMat, sideMat]));
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.position.copy(S.pos); camera.lookAt(S.tgt);
    camera.setViewOffset(w, h, S.sx * w, 0, w, h); camera.updateProjectionMatrix();
    const dist = S.pos.distanceTo(S.tgt); scene.fog.near = dist * 0.85; scene.fog.far = dist * 2.4;
    renderer.render(scene, camera);
    qLabels.forEach((l) => {
      v.copy(l.p).project(camera);
      l.d.style.left = ((v.x + 1) / 2) * 100 + '%'; l.d.style.top = ((1 - v.y) / 2) * 100 + '%'; l.d.style.opacity = S.lab;
    });
  }
  const loop = (now) => { if (!running) return; render(now); requestAnimationFrame(loop); };
  return {
    go,
    render: () => render(performance.now()),
    start() { if (!running && !capture) { running = true; requestAnimationFrame(loop); } },
    stop() { running = false; },
    counts: { ga: full.results.genetic.chosen.length, gr: full.results.greedy.chosen.length, qbf: quad.results.brute_force.chosen.length, qgr: quad.results.greedy.chosen.length },
  };
}
