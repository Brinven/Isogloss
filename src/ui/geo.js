// Turning grids into lines a pen could draw.

import { GW, GH, at } from '../island.js';

// Closed outlines of everything in `field` above `level`.
const CASES = [[], ['LT'], ['TR'], ['LR'], ['RB'], ['LT', 'RB'], ['TB'], ['LB'], ['BL'], ['BT'], ['TR', 'BL'], ['BR'], ['RL'], ['RT'], ['TL'], []];
export function outlines(field, level) {
  const val = (x, y) => (x < 0 || y < 0 || x >= GW || y >= GH ? -1e6 : field[at(x, y)]);
  const W = GW + 2, next = new Map(), pos = new Map();
  const H = (x, y) => ((y + 1) * W + x + 1) * 2, V = (x, y) => ((y + 1) * W + x + 1) * 2 + 1;
  const put = (id, x0, y0, x1, y1) => {
    if (pos.has(id)) return;
    const a = val(x0, y0), b = val(x1, y1), t = a < -1e5 || b < -1e5 ? 0.5 : (level - a) / (b - a || 1e-9);
    pos.set(id, [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]);
  };
  for (let y = -1; y < GH; y++) for (let x = -1; x < GW; x++) {
    const c = (val(x, y) > level ? 1 : 0) | (val(x + 1, y) > level ? 2 : 0) | (val(x + 1, y + 1) > level ? 4 : 0) | (val(x, y + 1) > level ? 8 : 0);
    if (c === 0 || c === 15) continue;
    const id = { T: H(x, y), B: H(x, y + 1), L: V(x, y), R: V(x + 1, y) };
    for (const s of CASES[c]) {
      for (const e of s) { if (e === 'T') put(id.T, x, y, x + 1, y); else if (e === 'B') put(id.B, x, y + 1, x + 1, y + 1); else if (e === 'L') put(id.L, x, y, x, y + 1); else put(id.R, x + 1, y, x + 1, y + 1); }
      next.set(id[s[0]], id[s[1]]);
    }
  }
  const loops = [];
  while (next.size) {
    const [s] = next.keys(); let c = s; const loop = [];
    while (next.has(c)) { const n = next.get(c); next.delete(c); loop.push(pos.get(c)); c = n; }
    if (loop.length > 5) loops.push(loop);
  }
  return loops;
}

export function smooth(pts, closed, times = 2) {
  let p = pts;
  for (let k = 0; k < times; k++) {
    const o = [], n = p.length;
    if (!closed) o.push(p[0]);
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = p[i], b = p[(i + 1) % n];
      o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    if (!closed) o.push(p[n - 1]);
    p = o;
  }
  return p;
}
export const trace = (path, pts, closed) => { pts.forEach((p, i) => (i ? path.lineTo(p[0], p[1]) : path.moveTo(p[0], p[1]))); if (closed) path.closePath(); };

export function loopPath(field, level, times = 2) {
  const p = new Path2D();
  for (const l of outlines(field, level)) trace(p, smooth(l, true, times), true);
  return p;
}

// Lines between patches of land that belong to different groups.
// group(site) gives any value; undefined means nobody lives there.
export function borders(owner, h, group) {
  const g = new Array(owner.length), seen = new Map();
  for (let i = 0; i < owner.length; i++) {
    if (h[i] <= 0 || owner[i] < 0) continue;
    const o = owner[i]; if (!seen.has(o)) seen.set(o, group(o));
    g[i] = seen.get(o);
  }
  const W = GW + 1, adj = new Map();
  const link = (a, b) => { (adj.get(a) || adj.set(a, []).get(a)).push(b); (adj.get(b) || adj.set(b, []).get(b)).push(a); };
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const i = at(x, y); if (g[i] === undefined) continue;
    if (x + 1 < GW && g[i + 1] !== undefined && g[i + 1] !== g[i]) link(y * W + x + 1, (y + 1) * W + x + 1);
    if (y + 1 < GH && g[i + GW] !== undefined && g[i + GW] !== g[i]) link((y + 1) * W + x, (y + 1) * W + x + 1);
  }
  const lines = [], used = new Set(), ek = (a, b) => (a < b ? a * 1e6 + b : b * 1e6 + a), pt = (n) => [(n % W) - 0.5, Math.floor(n / W) - 0.5];
  const walk = (s, n) => {
    const l = [s]; let p = s, c = n;
    for (;;) { used.add(ek(p, c)); l.push(c); const a = adj.get(c); if (a.length !== 2) break; const q = a[0] === p ? a[1] : a[0]; if (used.has(ek(c, q))) break; p = c; c = q; }
    return l;
  };
  for (const [n, a] of adj) if (a.length !== 2) for (const m of a) if (!used.has(ek(n, m))) lines.push(walk(n, m));
  for (const [n, a] of adj) if (!used.has(ek(n, a[0]))) lines.push(walk(n, a[0]));
  const path = new Path2D();
  for (const l of lines) {
    const raw = l.map(pt), closed = l[0] === l[l.length - 1] && l.length > 4;
    // take the stairs out before rounding the corners
    const mid = []; for (let i = 0; i + 1 < raw.length; i++) mid.push([(raw[i][0] + raw[i + 1][0]) / 2, (raw[i][1] + raw[i + 1][1]) / 2]);
    let pts = closed ? mid : [raw[0], ...mid, raw[raw.length - 1]];
    for (let k = 0; k < 3; k++) pts = pts.map((p, i) => { const a = closed ? pts[(i - 1 + pts.length) % pts.length] : pts[Math.max(0, i - 1)], b = closed ? pts[(i + 1) % pts.length] : pts[Math.min(pts.length - 1, i + 1)]; return i === 0 && !closed || i === pts.length - 1 && !closed ? p : [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4]; });
    trace(path, smooth(pts, closed, 1), closed);
  }
  return path;
}

export function blur(field, times = 1) {
  let a = Float32Array.from(field);
  for (let t = 0; t < times; t++) {
    const b = new Float32Array(a.length);
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
      let s = 0, w = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= GW || Y >= GH) continue; const k = (2 - Math.abs(dx)) * (2 - Math.abs(dy)); s += k * a[at(X, Y)]; w += k; }
      b[at(x, y)] = s / w;
    }
    a = b;
  }
  return a;
}
