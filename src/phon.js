// The mouth. Every sound is a bundle of features, so a sound change can say
// "voiced stops between vowels" instead of listing letters.
//
// A word is an array of segment strings. A vowel may carry a stress mark (ˈ)
// in front, a nasal tilde and a length mark behind: "ˈãː".

const CONS = `
p bil stop 0 p|b bil stop 1 b|pʰ bil stop 2 ph|pʼ bil stop 3 p'|m bil nas 1 m|ɸ bil fric 0 f|β bil fric 1 v
f lab fric 0 f|v lab fric 1 v|θ den fric 0 th|ð den fric 1 dh
t alv stop 0 t|d alv stop 1 d|tʰ alv stop 2 th|tʼ alv stop 3 t'|n alv nas 1 n|s alv fric 0 s|z alv fric 1 z
ts alv affr 0 ts|dz alv affr 1 dz|tsʼ alv affr 3 ts'|l alv lat 1 l|ɬ alv latf 0 hl|r alv rhot 1 r
ʃ pos fric 0 sh|ʒ pos fric 1 zh|tʃ pos affr 0 ch|dʒ pos affr 1 j|tʃʼ pos affr 3 ch'
c pal stop 0 ky|ɟ pal stop 1 gy|ç pal fric 0 hy|ʝ pal fric 1 yh|ɲ pal nas 1 ny|ʎ pal lat 1 ly|j pal glide 1 y
k vel stop 0 k|g vel stop 1 g|kʰ vel stop 2 kh|kʼ vel stop 3 k'|x vel fric 0 kh|ɣ vel fric 1 gh|ŋ vel nas 1 ng
kʷ lvl stop 0 kw|gʷ lvl stop 1 gw|xʷ lvl fric 0 hw|w lvl glide 1 w
q uvu stop 0 q|qʼ uvu stop 3 q'|χ uvu fric 0 ḥ|ʁ uvu rhot 1 r
ʔ glo stop 0 '|h glo fric 0 h`;

// height 0 high .. 3 low, back 0 front / 1 central / 2 back
const VOWS = `i 0 0 0 i|y 0 0 1 ü|ɨ 0 1 0 ï|u 0 2 1 u|e 1 0 0 e|ø 1 0 1 ö|ə 1 1 0 ë|o 1 2 1 o
ɛ 2 0 0 è|œ 2 0 1 ö|ɔ 2 2 1 ò|æ 3 0 0 ä|a 3 1 0 a|ɑ 3 2 0 å`;

const baseC = new Map(), byCKey = new Map(), baseV = new Map(), byVKey = new Map();
for (const row of CONS.trim().split(/[|\n]/)) {
  const [ipa, place, man, lar, rom] = row.trim().split(' ');
  baseC.set(ipa, { v: 0, ipa, place, man, lar: +lar, rom });
  byCKey.set(place + man + lar, ipa);
}
for (const row of VOWS.trim().split(/[|\n]/)) {
  const [ipa, h, b, r, rom] = row.trim().split(' ');
  baseV.set(ipa, { v: 1, ipa, h: +h, b: +b, r: +r, rom });
  byVKey.set(h + b + r, ipa);
}
// Vowels the table lacks resolve to their nearest neighbour.
const V_FALLBACK = { '011': 'u', '020': 'ɨ', '111': 'ø', '120': 'ə', '210': 'ə', '211': 'œ', '220': 'ə', '301': 'œ', '311': 'ɔ', '321': 'ɔ' };

const cache = new Map();
export function F(seg) {
  if (seg === undefined) return undefined;
  let f = cache.get(seg);
  if (f) return f;
  let s = seg, str = false, long = false, nas = false;
  if (s[0] === 'ˈ') { str = true; s = s.slice(1); }
  if (s.endsWith('ː')) { long = true; s = s.slice(0, -1); }
  if (s.endsWith('\u0303')) { nas = true; s = s.slice(0, -1); }
  const c = baseC.get(s);
  if (c) f = c;
  else {
    const v = baseV.get(s);
    if (!v) throw new Error('unknown sound: ' + JSON.stringify(seg));
    f = { ...v, str, long, nas };
  }
  cache.set(seg, f);
  return f;
}

export const mkV = (h, b, r, long, nas, str) => {
  const k = '' + h + b + r;
  return (str ? 'ˈ' : '') + (byVKey.get(k) || V_FALLBACK[k]) + (nas ? '\u0303' : '') + (long ? 'ː' : '');
};
export const setV = (seg, ch) => {
  const f = { ...F(seg), ...ch };
  return mkV(f.h, f.b, f.r ? 1 : 0, f.long, f.nas, f.str);
};
// Move a consonant in feature space. If no such sound exists, it stays put.
export const setC = (seg, ch) => {
  const f = { ...F(seg), ...ch };
  return byCKey.get(f.place + f.man + f.lar) || seg;
};
export const allConsonants = [...baseC.keys()];
export const allVowels = [...baseV.keys()];

