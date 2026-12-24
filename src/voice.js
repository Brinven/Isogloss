// A voice, from first principles. A buzzing source (the vocal folds) goes
// through a chain of resonances (the mouth), with hiss added where the tongue
// or lips get close enough to make it. No recordings: these languages have
// never had a speaker.

import { F, isV, isC, isCoda, isGlide } from './phon.js';

export const SR = 24000;
const HOP = 60; // samples per control frame, 2.5 ms

// first three resonances of each vowel, for a low female voice
const VF = {
  i: [300, 2650, 3250], y: [300, 2050, 2550], ɨ: [330, 1750, 2700], u: [330, 780, 2600],
  e: [420, 2400, 3000], ø: [420, 1680, 2450], ə: [510, 1500, 2700], o: [440, 850, 2650],
  ɛ: [610, 2150, 2900], œ: [590, 1620, 2500], ɔ: [610, 960, 2650],
  æ: [830, 1950, 2750], a: [860, 1430, 2750], ɑ: [800, 1130, 2700],
};
// where each place of articulation pulls the resonances: [F2, F3, how much the next vowel shows through]
const LOC = {
  bil: [950, 2350, 0.45], lab: [1100, 2450, 0.45], den: [1450, 2650, 0.35], alv: [1800, 2850, 0.3],
  pos: [2000, 2700, 0.25], pal: [2450, 3150, 0.2], vel: [1700, 2450, 0.75], lvl: [720, 2350, 0.2], uvu: [1150, 2500, 0.4], glo: [1500, 2700, 1],
};
// the colour of the hiss: pairs of [centre, width, strength], then overall level
const HISS = {
  bil: [[1400, 2500, 0.3], [6500, 5000, 0.3], 0.2], lab: [[1500, 3200, 0.6], [6000, 6000, 0.24], 0.2], den: [[1700, 2600, 0.3], [5600, 4200, 0.4], 0.17],
  alv: [[4900, 1100, 0.3], [7300, 1700, 1], 0.62], pos: [[3000, 700, 0.9], [5000, 1700, 0.5], 0.6], pal: [[3500, 650, 0.8], [5600, 1800, 0.25], 0.42],
  vel: [[1600, 420, 1], [3900, 1300, 0.1], 0.6], lvl: [[900, 380, 1], [3000, 1200, 0.06], 0.55], uvu: [[1250, 330, 1], [2900, 900, 0.16], 0.66], latf: [[3300, 900, 0.7], [6400, 2400, 0.45], 0.48],
};
const BURST = {
  bil: [[900, 1300, 0.8], [2500, 3000, 0.15], 0.42], lab: [[1000, 1300, 0.8], [2500, 3000, 0.15], 0.4], alv: [[3900, 1500, 0.6], [6200, 2200, 0.8], 0.8],
  pal: [[3100, 700, 1], [5200, 1700, 0.3], 0.7], vel: [[1700, 420, 1], [4200, 1300, 0.16], 0.95], lvl: [[950, 380, 1], [2600, 1000, 0.1], 1.1], uvu: [[1250, 350, 1], [2900, 1000, 0.12], 1.2], glo: [[1500, 2000, 0.1], [4000, 3000, 0.1], 0.02],
};

