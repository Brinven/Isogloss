// The ground everything happens on. Mountains and open sea keep people apart,
// and being kept apart is most of what makes one language into two.

import { makeRng } from './rng.js';

export const GW = 224, GH = 152;
const N = GW * GH;
export const at = (x, y) => y * GW + x;

function makeNoise(rng) {
  const perm = new Uint8Array(512), p = rng.shuffle([...Array(256).keys()]);
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  const grad = Array.from({ length: 256 }, () => { const a = rng.next() * Math.PI * 2; return [Math.cos(a), Math.sin(a)]; });
  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const g = (ix, iy) => { const q = grad[perm[(ix & 255) + perm[iy & 255]]]; return q[0] * (x - ix) + q[1] * (y - iy); };
    const u = fade(xf), v = fade(yf);
    const a = g(xi, yi), b = g(xi + 1, yi), c = g(xi, yi + 1), d = g(xi + 1, yi + 1);
    return (a + u * (b - a)) * (1 - v) + (c + u * (d - c)) * v;
  };
}

class Heap {
  constructor() { this.k = []; this.v = []; }
  get size() { return this.k.length; }
  push(key, val) {
    const { k, v } = this; let i = k.length; k.push(key); v.push(val);
    while (i > 0) { const p = (i - 1) >> 1; if (k[p] <= key) break; k[i] = k[p]; v[i] = v[p]; i = p; }
    k[i] = key; v[i] = val;
  }
  pop() {
    const { k, v } = this, top = [k[0], v[0]], lk = k.pop(), lv = v.pop(), n = k.length;
    if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && k[c + 1] < k[c]) c++; if (k[c] >= lk) break; k[i] = k[c]; v[i] = v[c]; i = c; } k[i] = lk; v[i] = lv; }
    return top;
  }
}

const NB = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];