export const isV = (s) => s !== undefined && F(s).v === 1;
export const isC = (s) => s !== undefined && F(s).v === 0;
export const isObs = (s) => isC(s) && /stop|affr|fric|latf/.test(F(s).man);
export const isSon = (s) => isC(s) && !isObs(s);
export const isLiq = (s) => isC(s) && /lat$|rhot/.test(F(s).man);
export const isGlide = (s) => isC(s) && F(s).man === 'glide';
export const isNas = (s) => isC(s) && F(s).man === 'nas';
export const isStop = (s) => isC(s) && F(s).man === 'stop';
export const isFrontV = (s) => isV(s) && F(s).b === 0;

// Can a + b begin a syllable together?
export function onsetPair(a, b) {
  if (!isC(a) || !isC(b)) return false;
  if (isObs(a) && a !== 'ʔ' && a !== 'h' && (isLiq(b) || isGlide(b))) return !(isGlide(a));
  if (isGlide(b) && (isNas(a) || isLiq(a))) return true;
  if (F(a).man === 'fric' && F(a).lar === 0 && F(a).place !== 'glo' && (isStop(b) && F(b).lar === 0 || isNas(b))) return F(a).place === 'alv' || F(a).place === 'pos';
  return false;
}
// Is the consonant at i closing its syllable?
export function isCoda(w, i) {
  const n = w[i + 1];
  if (n === undefined) return true;
  if (isV(n)) return false;
  if (w[i + 2] !== undefined && isV(w[i + 2]) && onsetPair(w[i], n)) return false;
  return true;
}
// Is the vowel at i in an open syllable?
export function isOpen(w, i) {
  const a = w[i + 1];
  if (a === undefined || isV(a)) return true;
  if (w[i + 2] === undefined) return false;
  return !isCoda(w, i + 1);
}

export const nSyl = (w) => { let n = 0; for (const s of w) if (F(s).v) n++; return n; };
// Words never change once made, so their text can be remembered on them.
export const key = (w) => w.key || (w.key = w.join(''));
export const same = (a, b) => a === b || (a.length === b.length && a.every((s, i) => s === b[i]));

const unstress = (s) => (s[0] === 'ˈ' ? s.slice(1) : s);
export const stripStress = (w) => w.map(unstress);
export const hasStress = (w) => w.some((s) => s[0] === 'ˈ');
export function ensureStress(w) {
  let seen = false;
  const out = w.map((s) => (s[0] === 'ˈ' ? (seen ? unstress(s) : ((seen = true), s)) : s));
  if (seen) return out;
  const i = out.findIndex((s) => isV(s));
  if (i >= 0) out[i] = 'ˈ' + out[i];
  return out;
}
// where: 'initial' | 'penult' | 'final'
export function placeStress(w, where) {
  const vs = [];
  const out = stripStress(w);
  out.forEach((s, i) => { if (isV(s)) vs.push(i); });
  if (!vs.length) return out;
  const i = where === 'initial' ? vs[0] : where === 'final' ? vs[vs.length - 1] : vs[Math.max(0, vs.length - 2)];
  out[i] = 'ˈ' + out[i];
  return out;
}