// ---- break each sound into the small gestures it is made of ----
// a gesture: ms, voice, breath, hiss, hiss colour, resonances, damping, nasality, edge (how fast it switches, ms)
function gestures(w, i, vms, rate) {
  const s = w[i], f = F(s), prev = w[i - 1], next = w[i + 1];
  const vowelNear = (() => {
    for (const d of [1, 2, -1, 3, -2]) { const x = w[i + d]; if (isV(x)) return VF[F(x).ipa]; }
    return VF['ə'];
  })();
  const k = 1 / rate;
  if (f.v) {
    const t = VF[f.ipa];
    return [{ ms: vms, av: f.str || !w.some((x) => x[0] === 'ˈ') ? 1 : 0.8, ah: 0.02, af: 0, F: t, bw: f.nas ? 1.7 : 1, nas: f.nas ? 1 : 0, edge: 22, move: 58 }];
  }
  const [l2, l3, co] = LOC[f.place];
  const F2 = l2 + co * (vowelNear[1] - l2), F3 = l3 + Math.min(co, 0.4) * (vowelNear[2] - l3);
  const loc = (f1) => [f1, F2, F3];
  const velar = f.place === 'vel';
  const tint = (h) => (velar ? [[Math.max(1150, F2), h[0][1], h[0][2]], [F2 + 2100, h[1][1], h[1][2]], h[2]] : h);
  const fin = next === undefined, ini = prev === undefined, gem = next === s ? 1.0 : 1;
  const intoSon = next !== undefined && (isV(next) || F(next).man === 'glide' || F(next).man === 'lat' || F(next).man === 'rhot');
  switch (f.man) {
    case 'stop': {
      if (s === 'ʔ') return [{ ms: 48 * k, av: 0, ah: 0, af: 0, F: vowelNear, bw: 1, nas: 0, edge: 7, move: 30 }];
      const voiced = f.lar === 1, out = [];
      if (next === s) return [{ ms: 85 * k, av: voiced ? 0.16 : 0, ah: 0, af: 0, F: loc(220), bw: 2.2, nas: 0, edge: 9, move: 42, bar: voiced }];
      out.push({ ms: (voiced ? 58 : ini ? 45 : 72) * k, av: voiced ? 0.17 : 0, ah: 0, af: 0, F: loc(220), bw: 2.2, nas: 0, edge: 9, move: 42, bar: voiced });
      const b = tint(BURST[f.place] || BURST.alv);
      if (!intoSon && !fin) return out;
      out.push({ ms: f.lar === 3 ? 15 : 'vel lvl uvu'.includes(f.place) ? 12 : 9, av: voiced ? 0.2 : 0, ah: 0, af: b[2] * (voiced ? 0.55 : f.lar === 3 ? 1.25 : 0.9), hiss: b, F: loc(280), bw: 1.5, nas: 0, edge: 3, move: 30 });
      if (f.place === 'lvl') out.push({ ms: 36 * k, av: voiced ? 0.6 : 0.25, ah: voiced ? 0.03 : 0.2, af: 0, F: [330, 760, 2400], bw: 1.2, nas: 0, edge: 14, move: 40 });
      else if (f.lar === 2) out.push({ ms: 58 * k, av: 0, ah: 0.5, af: 0.05, hiss: b, F: [Math.max(500, vowelNear[0]), vowelNear[1], vowelNear[2]], bw: 1.8, nas: 0, edge: 12, move: 46 });
      else if (f.lar === 3) out.push({ ms: 38 * k, av: 0, ah: 0, af: 0, F: vowelNear, bw: 1, nas: 0, edge: 4, move: 30 });
      else if (!voiced) out.push({ ms: (fin ? 30 : f.place === 'vel' || f.place === 'uvu' ? 26 : 14) * k, av: 0, ah: fin ? 0.12 : 0.26, af: 0.04, hiss: b, F: [420, (F2 + vowelNear[1]) / 2, F3], bw: 1.7, nas: 0, edge: 8, move: 40 });
      return out;
    }
    case 'affr': {
      const voiced = f.lar === 1, h = HISS[f.place];
      return [
        { ms: 46 * k, av: voiced ? 0.15 : 0, ah: 0, af: 0, F: loc(220), bw: 2.2, nas: 0, edge: 8, move: 40, bar: voiced },
        { ms: (voiced ? 48 : 72) * k, av: voiced ? 0.28 : 0, ah: 0, af: h[2] * (voiced ? 0.7 : 1), hiss: h, F: loc(320), bw: 1.6, nas: 0, edge: 6, move: 44 },
        ...(f.lar === 3 ? [{ ms: 32 * k, av: 0, ah: 0, af: 0, F: vowelNear, bw: 1, nas: 0, edge: 5, move: 30 }] : []),
      ];
    }
    case 'fric': case 'latf': {
      if (s === 'h') return [{ ms: 66 * k, av: ini ? 0 : 0.12, ah: 0.5, af: 0, F: [Math.max(480, vowelNear[0]), vowelNear[1], vowelNear[2]], bw: 1.9, nas: 0, edge: 22, move: 40 }];
      const h = tint(f.man === 'latf' ? HISS.latf : HISS[f.place]), voiced = f.lar === 1;
      const weak = voiced && 'bil den vel pal lab'.includes(f.place);
      return [{ ms: (voiced ? 68 : fin ? 120 : 102) * k * gem, av: voiced ? (weak ? 0.5 : 0.36) : 0, ah: 0, af: h[2] * (voiced ? (weak ? 0.42 : 0.6) : 1), hiss: h, F: loc(voiced ? 300 : 350), bw: 1.7, nas: 0, edge: voiced ? 18 : 15, move: 50, bar: voiced && !weak }];
    }
    case 'nas': return [{ ms: (fin ? 110 : ini ? 105 : 82) * k * gem, av: 0.86, ah: 0, af: 0, F: [280, { bil: 1000, alv: 1500, pal: 2200, vel: 2000 }[f.place], { bil: 2200, alv: 2600, pal: 3000, vel: 2700 }[f.place]], bw: 1.9, nas: 1, edge: 20, move: { bil: 40, alv: 52, pal: 80, vel: 60 }[f.place] }];
    case 'lat': return [{ ms: (fin ? 95 : ini ? 98 : 76) * k * gem, av: 0.8, ah: 0, af: 0, F: f.place === 'pal' ? [310, 2250, 3000] : [370, fin ? 1050 : 1350, 2950], bw: 1.35, nas: 0, edge: 22, move: 46 }];
    case 'rhot': {
      if (f.place === 'uvu') return [{ ms: 72 * k, av: 0.5, ah: 0.04, af: 0.12, hiss: HISS.uvu, F: [500, 1120, 2450], bw: 1.8, nas: 0, edge: 18, move: 50 }];
      const tap = { ms: 21, av: 0.2, ah: 0, af: 0, F: [330, 1480, 2250], bw: 2, nas: 0, edge: 8, move: 34 }, open = { ms: 22, av: 0.72, ah: 0.02, af: 0, F: [450, 1450, 2150], bw: 1.4, nas: 0, edge: 9, move: 34 };
      if (ini) return [{ ...open, ms: 52, av: 0.66, F: [400, 1350, 1900], edge: 20, move: 50 }, tap];
      return next === s || (isC(prev) && F(prev).man === 'stop') ? [tap, open, tap] : isCoda(w, i) ? [open, tap, open] : [tap];
    }
    case 'glide': return [{ ms: (isV(prev) && !isV(next) ? 88 : 62) * k, av: 0.74, ah: 0.01, af: 0, F: s === 'j' ? [300, 2520, 3150] : [330, 720, 2450], bw: 1.15, nas: 0, edge: 24, move: 72 }];
  }
  throw new Error('cannot say ' + s);
}