export function makeIsland(seed) {
  const rng = makeRng(seed + '/island');
  const noise = makeNoise(rng);
  const fbm = (x, y, o) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * noise(x * f, y * f); a *= 0.5; f *= 2.03; } return s; };
  const h = new Float32Array(N);

  // a few overlapping lobes strung along a bent spine
  const ang = rng.range(-0.5, 0.5), bend = rng.range(-0.75, 0.75), lobes = [];
  const n = rng.int(4, 6);
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0 : (i / (n - 1)) * 2 - 1;
    lobes.push({ x: GW / 2 + Math.cos(ang) * t * GW * 0.31 + rng.range(-7, 7), y: GH / 2 + Math.sin(ang) * t * GH * 0.3 + bend * (t * t - 0.4) * GH * 0.3 + rng.range(-9, 9), r: rng.range(20, 34) * (1.12 - 0.3 * Math.abs(t)) });
  }
  const sx = rng.range(0, 90), sy = rng.range(0, 90);
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const wx = x + 15 * fbm(x / 36 + sx, y / 36 + sy, 3), wy = y + 15 * fbm(x / 36 + sy + 40, y / 36 + sx, 3);
    let m = 0;
    for (const l of lobes) { const d2 = ((wx - l.x) ** 2 + (wy - l.y) ** 2) / (l.r * l.r); m += Math.exp(-d2 * 0.9); }
    const edge = Math.min(x, GW - 1 - x, y, GH - 1 - y) / 15;
    m = Math.min(1.25, m) - (edge < 1 ? (1 - edge) ** 2 * 1.6 : 0);
    // a ridge along the spine, broken by passes
    let sd = 1e9;
    for (let i = 0; i + 1 < lobes.length; i++) {
      const a = lobes[i], b = lobes[i + 1], dx = b.x - a.x, dy = b.y - a.y;
      const t = Math.max(0, Math.min(1, ((wx - a.x) * dx + (wy - a.y) * dy) / (dx * dx + dy * dy)));
      sd = Math.min(sd, Math.hypot(wx - a.x - t * dx, wy - a.y - t * dy));
    }
    const pass = 0.55 + 0.9 * fbm(x / 26 + 7, y / 26 + 3, 2);
    const ridge = Math.exp(-((sd / 9.5) ** 2)) * Math.max(0, pass) * (1 - Math.abs(fbm(x / 12 + 20, y / 12, 3)) * 1.1);
    h[at(x, y)] = m * 0.62 - 0.33 + 0.36 * fbm(x / 21 + sx, y / 21, 5) + Math.max(0, m - 0.35) * ridge * 0.95;
  }

  // sea level by share of land, so every island is a comparable size
  const sorted = Float32Array.from(h).sort();
  const sea = sorted[Math.floor(N * (1 - rng.range(0.33, 0.37)))];
  const top = sorted[N - 40];
  for (let i = 0; i < N; i++) h[i] = h[i] >= sea ? ((h[i] - sea) / (top - sea)) ** 1.25 + 0.0015 : (h[i] - sea) / (sea - sorted[0]);

  // drown specks, keep islets big enough for a village
  const comp = new Int32Array(N).fill(-1), sizes = [];
  for (let i = 0; i < N; i++) {
    if (h[i] <= 0 || comp[i] >= 0) continue;
    const st = [i], id = sizes.length; comp[i] = id; let c = 0;
    while (st.length) { const q = st.pop(); c++; const x = q % GW, y = (q / GW) | 0; for (let k = 0; k < 4; k++) { const X = x + NB[k][0], Y = y + NB[k][1]; if (X < 0 || Y < 0 || X >= GW || Y >= GH) continue; const j = at(X, Y); if (h[j] > 0 && comp[j] < 0) { comp[j] = id; st.push(j); } } }
    sizes.push(c);
  }
  for (let i = 0; i < N; i++) if (comp[i] >= 0 && sizes[comp[i]] < 26) { h[i] = -0.02; comp[i] = -1; }

  // rivers: raise pits until everything drains to the sea, then follow the water down
  // a little roughness, so water wanders instead of running in ruled lines
  const rough = Float64Array.from(h, (v) => (v > 0 ? v + 0.055 * rng.next() * Math.min(1, 0.25 + v * 3) : v));
  const fill = Float64Array.from(rough), down = new Int32Array(N).fill(-1), seen = new Uint8Array(N), heap = new Heap(), order = [];
  for (let i = 0; i < N; i++) if (h[i] <= 0) { seen[i] = 1; const x = i % GW, y = (i / GW) | 0; if (NB.some(([dx, dy]) => { const X = x + dx, Y = y + dy; return X >= 0 && Y >= 0 && X < GW && Y < GH && h[at(X, Y)] > 0; })) heap.push(0, i); }
  while (heap.size) {
    const [, i] = heap.pop(); order.push(i);
    const x = i % GW, y = (i / GW) | 0;
    for (const [dx, dy] of NB) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= GW || Y >= GH) continue; const j = at(X, Y); if (seen[j]) continue; seen[j] = 1; down[j] = i; fill[j] = Math.max(rough[j], fill[i] + 1e-5); heap.push(fill[j], j); }
  }
  const flow = new Float32Array(N);
  for (let k = order.length - 1; k >= 0; k--) { const i = order[k]; if (h[i] > 0) { flow[i] += 1 + 2.2 * Math.max(0, h[i]); if (down[i] >= 0) flow[down[i]] += flow[i]; } }
  const up = Array.from({ length: N }, () => null);
  for (let i = 0; i < N; i++) if (h[i] > 0 && down[i] >= 0) (up[down[i]] ||= []).push(i);
  const mouths = [];
  for (let i = 0; i < N; i++) if (h[i] > 0 && down[i] >= 0 && h[down[i]] <= 0) mouths.push(i);
  mouths.sort((a, b) => flow[b] - flow[a]);
  const rivers = [], riverAt = new Int16Array(N).fill(-1);
  for (const m of mouths) {
    if (rivers.length >= 8 || flow[m] < 60) break;
    const path = [down[m], m]; let c = m;
    for (;;) { const u = up[c]; if (!u) break; let b = -1; for (const j of u) if (b < 0 || flow[j] > flow[b]) b = j; if (flow[b] < 9) break; path.push(b); c = b; }
    if (path.length < 13) continue;
    const id = rivers.length;
    path.forEach((c2) => { riverAt[c2] = id; });
    rivers.push({ id, path: path.map((c2) => [c2 % GW, (c2 / GW) | 0, flow[c2]]), size: flow[m] });
  }
  // tributaries, drawn but not named
  const streams = [], taken = Uint8Array.from(riverAt, (v) => (v >= 0 ? 1 : 0));
  for (let i = 0; i < N; i++) {
    if (h[i] <= 0 || flow[i] < 34 || riverAt[i] >= 0) continue;
    if (down[i] >= 0 && riverAt[down[i]] >= 0) { const path = [down[i], i]; let c = i; for (;;) { const u = up[c]; if (!u) break; let b = -1; for (const j of u) if (b < 0 || flow[j] > flow[b]) b = j; if (flow[b] < 9) break; path.push(b); c = b; } const crowd = path.slice(4).filter((c2) => { const X = c2 % GW, Y = (c2 / GW) | 0; for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (h[at(X + dx, Y + dy)] > 0 && taken[at(X + dx, Y + dy)]) return true; return false; }).length;
      if (path.length > 9 && crowd < path.length * 0.35) { path.forEach((c2) => { taken[c2] = 1; }); streams.push(path.map((c2) => [c2 % GW, (c2 / GW) | 0, flow[c2]])); } }
  }

  // distance from the coast, both ways
  const coast = new Float64Array(N).fill(1e9), q = new Heap();
  for (let i = 0; i < N; i++) { const x = i % GW, y = (i / GW) | 0, land = h[i] > 0; for (let k = 0; k < 4; k++) { const X = x + NB[k][0], Y = y + NB[k][1]; if (X < 0 || Y < 0 || X >= GW || Y >= GH) continue; if ((h[at(X, Y)] > 0) !== land) { coast[i] = 0.5; q.push(0.5, i); break; } } }
  while (q.size) { const [d, i] = q.pop(); if (d > coast[i]) continue; const x = i % GW, y = (i / GW) | 0; for (const [dx, dy, w] of NB) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= GW || Y >= GH) continue; const j = at(X, Y); if (d + w < coast[j]) { coast[j] = d + w; q.push(d + w, j); } } }

  const peaks = [];
  const cand = [...Array(N).keys()].filter((i) => h[i] > 0.62).sort((a, b) => h[b] - h[a]);
  for (const i of cand) { const x = i % GW, y = (i / GW) | 0; if (peaks.length < 4 && peaks.every((p) => Math.hypot(p.x - x, p.y - y) > 26)) peaks.push({ id: peaks.length, x, y, h: h[i] }); }

  // places a village could stand
  const sites = [], tries = [];
  for (let i = 0; i < N; i++) {
    if (h[i] <= 0.004 || h[i] > 0.6) continue;
    let s = 0.4 + rng.next();
    if (coast[i] < 3) s += 0.5;
    if (riverAt[i] >= 0) s += 0.75;
    if (h[i] > 0.34) s -= 0.55;
    if (flow[i] > 16) s += 0.25;
    if (coast[i] < 1) s -= 0.35;
    tries.push([s, i]);
  }
  tries.sort((a, b) => b[0] - a[0]);
  for (const [, i] of tries) {
    const x = i % GW, y = (i / GW) | 0, gap = 10.6 + 5 * h[i];
    if (sites.length >= 66) break;
    if (sites.every((s) => Math.hypot(s.x - x, s.y - y) >= gap)) {
      let river = -1;
      for (let dy = -2; dy <= 2 && river < 0; dy++) for (let dx = -2; dx <= 2; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < GW && Y < GH && riverAt[at(X, Y)] >= 0) { river = riverAt[at(X, Y)]; break; } }
      sites.push({ id: sites.length, x, y, h: h[i], coast: coast[i] < 3.2, river, cell: i });
    }
  }

  // the effort of getting anywhere, on a half-size grid
  const W2 = GW >> 1, H2 = GH >> 1, cost = new Float32Array(W2 * H2), wet = new Uint8Array(W2 * H2);
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    let land = 0, hh = 0, cs = 1e9;
    for (let k = 0; k < 4; k++) { const j = at(x * 2 + (k & 1), y * 2 + (k >> 1)); if (h[j] > 0) { land++; hh += h[j]; } cs = Math.min(cs, coast[j]); }
    const j = y * W2 + x;
    if (land >= 2) { const e = hh / land; cost[j] = 2 * (0.9 + 11 * Math.max(0, e - 0.22) ** 1.35); } else { wet[j] = 1; cost[j] = 2 * (cs < 7 ? 0.62 : 0.8 + 0.11 * (cs - 7)); }
  }
  const EMBARK = 5, LIMIT = 64;
  const travel = sites.map((s) => {
    const d = new Float64Array(W2 * H2).fill(1e9), hp = new Heap(), s0 = (s.y >> 1) * W2 + (s.x >> 1);
    d[s0] = 0; hp.push(0, s0);
    while (hp.size) {
      const [c, i] = hp.pop(); if (c > d[i]) continue; if (c > LIMIT) break;
      const x = i % W2, y = (i / W2) | 0;
      for (const [dx, dy, w] of NB) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W2 || Y >= H2) continue; const j = Y * W2 + X, nc = c + (w * (cost[i] + cost[j])) / 2 + (wet[i] !== wet[j] ? EMBARK : 0); if (nc < d[j]) { d[j] = nc; hp.push(nc, j); } }
    }
    return d;
  });
  const cost2 = sites.map((a) => sites.map((b) => travel[a.id][(b.y >> 1) * W2 + (b.x >> 1)]));

  // which village each patch of land belongs to
  const owner = new Int16Array(N).fill(-1), od = new Float64Array(N).fill(1e9), oh = new Heap();
  for (const s of sites) { od[s.cell] = 0; owner[s.cell] = s.id; oh.push(0, s.cell); }
  while (oh.size) {
    const [c, i] = oh.pop(); if (c > od[i]) continue;
    const x = i % GW, y = (i / GW) | 0;
    for (const [dx, dy, w] of NB) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= GW || Y >= GH) continue; const j = at(X, Y); if (h[j] <= 0) continue; const nc = c + w * (1 + 9 * Math.max(0, h[j] - 0.2) + (riverAt[j] >= 0 ? 0.6 : 0)); if (nc < od[j]) { od[j] = nc; owner[j] = owner[i]; oh.push(nc, j); } }
  }
  // Who shares a border, for drawing lines between them
  for (const s of sites) { s.rivers = new Set(); s.peaks = new Set(); }
  for (const r of rivers) for (const [x, y] of r.path) { const o = owner[at(x, y)]; if (o >= 0) sites[o].rivers.add(r.id); }
  for (const p of peaks) { const near = sites.slice().sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)).slice(0, 5); near.forEach((s) => s.peaks.add(p.id)); }

  return { seed, h, coast, rivers, streams, peaks, sites, owner, cost: cost2, comp };
}
