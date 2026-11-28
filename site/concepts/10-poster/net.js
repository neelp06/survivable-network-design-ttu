// Four offices A–B–C–D on a square. Tree (3 cables) vs ring (4 cables).
// Click any cable to cut it; the diagram recomputes who is still connected.
const P = { A: [0, 0], B: [1, 0], C: [1, 1], D: [0, 1] };
const EDGES = { tree: [['A', 'B'], ['B', 'C'], ['C', 'D']], ring: [['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'A']] };

export function analyse(variant, cut) {
  const es = EDGES[variant].filter((_, i) => i !== cut);
  const seen = new Set(['A']);
  let grew = true;
  while (grew) {
    grew = false;
    for (const [a, b] of es) {
      if (seen.has(a) !== seen.has(b)) { seen.add(a); seen.add(b); grew = true; }
    }
  }
  return { online: seen, ok: seen.size === 4, cables: EDGES[variant].length };
}

export function makeNet(el, opt) {
  const t = {
    size: 420, pad: 70, edge: '#000', edgeW: 16, cut: '#e10600', node: '#000', nodeText: '#fff', off: '#999',
    offText: '#fff', signal: null, font: 'sans-serif', fs: 40, r: 44, square: false, labelOff: 'offline', ...opt.theme,
  };
  let cut = opt.cut ?? 1;
  const W = t.size, S = W - t.pad * 2;
  const xy = (k) => [t.pad + P[k][0] * S, t.pad + P[k][1] * S];
  function draw() {
    const res = analyse(opt.variant, cut);
    let s = `<svg viewBox="0 0 ${W} ${W}" width="${W}" height="${W}" font-family="${t.font}" style="overflow:visible">`;
    EDGES[opt.variant].forEach(([a, b], i) => {
      const [x1, y1] = xy(a), [x2, y2] = xy(b);
      if (i === cut) {
        const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = (x2 - x1) / S, dy = (y2 - y1) / S, g = 30;
        s += `<line x1="${x1}" y1="${y1}" x2="${mx - dx * g}" y2="${my - dy * g}" stroke="${t.cut}" stroke-width="${t.edgeW}" stroke-dasharray="${t.edgeW * 0.9} ${t.edgeW * 0.8}"/>`;
        s += `<line x1="${mx + dx * g}" y1="${my + dy * g}" x2="${x2}" y2="${y2}" stroke="${t.cut}" stroke-width="${t.edgeW}" stroke-dasharray="${t.edgeW * 0.9} ${t.edgeW * 0.8}"/>`;
        const k = 22;
        s += `<g stroke="${t.cut}" stroke-width="${t.edgeW * 0.6}" stroke-linecap="square"><line x1="${mx - k}" y1="${my - k}" x2="${mx + k}" y2="${my + k}"/><line x1="${mx - k}" y1="${my + k}" x2="${mx + k}" y2="${my - k}"/></g>`;
      } else {
        const live = res.online.has(a) && res.online.has(b);
        const col = t.signal && opt.variant === 'ring' ? t.signal : t.edge;
        s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${live ? col : t.off}" stroke-width="${t.edgeW}" stroke-linecap="round"/>`;
      }
      s += `<line data-i="${i}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="transparent" stroke-width="70" style="cursor:pointer"/>`;
    });
    for (const k of 'ABCD') {
      const [x, y] = xy(k), on = res.online.has(k);
      const fill = on ? t.node : t.off;
      s += t.square
        ? `<rect x="${x - t.r}" y="${y - t.r}" width="${t.r * 2}" height="${t.r * 2}" fill="${fill}"/>`
        : `<circle cx="${x}" cy="${y}" r="${t.r}" fill="${fill}" ${t.nodeStroke ? `stroke="${t.nodeStroke}" stroke-width="4"` : ''}/>`;
      s += `<text x="${x}" y="${y + t.fs * 0.36}" text-anchor="middle" font-size="${t.fs}" font-weight="700" fill="${on ? t.nodeText : t.offText}" pointer-events="none">${k}</text>`;
      if (!on) s += `<text x="${x}" y="${y + t.r + t.fs * 0.75}" text-anchor="middle" font-size="${t.fs * 0.6}" font-weight="700" fill="${t.cut}" pointer-events="none">${t.labelOff}</text>`;
    }
    s += '</svg>';
    el.innerHTML = s;
    opt.onChange?.(res, cut);
  }
  el.addEventListener('click', (e) => {
    const i = e.target.getAttribute?.('data-i');
    if (i != null) { e.stopPropagation(); cut = +i; draw(); }
  });
  draw();
  return { setCut(i) { cut = i; draw(); } };
}