// ---- the instrument ----
function render(gs, pitch, seed = 7) {
  let total = 0;
  const starts = gs.map((g) => { const t = total; total += g.ms; return t; });
  const nF = Math.ceil((total + 60) / 2.5), n = nF * HOP;
  const P = 17, tr = Array.from({ length: P }, () => new Float32Array(nF + 1));
  const quiet = [[1500, 1500, 0], [5000, 2500, 0], 0];
  const vec = (g) => { const h = g.hiss || quiet; return [g.av, g.ah, g.af, g.F[0], g.F[1], g.F[2], g.bw, g.nas, h[0][0], h[0][1], h[0][2], h[1][0], h[1][1], h[1][2], g.bar ? 1 : 0, 0, 0]; };
  const silent = { ms: 0, av: 0, ah: 0, af: 0, F: gs[0].F, bw: 1, nas: 0, edge: 12, move: 30 };
  const seq = [silent, ...gs, { ...silent, F: gs[gs.length - 1].F, edge: 40 }], bounds = [...starts, total], vs = seq.map(vec);
  // a hiss colour should already be in place before the hiss arrives
  for (let q = 1; q < vs.length; q++) if (!seq[q].hiss) for (let z = 8; z < 14; z++) vs[q][z] = (seq[q + 1] && seq[q + 1].hiss ? vs[q + 1] : vs[q - 1])[z];
  const sm = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
  for (let j = 0; j <= nF; j++) {
    const t = j * 2.5;
    let lo = 0; while (lo < bounds.length && bounds[lo] < t - 110) lo++;
    const v = vs[lo].slice();
    for (let b = lo; b < bounds.length && bounds[b] < t + 110; b++) {
      const A = seq[b], B = seq[b + 1], e = Math.min(A.edge, B.edge), m = Math.max(A.move, B.move);
      const ra = sm((t - bounds[b]) / e + 0.5), rf = sm((t - bounds[b]) / m + (A.av > 0.45 && B.av > 0.45 ? 0.5 : B.av > A.av ? 0.3 : 0.72));
      for (let q = 0; q < P; q++) { const r = q < 3 || q > 7 ? ra : q === 7 ? sm((t - bounds[b]) / 40 + 0.62) : rf; v[q] += (vs[b + 1][q] - v[q]) * r; }
    }
    for (let q = 0; q < P; q++) tr[q][j] = v[q];
  }

  const out = new Float32Array(n);
  let rs = seed * 7919 + 1;
  const rnd = () => { rs = (Math.imul(rs, 1664525) + 1013904223) | 0; return rs / 2147483648; };
  const T = 1 / SR, TP = 2 * Math.PI;
  // cascade: five mouth resonances + a nose pole and zero
  const y1 = new Float64Array(8), y2 = new Float64Array(8), A = new Float64Array(8), B = new Float64Array(8), C = new Float64Array(8);
  const coef = (q, f, bw) => { const r = Math.exp(-Math.PI * bw * T); C[q] = -r * r; B[q] = 2 * r * Math.cos(TP * f * T); A[q] = 1 - B[q] - C[q]; };
  let ph = 0, z1 = 0, z2 = 0, tilt = 0, last = 0, jit = 1, shim = 1, hp = 0, hpx = 0, prevU = 0, wander = 0, bl = 0;
  coef(3, 3950, 260); coef(4, 4950, 340);
  coef(5, 280, 90);
  let za = 1, zb = 0, zc = 0;
  for (let j = 0; j < nF; j++) {
    const g = (q) => tr[q][j], bw = g(6), nas = g(7);
    coef(0, Math.max(180, g(3) * (1 - 0.06 * nas) + 20 * nas), 62 * (1 + (bw - 1) * 0.5) + 30 * nas); coef(1, g(4), 85 * bw); coef(2, Math.max(g(5), g(4) + 220), 130 * bw);
    coef(6, g(8), g(9)); coef(7, g(11), g(12));
    { const fz = 280 + 230 * nas, r = Math.exp(-Math.PI * 95 * T), c = -r * r, b = 2 * r * Math.cos(TP * fz * T), a = 1 - b - c; za = 1 / a; zb = -b / a; zc = -c / a; }
    const av0 = g(0), ah0 = g(1), af0 = g(2), av1 = tr[0][j + 1], ah1 = tr[1][j + 1], af1 = tr[2][j + 1], g6 = g(10), g7 = g(13), bar = g(14);
    const f0a = pitch(j * 2.5), f0b = pitch((j + 1) * 2.5);
    for (let k = 0; k < HOP; k++) {
      const u = k / HOP, av = av0 + (av1 - av0) * u, ah = ah0 + (ah1 - ah0) * u, af = af0 + (af1 - af0) * u;
      const f0 = (f0a + (f0b - f0a) * u) * jit;
      ph += f0 * T;
      if (ph >= 1) { ph -= 1; wander = wander * 0.9 + rnd() * 0.1; jit = 1 + 0.004 * rnd() + 0.012 * wander; shim = 1 + 0.035 * rnd(); }
      // the folds open slowly and close fast; what we hear is mostly the closing
      const oq = 0.62, op = oq * 0.68;
      const flow = ph < op ? 0.5 * (1 - Math.cos((Math.PI * ph) / op)) : ph < oq ? Math.cos((Math.PI / 2) * ((ph - op) / (oq - op))) : 0;
      let src = (flow - prevU) * 14 * shim; prevU = flow;
      tilt += (src - tilt) * 0.52; src = tilt;
      const nz = rnd();
      const breath = nz * (ah * 0.95 + av * 0.016 * (0.35 + flow));
      let x = src * av * (1 - 0.45 * bar) + breath;
      // nose
      const zy = za * x + zb * z1 + zc * z2; z2 = z1; z1 = x; x = zy;
      let y = A[5] * x + B[5] * y1[5] + C[5] * y2[5]; y2[5] = y1[5]; y1[5] = y; x = y;
      for (let q = 4; q >= 0; q--) { y = A[q] * x + B[q] * y1[q] + C[q] * y2[q]; y2[q] = y1[q]; y1[q] = y; x = y; }
      // through a closed mouth only the lowest hum gets out
      if (bar > 0.02) { bl += (x - bl) * 0.07; x = x * (1 - bar) + bl * bar * 1.6; } else bl = x;
      let h = 0;
      if (af > 0.001) {
        const e = nz * af * (av > 0.1 ? 0.55 + 0.9 * flow : 1);
        const a6 = A[6] * e + B[6] * y1[6] + C[6] * y2[6]; y2[6] = y1[6]; y1[6] = a6;
        const a7 = A[7] * e + B[7] * y1[7] + C[7] * y2[7]; y2[7] = y1[7]; y1[7] = a7;
        // levelled by width so narrow and broad hisses come out equally loud
        h = a6 * g6 * hissGain(A[6]) + a7 * g7 * hissGain(A[7]);
        const d = h - last; last = h; h = 0.35 * h + 0.65 * d;
      }
      const o = x + h * 0.62;
      hp = 0.985 * (hp + o - hpx); hpx = o;
      out[j * HOP + k] = hp;
    }
  }
  return { out, starts, total };
}
const hissGain = (a) => 1.15 / Math.sqrt(a + 0.02);

