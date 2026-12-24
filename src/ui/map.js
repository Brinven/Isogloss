// The map. Everything is drawn in island units and scaled, so it stays sharp
// at any zoom.

import { GW, GH, at } from '../island.js';
import { famAt, wordAt, sizeAt, trackAt, nameAt, understanding, SLOT_RIVER, SLOT_PEAK, GENS } from '../sim.js';
import { loopPath, borders, smooth, trace, blur } from './geo.js';

export const lerp = (a, b, t) => a + (b - a) * t;
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const mix = (a, b, t) => { const x = hex(a), y = hex(b); return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], t))).join(',')})`; };

export function oklch(L, C, hDeg) {
  const h = (hDeg * Math.PI) / 180, a = C * Math.cos(h), b = C * Math.sin(h);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]
    .map((v) => Math.round(255 * Math.min(1, Math.max(0, v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055))));
}

//                day         night
const PAINT = {
  sea: ['#5ba4ab', '#0b2429'], ripple: ['#d9f0ec', '#2d5a5e'], coast: ['#17434b', '#05161a'],
  land: ['#f2f3e3', '#1a3b38'], b1: ['#ecedd6', '#1f423c'], b2: ['#e4e3c6', '#25483f'], b3: ['#dad6b6', '#2c4e43'], b4: ['#cfc8a9', '#355548'], b5: ['#fbfaf3', '#50695a'],
  river: ['#3f8d98', '#0f2f35'], ink: ['#10292e', '#e6ecd8'], halo: ['#f3f4df', '#13302f'], line: ['#10292e', '#d8e4c6'],
};
// overprint inks for families of words
export const INKS = [['#1f3fae', '#9db4ff'], ['#c4320f', '#ff9d80'], ['#0d6b3f', '#7fdba6'], ['#8b1a74', '#f09ae0'], ['#8a5600', '#f0c26a'], ['#00677a', '#7cdcec'], ['#5b3fb0', '#c2b0ff']];
const REST = ['#55605c', '#a7b5a9'];

export function makeMap(canvas) {
  const ctx = canvas.getContext('2d');
  const M = { view: { x: 0, y: 0, k: 1 }, night: 0, W: null, g: 0, layer: 'word', word: 0, sel: -1, hover: -1, lens: null, singing: null, ipa: false, spell: (f) => f.join(''), inset: { l: 0, r: 0, t: 0, b: 0 }, hits: [] };
  let geo = null, tintKey = '', tintCv = null, linePath = null, info = null, inkMap = new Map(), inkFor = '';
  const P = (k) => mix(PAINT[k][0], PAINT[k][1], M.night);

  M.setIsland = (isl) => {
    const sm = blur(isl.h, 1), land = Float32Array.from(sm), sd = Float32Array.from(isl.coast);
    for (let i = 0; i < land.length; i++) { if ((isl.h[i] > 0) !== (land[i] > 0)) land[i] = isl.h[i] > 0 ? 0.004 : -0.004; if (isl.h[i] <= 0) sd[i] = -sd[i]; }
    const s2 = blur(sd, 2), hi = blur(isl.h, 2);
    geo = { isl, land: loopPath(land, 0), bands: [0.12, 0.25, 0.4, 0.57, 0.76].map((l) => loopPath(hi, l)), ripples: [1.3, 2.8, 4.6, 6.8, 9.4].map((d) => loopPath(s2, -d)), rivers: [], streams: [] };
    const riv = (path) => { const p = smooth(path.map((q) => [q[0], q[1]]), false, 2); return { p, w: path[0][2] }; };
    geo.rivers = isl.rivers.map((r) => riv(r.path)); geo.streams = isl.streams.map(riv);
    // relief, lit from the north-west
    const K = 3, cv = document.createElement('canvas'); cv.width = GW * K; cv.height = GH * K;
    const c = cv.getContext('2d'), im = c.createImageData(cv.width, cv.height), rough = blur(isl.h, 1);
    const f = (x, y) => { x = Math.max(0, Math.min(GW - 1.001, x)); y = Math.max(0, Math.min(GH - 1.001, y)); const a = x | 0, b = y | 0, u = x - a, v = y - b; return (rough[at(a, b)] * (1 - u) + rough[at(a + 1, b)] * u) * (1 - v) + (rough[at(a, b + 1)] * (1 - u) + rough[at(a + 1, b + 1)] * u) * v; };
    for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) {
      const X = x / K - 0.5 + 0.5 / K, Y = y / K - 0.5 + 0.5 / K, e = 0.9, dx = f(X + e, Y) - f(X - e, Y), dy = f(X, Y + e) - f(X, Y - e);
      const s = (dx + dy) * 4.6, i = (y * cv.width + x) * 4, a = Math.min(0.5, Math.abs(s));
      const v = s > 0 ? [28, 44, 58] : [255, 252, 226];
      im.data[i] = v[0]; im.data[i + 1] = v[1]; im.data[i + 2] = v[2]; im.data[i + 3] = a * (s > 0 ? 120 : 190);
    }
    c.putImageData(im, 0, 0); geo.shade = cv;
    tintKey = '';
  };
  M.fit = () => {
    const w = canvas.clientWidth - M.inset.l - M.inset.r, h = canvas.clientHeight - M.inset.t - M.inset.b, isl = geo.isl;
    let x0 = GW, x1 = 0, y0 = GH, y1 = 0;
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) if (isl.h[at(x, y)] > 0) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const k = Math.min(w / (x1 - x0 + 20), h / (y1 - y0 + 12));
    M.view = { k, x: M.inset.l + w / 2 - ((x0 + x1) / 2) * k, y: M.inset.t + h / 2 - ((y0 + y1) / 2) * k };
    M.base = k;
  };
  const sx = (x) => x * M.view.k + M.view.x, sy = (y) => y * M.view.k + M.view.y;
  M.toScreen = (s) => [sx(s.x), sy(s.y)];

  // Words of one origin keep one ink for the whole three thousand years.
  M.inks = () => {
    const key = M.W.seed + '/' + M.word + '/' + (M.W.done ? 1 : 0);
    if (inkFor === key) return inkMap;
    const n = new Map(), S = M.W.island.sites;
    for (const s of S) { const h = M.W.hist[s.id][M.word]; if (!h) continue; for (let i = 0; i < h.length; i++) if (h[i][1]) { const len = (i + 1 < h.length ? h[i + 1][0] : GENS + 1) - h[i][0]; n.set(h[i][1].cog, (n.get(h[i][1].cog) || 0) + len * (0.4 + h[i][0] / GENS)); } }
    inkMap = new Map([...n].sort((a, b) => b[1] - a[1]).slice(0, INKS.length).map(([c], i) => [c, i])); inkFor = key;
    return inkMap;
  };
  M.inkOf = (cog) => { const i = M.inks().get(cog); return i === undefined ? REST : INKS[i]; };

  M.speechColour = (s, g, L = 0.66, C = 0.13) => {
    const f = famAt(M.W, s, g), t = trackAt(M.W.tint[s], g) || [0, 0];
    const hue = [138, 262, 38][f] + Math.max(-1, Math.min(1, t[0] / 5.5)) * [22, 74, 26][f];
    return oklch(L + Math.max(-1, Math.min(1, t[1] / 5.5)) * 0.1, C, hue);
  };

  const buildTint = () => {
    const W = M.W, g = M.g, S = W.island.sites, key = [W.seed, W.done, g, M.layer, M.layer === 'word' ? M.word : '', M.layer === 'speech' ? M.sel : '', M.lens ? M.lens.id : '', M.night > 0.5].join('|');
    if (key === tintKey) return;
    tintKey = key;
    const n0 = S.reduce((a, s) => { const w = famAt(W, s.id, g) >= 0 && wordAt(W, s.id, M.word, g); if (w) a.set(w.cog, (a.get(w.cog) || 0) + 1); return a; }, new Map()), all = [...n0.values()].reduce((a, b) => a + b, 0);
    const col = new Map(), grp = new Map(), n = M.night > 0.5 ? 1 : 0; info = { pct: new Map() };
    for (const s of S) {
      const f = famAt(W, s.id, g); if (f < 0) continue;
      if (M.lens) { const has = M.lens.adopt[s.id] !== undefined && M.lens.adopt[s.id] <= g; col.set(s.id, has ? [...hex(INKS[1][n]), 105] : [90, 100, 96, 26]); grp.set(s.id, has); }
      else if (M.layer === 'word') { const w = wordAt(W, s.id, M.word, g); if (w) { const known = M.inks().has(w.cog); col.set(s.id, [...hex(M.inkOf(w.cog)[n]), known ? (n0.get(w.cog) > all * 0.45 ? 46 : 92) : 40]); grp.set(s.id, w.cog); } }
      else if (M.sel >= 0 && famAt(W, M.sel, g) >= 0) { const u = understanding(W, M.sel, s.id, g); info.pct.set(s.id, u); col.set(s.id, [...hex(INKS[0][n]), 12 + 168 * u ** 0.8]); grp.set(s.id, u > 0.66 ? 2 : u > 0.33 ? 1 : 0); }
      else { col.set(s.id, [...M.speechColour(s.id, g, n ? 0.6 : 0.62, 0.15), 140]); grp.set(s.id, f); }
    }
    if (!tintCv) { tintCv = document.createElement('canvas'); tintCv.width = GW; tintCv.height = GH; }
    const c = tintCv.getContext('2d'), im = c.createImageData(GW, GH), { owner, h } = W.island;
    for (let i = 0; i < owner.length; i++) {
      let o = owner[i];
      // carry colour a little way out to sea so the edge never looks washed
      if (o < 0) { const x = i % GW, y = (i / GW) | 0; for (let d = 1; d < 3 && o < 0; d++) for (const [a, b] of [[d, 0], [-d, 0], [0, d], [0, -d], [d, d], [-d, -d], [d, -d], [-d, d]]) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < GW && Y < GH && owner[at(X, Y)] >= 0) { o = owner[at(X, Y)]; break; } } }
      const q = col.get(o); if (!q) continue;
      im.data[i * 4] = q[0]; im.data[i * 4 + 1] = q[1]; im.data[i * 4 + 2] = q[2]; im.data[i * 4 + 3] = q[3];
    }
    c.putImageData(im, 0, 0);
    linePath = borders(owner, h, (s) => grp.get(s));
  };

  M.draw = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1), cw = canvas.clientWidth, ch = canvas.clientHeight;
    if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) { canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = P('sea'); ctx.fillRect(0, 0, cw, ch);
    if (!geo) return;
    const { k, x, y } = M.view, W = M.W, g = M.g;
    const world = () => ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * x, dpr * y);
    world(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    geo.ripples.forEach((p, i) => { ctx.strokeStyle = P('ripple'); ctx.globalAlpha = [0.85, 0.6, 0.42, 0.27, 0.15][i]; ctx.lineWidth = [1.3, 1.1, 1, 0.9, 0.8][i] / k; ctx.stroke(p); });
    ctx.globalAlpha = 1;
    ctx.fillStyle = P('land'); ctx.fill(geo.land, 'evenodd');
    ctx.save(); ctx.clip(geo.land, 'evenodd');
    geo.bands.forEach((p, i) => { ctx.fillStyle = P('b' + (i + 1)); ctx.fill(p, 'evenodd'); });
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.globalAlpha = 1 - 0.45 * M.night; ctx.drawImage(geo.shade, -0.5, -0.5, GW, GH); ctx.globalAlpha = 1;
    if (W) { buildTint(); ctx.globalAlpha = 1 - 0.35 * M.night; ctx.drawImage(tintCv, -0.5, -0.5, GW, GH); ctx.globalAlpha = 1; }
    ctx.strokeStyle = P('river');
    for (const r of [...geo.streams, ...geo.rivers]) { const n = r.p.length; const big = Math.min(0.8, 0.2 + Math.sqrt(r.w) / 46); for (let part = 0; part < 4; part++) { const a = Math.floor((n * part) / 4), b = Math.min(n, Math.floor((n * (part + 1)) / 4) + 1); const q = new Path2D(); trace(q, r.p.slice(a, b), false); ctx.lineWidth = Math.max(big * (1 - part * 0.24), 0.7 / k); ctx.stroke(q); } }
    if (W && linePath) {
      ctx.strokeStyle = M.lens ? mix(INKS[1][0], INKS[1][1], M.night) : P('line'); ctx.lineWidth = (M.lens ? 2.8 : 1.5) / k; ctx.globalAlpha = M.lens ? 1 : 0.62; ctx.stroke(linePath); ctx.globalAlpha = 1;
    }
    ctx.restore();
    ctx.strokeStyle = P('coast'); ctx.lineWidth = 1.25 / k; ctx.stroke(geo.land);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (W) drawPlaces(W, g, cw, ch);
  };

  const drawPlaces = (W, g, cw, ch) => {
    const S = W.island.sites, z = M.view.k / (M.base || M.view.k), narrow = cw < 640;
    const boxes = [], free = (b) => boxes.every((o) => b[0] >= o[2] || b[2] <= o[0] || b[1] >= o[3] || b[3] <= o[1]);
    M.hits = [];
    const live = S.filter((s) => famAt(W, s.id, g) >= 0).map((s) => ({ s, size: sizeAt(W, s.id, g) }));
    // lamps
    if (M.night > 0.02) for (const { s, size } of live) {
      const [X, Y] = M.toScreen(s), on = M.singing ? (M.singing.site === s.id ? 1 : 0.4) : 0.7, r = (15 + 8 * size) * (M.singing && M.singing.site === s.id ? 3.4 : 1);
      const gr = ctx.createRadialGradient(X, Y, 0, X, Y, r);
      gr.addColorStop(0, `rgba(255,226,163,${0.62 * on * M.night})`); gr.addColorStop(0.35, `rgba(255,214,140,${0.2 * on * M.night})`); gr.addColorStop(1, 'rgba(255,214,140,0)');
      ctx.fillStyle = gr; ctx.fillRect(X - r, Y - r, 2 * r, 2 * r);
    }
    for (const s of S) {
      const f = famAt(W, s.id, g), [X, Y] = M.toScreen(s);
      if (f < 0) { if (W.fam[s.id].length && W.fam[s.id][0][0] <= g) { ctx.strokeStyle = P('ink'); ctx.globalAlpha = 0.45; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(X - 3, Y - 3); ctx.lineTo(X + 3, Y + 3); ctx.moveTo(X + 3, Y - 3); ctx.lineTo(X - 3, Y + 3); ctx.stroke(); ctx.globalAlpha = 1; } continue; }
      const r = (1.7 + 0.75 * Math.sqrt(sizeAt(W, s.id, g))) * (narrow ? 0.9 : 1) * Math.min(1.6, z ** 0.4), act = s.id === M.sel || s.id === M.hover;
      ctx.beginPath(); ctx.arc(X, Y, r, 0, 7); ctx.fillStyle = M.night > 0.5 ? '#ffe7b4' : P('ink'); ctx.fill();
      if (act) { ctx.beginPath(); ctx.arc(X, Y, r + 4, 0, 7); ctx.strokeStyle = mix(INKS[1][0], '#ffe7b4', M.night); ctx.lineWidth = 2.4; ctx.stroke(); }
      M.hits.push({ s: s.id, x: X, y: Y, b: null });
      boxes.push([X - r - 1, Y - r - 1, X + r + 1, Y + r + 1]);
    }
    if (M.singing) return;
    ctx.textBaseline = 'alphabetic';
    const put = (text, font, color, X, Y, size, opts, must) => {
      ctx.font = font; const w = ctx.measureText(text).width, h = size;
      for (const [dx, dy, al] of opts) {
        const x0 = X + dx - (al === 'c' ? w / 2 : al === 'r' ? w : 0), y0 = Y + dy, b = [x0 - 2, y0 - h * 0.74, x0 + w + 2, y0 + h * 0.24];
        if (b[0] < 2 || b[2] > cw - 2 || b[1] < 2) continue;
        if (!must && !free(b)) continue;
        ctx.lineWidth = 3.4; ctx.strokeStyle = P('halo'); ctx.globalAlpha = 0.82; ctx.lineJoin = 'round'; ctx.strokeText(text, x0, y0); ctx.globalAlpha = 1;
        ctx.fillStyle = color; ctx.fillText(text, x0, y0); boxes.push(b); return b;
      }
      return null;
    };
    const order = live.sort((a, b) => (b.s.id === M.sel) - (a.s.id === M.sel) || (b.s.id === M.hover) - (a.s.id === M.hover) || b.size - a.size);
    for (const { s } of order) {
      const [X, Y] = M.toScreen(s); if (X < -60 || Y < -30 || X > cw + 60 || Y > ch + 30) continue;
      const act = s.id === M.sel || s.id === M.hover, word = M.layer === 'word' && !M.lens;
      let text, color = P('ink'), size, face;
      if (word) { const w = wordAt(W, s.id, M.word, g); if (!w) continue; text = M.spell(w.form); const c = M.inkOf(w.cog); color = mix(c[0], c[1], M.night); size = (narrow ? 14 : 17) * Math.min(1.5, z ** 0.45); face = 'Isogloss Serif'; }
      else { const n = nameAt(W, s.id, g); if (!n) continue; text = M.name(n.form); if (info && info.pct.size && s.id !== M.sel) text += ' ' + Math.round(100 * (info.pct.get(s.id) || 0)) + '%'; size = (narrow ? 12.5 : 14) * Math.min(1.5, z ** 0.45); face = 'Isogloss Serif'; }
      const d = 6 + size * 0.25, b = put(text, `${act ? 'bold ' : ''}${size}px "${face}", "Gentium Plus", Cambria, serif`, color, X, Y, size, [[d, size * 0.3, 'l'], [-d, size * 0.3, 'r'], [0, -d, 'c'], [0, d + size * 0.62, 'c'], [d * 0.7, -d * 0.6, 'l'], [-d * 0.7, -d * 0.6, 'r'], [d * 0.7, d + size * 0.3, 'l'], [-d * 0.7, d + size * 0.3, 'r']], act);
      const hit = M.hits.find((q) => q.s === s.id); if (hit) hit.b = b;
    }
    // names of rivers and mountains
    if (M.layer === 'speech' && !M.lens) {
      const isl = W.island, biggest = (slot, ids) => ids.filter((i) => famAt(W, i, g) >= 0 && wordAt(W, i, slot, g)).sort((a, b) => sizeAt(W, b, g) - sizeAt(W, a, g))[0];
      M.lands = [];
      const label = (slot, ids, X, Y, ang, size, col) => {
        const s = biggest(slot, ids); if (s === undefined) return;
        const text = M.name(wordAt(W, s, slot, g).form); ctx.font = `italic ${size}px "Isogloss Serif", Cambria, serif`; const w = ctx.measureText(text).width, c = Math.abs(Math.cos(ang)), q = Math.abs(Math.sin(ang)), hw = (w * c + size * q) / 2, hh = (w * q + size * c) / 2, b = [X - hw, Y - hh, X + hw, Y + hh];
        if (!free(b)) return false;
        ctx.save(); ctx.translate(X, Y); ctx.rotate(ang); ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = P('halo'); ctx.globalAlpha = 0.75; ctx.strokeText(text, 0, size * 0.3); ctx.globalAlpha = 1; ctx.fillStyle = col; ctx.fillText(text, 0, size * 0.3); ctx.restore(); ctx.textAlign = 'left';
        boxes.push(b); M.lands.push({ slot, s, b }); return true;
      };
      const blue = mix('#0d5a68', '#8fd0d6', M.night);
      isl.rivers.forEach((r, i) => { const p = geo.rivers[i].p, ids = S.filter((s) => s.rivers.has(r.id)).map((s) => s.id); for (const f of [0.4, 0.55, 0.28, 0.7, 0.85, 0.15]) { const j = Math.floor(p.length * f), a = p[Math.max(0, j - 6)], b = p[Math.min(p.length - 1, j + 6)]; let an = Math.atan2(b[1] - a[1], b[0] - a[0]); if (an > Math.PI / 2) an -= Math.PI; if (an < -Math.PI / 2) an += Math.PI; if (label(SLOT_RIVER + r.id, ids, sx(p[j][0]) - Math.sin(an) * -9, sy(p[j][1]) - Math.cos(an) * 9, an, 14 * Math.min(1.5, z ** 0.4), blue) !== false) break; } });
      isl.peaks.forEach((p) => { const X = sx(p.x), Y = sy(p.y); ctx.fillStyle = P('ink'); ctx.beginPath(); ctx.moveTo(X, Y - 6); ctx.lineTo(X + 5, Y + 3); ctx.lineTo(X - 5, Y + 3); ctx.fill(); label(SLOT_PEAK + p.id, S.filter((s) => s.peaks.has(p.id)).map((s) => s.id), X, Y + 13, 0, 14 * Math.min(1.5, z ** 0.4), P('ink')); });
    }
  };
  M.pick = (px, py) => {
    for (const h of M.hits) if (h.b && px >= h.b[0] && px <= h.b[2] && py >= h.b[1] - 2 && py <= h.b[3] + 2) return h.s;
    let best = -1, bd = 22; for (const h of M.hits) { const d = Math.hypot(h.x - px, h.y - py); if (d < bd) { bd = d; best = h.s; } }
    return best;
  };
  M.pickLand = (px, py) => (M.layer === 'speech' && M.lands ? M.lands.find((l) => px >= l.b[0] && px <= l.b[2] && py >= l.b[1] && py <= l.b[3]) : null);
  return M;
}