// After any change a word has to be sayable again. Vowels that collide merge
// or turn into glides; heaps of consonants break up.
export function repair(w0) {
  let w = w0.slice();
  for (let pass = 0; pass < 6; pass++) {
    let changed = false;
    for (let i = 0; i < w.length - 1; i++) {
      const a = w[i], b = w[i + 1];
      if (isV(a) && isV(b)) {
        const fa = F(a), fb = F(b), str = fa.str || fb.str, nas = fa.nas || fb.nas;
        let rep;
        if (fa.h === fb.h && fa.b === fb.b && fa.r === fb.r) rep = [mkV(fa.h, fa.b, fa.r, true, nas, str)];
        else if (fa.ipa === 'ə') rep = [setV(b, { str, nas })];
        else if (fb.ipa === 'ə') rep = [setV(a, { str, nas, long: true })];
        else if (fb.h === 0 && fb.b !== 1 && !fb.str) rep = [setV(a, { str, nas, long: false }), fb.b === 0 ? 'j' : 'w'];
        else if (fa.h <= 1 && fa.b !== 1 && !(fa.str && fa.long)) {
          const g = fa.b === 0 ? 'j' : 'w', p = w[i - 1];
          rep = p !== undefined && isGlide(p) ? [setV(b, { str, nas })] : [g, setV(b, { str, nas })];
        } else rep = [setV(a, { str, nas, long: true })];
        w.splice(i, 2, ...rep);
        changed = true; break;
      }
      // a glide beside a matching high vowel melts into it
      if (isGlide(a) && isV(b) && F(b).h === 0 && F(b).b === (a === 'j' ? 0 : 2) && i > 0) { w.splice(i, 1); changed = true; break; }
      if (isV(a) && isGlide(b) && F(a).h === 0 && F(a).b === (b === 'j' ? 0 : 2) && !isV(w[i + 2])) {
        w.splice(i, 2, setV(a, { long: true })); changed = true; break;
      }
      if (isGlide(a) && isGlide(b)) { w.splice(i, 1); changed = true; break; }
      if (a === 'h' && isC(b) || (isC(a) && !isV(w[i + 1]) && b === 'h' && !isV(w[i + 2]))) { w.splice(a === 'h' ? i : i + 1, 1); changed = true; break; }
      if (isC(a) && b === 'h') { w.splice(i + 1, 1); changed = true; break; }
      // two of the same consonant only survive between vowels
      if (a === b && isC(a) && !(isV(w[i - 1]) && isV(w[i + 2]))) { w.splice(i, 1); changed = true; break; }
      // neighbours agree in voicing
      if (isObs(a) && isObs(b) && (F(a).lar === 1) !== (F(b).lar === 1)) {
        const na = setC(a, { lar: F(b).lar === 1 ? 1 : 0 });
        if (na !== a) { w[i] = na; changed = true; break; }
        const nb = setC(b, { lar: F(a).lar === 1 ? 1 : 0 });
        if (nb !== b) { w[i + 1] = nb; changed = true; break; }
      }
      if (isObs(a) && isObs(b) && F(a).lar >= 2) { w[i] = setC(a, { lar: 0 }); if (w[i] !== a) { changed = true; break; } }
    }
    if (changed) continue;
    // break impossible clusters
    for (let i = 0; i < w.length; i++) {
      if (!isC(w[i])) continue;
      let j = i; while (isC(w[j + 1])) j++;
      const n = j - i + 1, atStart = i === 0, atEnd = j === w.length - 1;
      const helper = 'ə';
      if (atStart && atEnd) { w.push(helper); changed = true; break; }
      if (atStart && n >= 2 && !onsetPair(w[j - 1], w[j])) {
        if (n === 2 && isNas(w[0]) === false && isStop(w[0]) && isNas(w[1])) { i = j; continue; } // kn-, tm- are fine
        if (isSon(w[0]) || n > 2) { w.splice(0, 1); } else w.splice(j, 0, helper);
        changed = true; break;
      }
      if (atStart && n > 3) { w.splice(0, 1); changed = true; break; }
      if (atStart && n === 3 && !(F(w[0]).place === 'alv' && F(w[0]).man === 'fric')) { w.splice(0, 1); changed = true; break; }
      if (atEnd && n >= 2) {
        const a = w[j - 1], b = w[j];
        if (isSon(b) && !(isLiq(a) && isNas(b)) && !isGlide(a)) { w.splice(j, 0, helper); changed = true; break; }
        if (n > 2) { w.splice(i + 1, 1); changed = true; break; }
        if (isObs(a) && isObs(b) && isStop(a) && isStop(b)) { w.splice(i, 1); changed = true; break; }
      }
      if (!atStart && !atEnd && n > 3) { w.splice(i + 1, 1); changed = true; break; }
      if (!atStart && !atEnd && n === 3 && !onsetPair(w[i + 1], w[i + 2])) { w.splice(i + 1, 1); changed = true; break; }
      i = j;
    }
    if (!changed) break;
  }
  return ensureStress(w);
}

// ---------- writing ----------

export function ipa(w) {
  if (nSyl(w) < 2) return stripStress(w).join('');
  const v = w.findIndex((s) => s[0] === 'ˈ');
  let on = v;
  if (v > 0 && isC(w[v - 1])) {
    on = v - 1;
    if (on > 0 && isC(w[on - 1]) && onsetPair(w[on - 1], w[on])) on--;
    if (on === 1 && isC(w[0])) on = 0;
  }
  const s = stripStress(w);
  s.splice(on, 0, on === 0 ? 'ˈ' : 'ˈ');
  return s.join('');
}