function finish(x, level = 0.8) {
  let pk = 1e-6; for (const v of x) { const a = Math.abs(v); if (a > pk) pk = a; }
  const g = level / pk; for (let i = 0; i < x.length; i++) x[i] *= g;
  const fade = 240; for (let i = 0; i < fade; i++) { x[i] *= i / fade; x[x.length - 1 - i] *= i / fade; }
  return x;
}

const vowelMs = (w, i) => {
  const f = F(w[i]); let last = -1; w.forEach((s, q) => { if (isV(s)) last = q; });
  let ms = f.long ? 205 : f.ipa === 'ə' ? 72 : 112;
  if (f.str) ms *= 1.18;
  if (i === last) ms *= 1.32;
  return ms;
};

// Say words one after another. Returns samples and when each word starts and ends (ms).
export function speak(forms, { rate = 0.92, base = 188, gap = 90 } = {}) {
  const gs = [], marks = [], tones = [];
  let t = 0;
  forms.forEach((w, n) => {
    if (n) { gs.push({ ms: gap, av: 0, ah: 0, af: 0, F: VF['ə'], bw: 1, nas: 0, edge: 16, move: 40 }); t += gap; }
    const t0 = t, down = 1 - 0.05 * Math.min(4, n);
    for (let i = 0; i < w.length; i++) {
      const g = gestures(w, i, isV(w[i]) ? vowelMs(w, i) / rate : 0, rate), d = g.reduce((a, x) => a + x.ms, 0);
      if (isV(w[i])) tones.push([t + d * 0.35, base * down * (w[i][0] === 'ˈ' ? 1.2 : 0.98)]);
      gs.push(...g); t += d;
    }
    tones.push([t, base * down * (n === forms.length - 1 ? 0.76 : 0.92)]);
    marks.push([t0, t]);
  });
  const pitch = (ms) => { if (ms <= tones[0][0]) return tones[0][1] * 0.97; for (let i = 1; i < tones.length; i++) if (ms < tones[i][0]) { const u = (ms - tones[i - 1][0]) / (tones[i][0] - tones[i - 1][0]); return tones[i - 1][1] + (tones[i][1] - tones[i - 1][1]) * u * u * (3 - 2 * u); } return tones[tones.length - 1][1]; };
  const r = render(gs, pitch);
  return { samples: finish(r.out), marks, ms: r.total };
}

// Split a word into [start of syllable, vowel, end) indices.
export function syllables(w) {
  const vs = []; w.forEach((s, i) => { if (isV(s)) vs.push(i); });
  const cuts = [0];
  for (let k = 1; k < vs.length; k++) { let c = vs[k]; for (let i = vs[k - 1] + 1; i < vs[k]; i++) if (!isCoda(w, i)) { c = i; break; } cuts.push(c); }
  return vs.map((v, k) => ({ a: cuts[k], v, b: k + 1 < vs.length ? cuts[k + 1] : w.length, str: w[v][0] === 'ˈ', long: F(w[v]).long }));
}

// Fit a tune to however many syllables the words have left. Words that have
// worn short leave notes over, and the voice slides across them.
export function fitNotes(syls, notes) {
  const n = syls.length;
  let ns = notes.map(([d, b]) => [d, b]);
  while (ns.length < n) { let k = 0; for (let i = 1; i < ns.length; i++) if (ns[i][1] > ns[k][1] + 1e-6) k = i; const [d, b] = ns[k]; ns.splice(k, 1, [d, b / 2], [d, b / 2]); }
  const out = syls.map(() => []);
  const extra = ns.length - n, want = syls.map(() => 1);
  const rank = syls.map((s, i) => [(s.long ? 2 : 0) + (s.str ? 1.5 : 0) + (i === n - 1 ? 1 : 0) - i * 0.01, i]).sort((a, b) => b[0] - a[0]);
  for (let e = 0; e < extra; e++) want[rank[e % n][1]]++;
  let q = 0; want.forEach((c, i) => { for (let k = 0; k < c; k++) out[i].push(ns[q++]); });
  return out;
}