const MACRON = { a: 'ā', e: 'ē', i: 'ī', o: 'ō', u: 'ū', ü: 'ǖ', ö: 'ȫ', ä: 'ǟ', ë: 'ë̄', è: 'ḕ', ò: 'ṑ', ï: 'ī', å: 'ā' };
const NASAL = { a: 'ã', e: 'ẽ', i: 'ĩ', o: 'õ', u: 'ũ', ü: 'ũ', ö: 'õ', ä: 'ã', ë: 'ẽ', è: 'ẽ', ò: 'õ', ï: 'ĩ', å: 'ã' };
export function spell(w) {
  let out = '';
  for (let i = 0; i < w.length; i++) {
    const f = F(w[i]);
    let r = f.rom;
    if (f.v) { if (f.nas) r = NASAL[r]; else if (f.long) r = MACRON[r]; }
    else if (r.length > 1 && w[i + 1] === w[i]) r = r[0];
    out += r;
  }
  return out;
}
export const spellName = (w) => {
  const s = spell(w);
  const i = s[0] === "'" ? 1 : 0;
  return s.slice(0, i) + s.charAt(i).toUpperCase() + s.slice(i + 1);
};

// ---------- how far apart two sounds, and two words, are ----------

const PLACE_X = { bil: 0, lab: 0.4, den: 1.6, alv: 2, pos: 2.8, pal: 3.4, vel: 4.4, lvl: 4.0, uvu: 5, glo: 6.2 };
const MAN_X = { stop: 0, affr: 1, fric: 2, latf: 2.6, nas: 3.2, lat: 3.6, rhot: 3.8, glide: 4.4 };
function rawSegDist(a, b) {
  if (a === b) return 0;
  const x = F(a), y = F(b);
  if (x.v !== y.v) {
    const c = x.v ? y : x, v = x.v ? x : y;
    return c.man === 'glide' && v.h <= 1 ? 0.5 : 1;
  }
  if (x.v) {
    const d = Math.min(1, 0.16 * Math.abs(x.h - y.h) + 0.14 * Math.abs(x.b - y.b) + 0.1 * Math.abs(x.r - y.r) + (x.long !== y.long ? 0.08 : 0) + (x.nas !== y.nas ? 0.1 : 0));
    return x.str !== y.str ? Math.min(1, d + 0.04) : d;
  }
  return Math.min(1, 0.13 * Math.abs(PLACE_X[x.place] - PLACE_X[y.place]) + 0.17 * Math.abs(MAN_X[x.man] - MAN_X[y.man]) + ((x.lar === 1) !== (y.lar === 1) ? 0.15 : x.lar !== y.lar ? 0.1 : 0) + 0.05);
}
const rawGap = (s) => (F(s).v ? (F(s).ipa === 'ə' ? 0.35 : 0.6) : s === 'h' || s === 'ʔ' ? 0.4 : 0.75);

// Every sound gets a small number, and distances between numbers sit in a flat table.
const LIM = 256, segNum = new Map(), segList = [], table = new Float64Array(LIM * LIM), gaps = new Float64Array(LIM);
function num(s) {
  let n = segNum.get(s);
  if (n !== undefined) return n;
  n = segList.length;
  if (n >= LIM) throw new Error('too many distinct sounds');
  segNum.set(s, n); segList.push(s); gaps[n] = rawGap(s);
  for (let i = 0; i <= n; i++) table[n * LIM + i] = table[i * LIM + n] = rawSegDist(segList[i], s);
  return n;
}
export const segDist = (a, b) => (a === b ? 0 : table[num(a) * LIM + num(b)]);
const nums = (w) => w.nums || (w.nums = Uint8Array.from(w, num));

const rowA = new Float64Array(64), rowB = new Float64Array(64);
// 0 = identical, 1 = nothing in common
export function wordDist(a, b) {
  if (a === b) return 0;
  const x = nums(a), y = nums(b), n = x.length, m = y.length;
  let p = rowA, q = rowB;
  p[0] = 0;
  for (let j = 1; j <= m; j++) p[j] = p[j - 1] + gaps[y[j - 1]];
  for (let i = 1; i <= n; i++) {
    const ga = gaps[x[i - 1]], row = x[i - 1] * LIM;
    q[0] = p[0] + ga;
    for (let j = 1; j <= m; j++) {
      const s = p[j - 1] + table[row + y[j - 1]], d = p[j] + ga, e = q[j - 1] + gaps[y[j - 1]];
      q[j] = s < d ? (s < e ? s : e) : d < e ? d : e;
    }
    const t = p; p = q; q = t;
  }
  return Math.min(1, p[m] / (0.62 * Math.max(n, m)));
}