// Sing one line. notes: [[scale degree, beats], ...]
export function sing(forms, notes, scale, root, { beat = 640, seed = 7 } = {}) {
  const hz = (d) => { const o = Math.floor(d / 7), i = ((d % 7) + 7) % 7; return 440 * 2 ** ((root + scale[i] + 12 * o - 69) / 12); };
  const syl = forms.flatMap((w, n) => syllables(w).map((s) => ({ ...s, w, n })));
  const fit = fitNotes(syl, notes);
  const rate = 0.95, gs = [], marks = forms.map(() => [1e9, 0]), tones = [], sylMarks = [];
  // consonants come early so that vowels land on the beat
  const cons = syl.map((s) => { const on = [], co = []; for (let i = s.a; i < s.v; i++) on.push(...gestures(s.w, i, 0, rate)); for (let i = s.v + 1; i < s.b; i++) co.push(...gestures(s.w, i, 0, rate)); const len = (g) => g.reduce((a, x) => a + x.ms, 0); return { on, co, onMs: len(on), coMs: len(co) }; });
  let t = 0;
  syl.forEach((s, k) => {
    const c = cons[k], t0 = t; gs.push(...c.on); t += c.onMs;
    const len = fit[k].reduce((a, x) => a + x[1], 0) * beat, nextOn = k + 1 < syl.length ? cons[k + 1].onMs : 0;
    const vms = Math.max(95, len - c.coMs - nextOn), g = gestures(s.w, s.v, vms, rate);
    g.forEach((x) => { x.edge = Math.max(x.edge, 40); if (x.av) x.av = 0.95; });
    let q = t; const whole = fit[k].reduce((a, x) => a + x[1], 0);
    for (const [d, b] of fit[k]) { const m = (vms * b) / whole; tones.push([q, hz(d), m]); q += m; }
    gs.push(...g); t += vms; gs.push(...c.co); t += c.coMs;
    marks[s.n][0] = Math.min(marks[s.n][0], t0); marks[s.n][1] = t; sylMarks.push([t0, t]);
  });
  const pitch = (ms) => {
    let i = 0; while (i + 1 < tones.length && tones[i + 1][0] <= ms) i++;
    let f = tones[i][1]; const since = ms - tones[i][0];
    if (i > 0 && since < 75) { const u = Math.max(0, since) / 75; f = tones[i - 1][1] * (f / tones[i - 1][1]) ** (u * u * (3 - 2 * u)); }
    const vib = since > 220 ? Math.min(1, (since - 220) / 320) : 0;
    return f * (1 + 0.0085 * vib * Math.sin((2 * Math.PI * 5.1 * ms) / 1000)) * (1 + 0.0022 * Math.sin(ms / 173));
  };
  const r = render(gs, pitch, seed);
  return { samples: finish(r.out, 0.72), marks, sylMarks, ms: r.total };
}
