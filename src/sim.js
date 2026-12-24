// Three thousand years, one generation at a time.
//
// Nothing here decides how the story goes. Villages found other villages,
// neighbours copy each other, sounds shift, words wear thin and get replaced.
// Every form a word ever had is kept as a node that points back to the one
// before it, so any word on the island can be followed to where it began.

import { makeRng } from './rng.js';
import { makeIsland } from './island.js';
import { RULES, ruleById } from './rules.js';
import { CONCEPTS, INVENTIONS, PEOPLES, shiftsTo, shiftsFrom, compoundsFor, ci } from './concepts.js';
import { F, isV, isC, key, same, nSyl, repair, placeStress, stripStress, segDist, wordDist, spell } from './phon.js';

export const YEARS_PER_GEN = 25, GENS = 120;
export const yearOf = (g) => g * YEARS_PER_GEN;
export const NC = CONCEPTS.length;
export const SLOT_NAME = NC, SLOT_RIVER = NC + 1, SLOT_PEAK = NC + 9, SLOT_SONG = NC + 13, SONG_MAX = 18;
export const NSLOT = SLOT_SONG + SONG_MAX;

const HAZARD = [0, 0.0034, 0.0072, 0.0125, 0.019, 0.027];
export const CORE = 'water sun moon star fire night tree stone eye ear nose tooth tongue hand foot heart bone blood name mother father one two three you not new long drink give stand fish louse dog die come see eat'.split(' ').map(ci);
const POS_OK = { who: ['who', 'this', 'all'], my: ['my', 'this', 'all'], you: ['you', 'i', 'this', 'all', 'who'] };

// ---------- inventing the first words ----------

const SOUNDS = {
  elder: { on: "q3 qʼ2 χ2 kʼ3 tʼ3 tsʼ2 ɬ3 ʃ2 m3 n3 r2 l1 j2 w2 s2 t2 x1 k2", cl: [], clp: 0, v: 'a5 i4 u3 ə3', long: 0, co: 'r3 n3 ɬ2 ʃ2 s1 χ2 t2 m1 q1', cop: 0.42, syl: [[1, 4], [2, 6]], stress: 'initial', di: 0 },
  boat: { on: 'p3 t4 k4 b2 d2 g1 kʷ1 m4 n4 s4 l4 r3 w2 j1 h2', cl: ['pr', 'tr', 'kr', 'pl', 'kl', 'st'], clp: 0.07, v: 'a5 e4 i4 o3 u3', long: 0.2, co: 'n3 r3 l2 s3 m1 k1 t1', cop: 0.24, syl: [[1, 1], [2, 7], [3, 3.2]], stress: 'penult', di: 0 },
  late: { on: 'pʰ2 tʰ3 kʰ3 b3 d3 g2 m3 n3 s3 f2 l3 r3 w2 j1 h3 ʃ2', cl: ['br', 'dr', 'gr', 'sn', 'sl', 'fl'], clp: 0.12, v: 'i3 y2 u3 e3 ø2 o3 a4', long: 0.08, co: 'n3 ŋ3 l3 r3 s2 k2 t2', cop: 0.45, syl: [[1, 5], [2, 5]], stress: 'initial', di: 0.12 },
};
const wl = (s) => s.split(' ').map((t) => { const m = t.match(/^(.*?)(\d)$/); return [m[1], +m[2]]; });
const AVOID = /fuc|fuk|shit|cunt|kunt|nig|fag|rape|kike|spic|chink|coon|twat|pis+$|dick|cock|kok|penis|anus|slut|whor|cum|tit|nazi|paki|gook/;

function rootMaker(rng, spec) {
  const on = wl(spec.on), v = wl(spec.v), co = wl(spec.co);
  return (small) => {
    const n = small ? 1 : rng.weighted(spec.syl), w = [];
    for (let i = 0; i < n; i++) {
      if (!(i === 0 && rng.chance(0.1) && n > 1)) {
        if (rng.chance(spec.clp)) w.push(...rng.pick(spec.cl)); else w.push(rng.weighted(on));
      }
      let vv = rng.weighted(v);
      if (rng.chance(spec.long)) vv += 'ː';
      if (rng.chance(spec.di)) w.push('a', rng.pick(['j', 'w'])); else {
        w.push(vv);
        if (rng.chance(n === 1 && !small ? 0.85 : spec.cop)) w.push(rng.weighted(co));
      }
    }
    return repair(placeStress(w, spec.stress));
  };
}

// ---------- naming places ----------

const NAMING = {
  harbour: [['sea', 'boat', 'salt', 'fish', 'gull', 'seal', 'white', 'cold', 'whale'], ['harbour', 'sand', 'stone', 'house', 'cape', 'water', 'wall']],
  mouth: [['river', 'salt', 'fish', 'boat', 'long'], ['mouth', 'sand', 'harbour']],
  river: [['river', 'fish', 'deer', 'cold', 'long', 'stone', 'bear', 'green'], ['field', 'stone', 'path', 'tree', 'water', 'house']],
  hill: [['goat', 'wind', 'cold', 'black', 'big', 'bear', 'sheep', 'wolf', 'owl', 'star'], ['stone', 'mountain', 'house', 'path', 'wall', 'head']],
  plain: [['new', 'old', 'wolf', 'bee', 'green', 'red', 'chief', 'sheep', 'cow', 'big', 'mother', 'god', 'black'], ['field', 'house', 'forest', 'tree', 'spring', 'wall', 'hearth', 'path']],
};
const RIVER_WORDS = [['water'], ['river'], ['water'], ['cold', 'water'], ['black', 'water'], ['white', 'water'], ['long', 'water'], ['red', 'water'], ['bear', 'river'], ['mother', 'water'], ['god', 'river'], ['stone', 'water']];
const PEAK_WORDS = [['god', 'house'], ['old', 'man'], ['white', 'head'], ['cloud', 'mother'], ['ice', 'tooth'], ['sky', 'stone'], ['black', 'mountain'], ['sun', 'bed']];

export function* simulate(seed) {
  const rng = makeRng(seed + '/history');
  const island = makeIsland(seed);
  const S = island.sites, NS = S.length;

  const contact = S.map((a) => S.map((b) => { if (a === b) return 0; const c = Math.min(1, Math.exp(-(island.cost[a.id][b.id] - 9.5) / 8)); return c < 0.03 ? 0 : c; }));
  const near = contact.map((r) => r.map((c, j) => [j, c]).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]));

  const world = {
    seed, island, contact, near, changes: [], log: [], hist: S.map(() => Array.from({ length: NSLOT }, () => null)),
    fam: S.map(() => []), songOf: S.map(() => []), sense: S.map(() => Array.from({ length: SONG_MAX }, () => [])),
    tune: S.map(() => []), tint: S.map(() => []), size: S.map(() => []), protos: [], nNodes: 0,
  };
  const cur = S.map(() => ({ fam: -1, w: new Array(NSLOT).fill(null), size: 1, born: 0, tint: [0, 0], songP: -1, sense: [], tune: null, had: new Map(), inv: null }));

  let nid = 0, cogId = 0;
  const node = (form, g, site, prev, how, cog) => ({ id: nid++, form, g, site, prev, how, cog: cog !== undefined ? cog : prev ? prev.cog : cogId++ });
  const track = (arr, g, v) => { const l = arr[arr.length - 1]; if (l && l[0] === g) l[1] = v; else arr.push([g, v]); };
  const set = (s, slot, n, g) => { cur[s].w[slot] = n; cur[s].inv = null; const h = (world.hist[s][slot] ||= []); track(h, g, n); };
  const setFam = (s, f, g) => { cur[s].fam = f; track(world.fam[s], g, f); };
  const setTint = (s, t, g) => { cur[s].tint = t; track(world.tint[s], g, t); };
  const setTune = (s, t, g) => { cur[s].tune = t; track(world.tune[s], g, t); };
  const setSong = (s, p, g) => { cur[s].songP = p; track(world.songOf[s], g, p); };
  const setSense = (s, k, c, g) => { cur[s].sense[k] = c; track(world.sense[s][k], g, c); };
  const log = (g, type, d) => world.log.push({ g, type, ...d });
  const alive = () => cur.map((c, i) => i).filter((i) => cur[i].fam >= 0);

  // ----- the three first languages
  const songWords = PEOPLES.map((p) => p.song.words.flat());
  for (const P of PEOPLES) {
    const r = makeRng(seed + '/roots/' + P.key), make = rootMaker(r, SOUNDS[P.key]), forms = [], lex = [];
    for (const c of CONCEPTS) {
      if (c.group === 'late') { lex.push(null); continue; }
      let f;
      for (let t = 0; t < 60; t++) {
        f = make(c.group === 'small' && c.id !== 'all');
        const lim = t < 40 ? 0.34 : 0.16;
        if (!AVOID.test(spell(f)) && forms.every((o) => wordDist(o, f) > lim)) break;
      }
      forms.push(f);
      lex.push(node(f, 0, -1, null, { t: 'root', fam: P.id, c: c.i }));
    }
    world.protos.push(lex);
  }

  const join = (a, b) => {
    const x = a.form.slice(), y = stripStress(b.form);
    if (a === b) return null;
    return repair([...x, ...y]);
  };
  const compound = (s, pa, pb, g, how) => {
    if (!pa || !pb) return null;
    const f = join(pa, pb);
    if (!f || f.length > 11 || nSyl(f) > 5) return null;
    return node(f, g, s, null, { ...how, parts: [pa, pb] });
  };

  // ----- speaking someone else's word with your own mouth
  const inventory = (s) => {
    const c = cur[s];
    if (c.inv) return c.inv;
    const n = new Map();
    for (let i = 0; i < NC; i++) { const w = c.w[i]; if (w) for (const g of stripStress(w.form)) n.set(g, (n.get(g) || 0) + 1); }
    return (c.inv = [...n].filter((x) => x[1] > 1).map((x) => x[0]));
  };
  const adapt = (form, s) => {
    const inv = inventory(s);
    if (inv.length < 8) return form;
    const known = new Set(inv);
    let changed = false;
    const out = form.map((g) => {
      const st = g[0] === 'ˈ', b = st ? g.slice(1) : g;
      if (known.has(b)) return g;
      let best = b, bd = 1e9;
      for (const o of inv) { const d = segDist(o, b); if (d < bd) { bd = d; best = o; } }
      changed = true;
      return (st && isV(best) ? 'ˈ' : '') + best;
    });
    return changed ? repair(out) : form;
  };

  // ----- places
  const giveName = (s, g) => {
    const site = S[s], w = cur[s].w;
    const kind = site.coast && site.river >= 0 ? 'mouth' : site.coast ? 'harbour' : site.river >= 0 && rng.chance(0.75) ? 'river' : site.h > 0.27 ? 'hill' : 'plain';
    for (let t = 0; t < 14; t++) {
      const a = ci(rng.pick(NAMING[kind][0])), b = ci(rng.pick(NAMING[kind][1]));
      if (a === b) continue;
      const n = compound(s, w[a], w[b], g, { t: 'name', a, b });
      if (n && n.form.length <= 9 && !cur.some((o, i) => i !== s && o.fam >= 0 && o.w[SLOT_NAME] && same(o.w[SLOT_NAME].form, n.form))) { set(s, SLOT_NAME, n, g); return; }
    }
    const a = ci('new'), b = ci('house');
    set(s, SLOT_NAME, compound(s, w[a], w[b], g, { t: 'name', a, b }) || node(w[b].form, g, s, w[b], { t: 'name1', c: b }), g);
  };
  // The elders' names for every river and mountain, whether or not they lived beside it.
  const elder = world.protos[0], landNames = {};
  {
    const rr = rng.shuffle(RIVER_WORDS), pp = rng.shuffle(PEAK_WORDS);
    const mk = (ws) => { const p = ws.map((x) => elder[ci(x)]); return p.length === 1 ? node(p[0].form, 0, -1, p[0], { t: 'landname', c: ci(ws[0]) }) : compound(-1, p[0], p[1], 0, { t: 'landname2', a: ci(ws[0]), b: ci(ws[1]) }) || node(p[1].form, 0, -1, p[1], { t: 'landname', c: ci(ws[1]) }); };
    // two rivers may both simply be "water", but not on the same syllables twice over
    island.rivers.forEach((r, i) => { landNames[SLOT_RIVER + r.id] = mk(rr[i % rr.length]); });
    island.peaks.forEach((p, i) => { landNames[SLOT_PEAK + p.id] = mk(pp[i % pp.length]); });
  }
  const learnLand = (s, g, mother) => {
    const slots = [...[...S[s].rivers].map((r) => SLOT_RIVER + r), ...[...S[s].peaks].map((p) => SLOT_PEAK + p)];
    for (const sl of slots) {
      if (cur[s].w[sl]) continue;
      if (mother !== undefined && cur[mother].w[sl]) { set(s, sl, cur[mother].w[sl], g); continue; }
      const src = near[s].find(([j]) => cur[j].fam >= 0 && cur[j].w[sl]);
      const n = src ? cur[src[0]].w[sl] : landNames[sl];
      const same0 = src && cur[src[0]].fam === cur[s].fam;
      set(s, sl, cur[s].fam === 0 && !src ? n : node(same0 ? n.form : adapt(n.form, s), g, s, n, { t: 'learned', from: src ? src[0] : -1, fam: src ? cur[src[0]].fam : 0 }), g);
    }
  };

  // ----- settling
  const startSong = (s, p, g) => {
    setSong(s, p, g);
    songWords[p].forEach((id, k) => { set(s, SLOT_SONG + k, cur[s].w[ci(id)], g); setSense(s, k, ci(id), g); });
    for (let k = songWords[p].length; k < SONG_MAX; k++) if (cur[s].w[SLOT_SONG + k]) { set(s, SLOT_SONG + k, null, g); setSense(s, k, -1, g); }
    setTune(s, PEOPLES[p].song.tune, g);
  };
  const plant = (s, fam, g) => {
    setFam(s, fam, g); cur[s].born = g; cur[s].size = 1; cur[s].had = new Map();
    for (let i = 0; i < NC; i++) set(s, i, world.protos[fam][i], g);
    setTint(s, [0, 0], g);
  };
  const copySong = (s, m, g) => {
    setSong(s, cur[m].songP, g); setTune(s, cur[m].tune, g);
    for (let k = 0; k < SONG_MAX; k++) { set(s, SLOT_SONG + k, cur[m].w[SLOT_SONG + k], g); setSense(s, k, cur[m].sense[k] ?? -1, g); }
  };
  const settle = (s, m, g) => {
    setFam(s, cur[m].fam, g); cur[s].born = g; cur[s].size = 0.6; cur[s].had = new Map(cur[m].had);
    for (let i = 0; i < NC; i++) set(s, i, cur[m].w[i], g);
    for (let i = SLOT_NAME; i < SLOT_SONG; i++) if (cur[s].w[i]) set(s, i, null, g);
    copySong(s, m, g);
    setTint(s, cur[m].tint, g);
    giveName(s, g); learnLand(s, g, m);
  };
  const abandon = (s, g) => { setFam(s, -1, g); for (let i = 0; i < NSLOT; i++) if (cur[s].w[i]) set(s, i, null, g); };

  const coastal = S.filter((s) => s.coast), ctr = [S.reduce((a, s) => a + s.x, 0) / NS, S.reduce((a, s) => a + s.y, 0) / NS];
  const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const landing = rng.pick(coastal.slice().sort((a, b) => far(b, { x: ctr[0], y: ctr[1] }) - far(a, { x: ctr[0], y: ctr[1] })).filter((s) => near[s.id].length >= 3).slice(0, 8)).id;
  {
    const inland = S.filter((s) => far(s, S[landing]) > 34).map((s) => [s.id, 0.25 + 2.4 * s.h + (s.river >= 0 ? 0.35 : 0) + (s.coast ? 0 : 0.3)]);
    const first = rng.weighted(inland), chosen = [first];
    plant(first, 0, 0);
    for (let k = rng.int(6, 9); k > 0; k--) {
      const c = inland.filter(([i]) => !chosen.includes(i)).map(([i, w]) => [i, w * chosen.reduce((a, j) => a + contact[i][j], 0.02)]);
      const s = rng.weighted(c); chosen.push(s); plant(s, 0, 0);
    }
    for (const s of chosen) { giveName(s, 0); startSong(s, 0, 0); for (const r of S[s].rivers) set(s, SLOT_RIVER + r, landNames[SLOT_RIVER + r], 0); for (const p of S[s].peaks) set(s, SLOT_PEAK + p, landNames[SLOT_PEAK + p], 0); }
    log(0, 'elders', { sites: chosen });
  }
  plant(landing, 1, 0); giveName(landing, 0); startSong(landing, 1, 0); learnLand(landing, 0);
  cur[landing].size = 1.6;
  log(0, 'landing', { site: landing, fam: 1 });
  world.landing = landing;

  const lateGen = rng.int(42, 58);
  const plagueGen = rng.int(68, 98);
  const inventions = Object.entries(INVENTIONS).map(([id, y]) => ({ c: ci(id), g: Math.round(y / YEARS_PER_GEN) + rng.int(-4, 4) }));

  // ----- how different two villages sound right now
  const distCache = new Map();
  const langDist = (a, b, g) => {
    const k = a < b ? a * 100 + b : b * 100 + a, c = distCache.get(k);
    if (c && g - c[0] < 5) return c[1];
    let d = 0;
    for (const i of CORE) { const x = cur[a].w[i], y = cur[b].w[i]; d += x === y ? 0 : x.cog === y.cog || cur[a].fam === cur[b].fam ? wordDist(x.form, y.form) : 1; }
    d /= CORE.length;
    distCache.set(k, [g, d]);
    return d;
  };

  // ----- sound change
  const adopt = (s, ch, g) => {
    const rule = ruleById[ch.rule], c = cur[s];
    let n = 0;
    const done = new Map();
    for (let i = 0; i < NSLOT; i++) {
      const w = c.w[i];
      if (!w) continue;
      let f = done.get(w);
      if (f === undefined) { const o = rule.go(w.form); f = o === w.form ? null : node(o, g, s, w, { t: 'sound', ch: ch.id }); done.set(w, f); }
      if (f) { set(s, i, f, g); if (i < NC) n++; }
    }
    ch.adopt[s] = g; ch.words[s] = n;
    c.had.set(ch.rule, g);
    if (n) setTint(s, [c.tint[0] + ch.tint[0], c.tint[1] + ch.tint[1]], g);
    return n;
  };
  const innovate = (s, g) => {
    const c = cur[s], words = [];
    for (let i = 0; i < NC; i++) if (c.w[i]) words.push(c.w[i].form);
    const before = new Set(words.map(key)).size, meanLen = words.reduce((a, w) => a + w.length, 0) / words.length;
    const pool = RULES.filter((r) => !(c.had.has(r.id) && g - c.had.get(r.id) < 26)), cands = [];
    for (let k = 0; k < 26 && pool.length; k++) {
      let sum = 0; for (const x of pool) sum += x.p;
      let q = rng.next() * sum, at = pool.length - 1;
      for (let z = 0; z < pool.length; z++) if ((q -= pool[z].p) <= 0) { at = z; break; }
      const r = pool[at]; pool.splice(at, 1);
      let hit = 0, len = 0; const after = new Set();
      for (const w of words) { const o = r.go(w); if (o !== w) hit++; len += o.length; after.add(key(o)); }
      if (hit < 4) continue;
      const lost = before - after.size, shrink = meanLen - len / words.length;
      let wt = r.p * Math.min(1, hit / 14) * Math.exp(-lost * 0.16);
      if (shrink > 0.02) wt *= Math.max(0.04, Math.min(1.3, (meanLen - 2.7) / 1.5));
      if (hit > words.length * 0.6) wt *= 0.5;
      cands.push([r, wt]);
    }
    const r = rng.weighted(cands);
    if (!r) return;
    const a = rng.next() * Math.PI * 2;
    const ch = { id: world.changes.length, rule: r.id, origin: s, g, fam: c.fam, adopt: {}, words: {}, tint: [Math.cos(a), Math.sin(a)] };
    world.changes.push(ch);
    adopt(s, ch, g);
  };

  // ----- words replacing words
  const homophones = (s, i) => { const c = cur[s], f = c.w[i].form, p = CONCEPTS[i].pos; let n = 0; for (let j = 0; j < NC; j++) if (j !== i && c.w[j] && c.w[j] !== c.w[i] && CONCEPTS[j].pos === p && same(c.w[j].form, f)) n++; return n; };
  const coinForm = (s) => {
    const c = cur[s], pick = () => { let w; do w = c.w[rng.int(0, NC - 1)]; while (!w); return w.form; };
    for (let t = 0; t < 10; t++) {
      const a = stripStress(pick()), b = stripStress(pick());
      const va = a.findIndex(isV), vb = b.findIndex(isV);
      const w = repair(placeStress([...a.slice(0, va), ...b.slice(vb, vb + rng.int(2, 4))], 'initial'));
      if (w.length >= 3 && w.length <= 6 && !AVOID.test(spell(w))) return w;
    }
    return null;
  };
  const replace = (s, i, g) => {
    const c = cur[s], old = c.w[i], opts = [];
    for (const sh of shiftsTo.get(i) || []) { const src = c.w[sh.from]; if (src && (!old || src.cog !== old.cog)) opts.push([{ sh, src }, 1]); }
    for (const k of compoundsFor.get(i) || []) opts.push([{ k }, old ? 0.75 : 1.6]);
    opts.push([{ coin: true }, opts.length ? 0.3 : 1]);
    const o = rng.weighted(opts);
    let n;
    if (o.sh) n = node(o.src.form, g, s, o.src, { t: 'shift', s: o.sh });
    else if (o.k) n = compound(s, c.w[o.k.a], c.w[o.k.b], g, { t: 'comp', k: o.k });
    else { const f = coinForm(s); n = f && node(f, g, s, null, { t: 'coin', c: i }); }
    if (!n || (old && same(old.form, n.form))) return false;
    set(s, i, n, g);
    // the word that lost its job sometimes finds a smaller one
    if (old && rng.chance(0.35)) {
      const sh = rng.pick(shiftsFrom.get(i) || [null]);
      if (sh && c.w[sh.to] && CONCEPTS[sh.to].rate >= 2 && c.w[sh.to].cog !== old.cog) set(s, sh.to, node(old.form, g, s, old, { t: 'shift', s: sh, displaced: true }), g);
    }
    return true;
  };
  const originG = (n) => { while (n.prev && n.how.t !== 'shift') n = n.prev; return n.g; };
  const LOAN = [0, 0.05, 0.14, 0.4, 0.75, 1];
  const borrow = (s, g) => {
    const c = cur[s], srcs = near[s].filter(([j]) => cur[j].fam >= 0).map(([j, w]) => [j, w * Math.min(3, cur[j].size / c.size)]);
    if (!srcs.length) return;
    const pull = srcs.reduce((a, x) => a + x[1], 0);
    for (const v of inventions) if (!c.w[v.c]) {
      const have = srcs.filter(([j]) => cur[j].w[v.c]);
      if (!have.length || !rng.chance(0.16)) continue;
      const j = rng.weighted(have), n = cur[j].w[v.c];
      // take the word along with the thing, or make one of your own
      if (cur[j].fam === c.fam ? rng.chance(0.86) : rng.chance(0.6)) set(s, v.c, node(adapt(n.form, s), g, s, n, { t: 'loan', from: j, fam: cur[j].fam, c: v.c }), g);
      else replace(s, v.c, g);
    }
    let tries = Math.min(5, pull * 1.5);
    while (tries > 0) {
      if (tries < 1 && !rng.chance(tries)) break;
      tries--;
      const j = rng.weighted(srcs), i = rng.int(0, NC - 1), n = cur[j].w[i], o = c.w[i];
      if (!n) continue;
      if (o && o.cog === n.cog) continue;
      let p = o ? LOAN[CONCEPTS[i].rate] * 0.8 : 1;
      if (o) p *= originG(n) > originG(o) ? 1.35 : 0.45;
      if (o && cur[j].fam !== c.fam) p *= 0.42;
      if (!rng.chance(p)) continue;
      set(s, i, node(adapt(n.form, s), g, s, n, { t: 'loan', from: j, fam: cur[j].fam, c: i }), g);
    }
  };

  // ----- the song
  const posOk = (id, c) => { const k = CONCEPTS[c], o = CONCEPTS[ci(id)]; if (POS_OK[id]) return POS_OK[id].includes(k.id); return k.pos === o.pos; };
  const stepSong = (s, g) => {
    const c = cur[s], words = songWords[c.songP];
    let map = null;
    words.forEach((id, k) => {
      const n = c.w[SLOT_SONG + k]; if (!n) return;
      const was = c.sense[k];
      if (was >= 0 && c.w[was] && same(c.w[was].form, n.form)) return;
      if (!map) { map = new Map(); for (let i = 0; i < NC; i++) if (c.w[i]) { const kk = key(c.w[i].form); if (!map.has(kk)) map.set(kk, []); map.get(kk).push(i); } }
      const hit = (map.get(key(n.form)) || []).filter((i) => posOk(id, i));
      if (hit.length) { const orig = ci(id); const to = hit.includes(orig) ? orig : hit[0]; if (to !== was) setSense(s, k, to, g); return; }
      if (was >= 0) { setSense(s, k, -1, g); c.lostAt = c.lostAt || {}; c.lostAt[k] = g; }
      // nobody knows this word any more
      const since = g - ((c.lostAt && c.lostAt[k]) || g);
      if (rng.chance(0.055)) {
        let best = -1, bd = 0.46;
        for (let i = 0; i < NC; i++) if (c.w[i] && posOk(id, i)) { const d = wordDist(c.w[i].form, n.form) + 0.06 * rng.next(); if (d < bd) { bd = d; best = i; } }
        if (best === ci(id)) { set(s, SLOT_SONG + k, node(c.w[best].form, g, s, n, { t: 'mended', c: best, as: c.w[best] }, c.w[best].cog), g); setSense(s, k, best, g); }
        else if (best >= 0) { set(s, SLOT_SONG + k, node(c.w[best].form, g, s, n, { t: 'misheard', c: best, as: c.w[best], was: ci(id) }, c.w[best].cog), g); setSense(s, k, best, g); log(g, 'misheard', { site: s, k, c: best, was: ci(id), song: c.songP }); }
      } else if (since < 5 && rng.chance(0.05)) {
        const o = ci(id);
        if (c.w[o]) { set(s, SLOT_SONG + k, node(c.w[o].form, g, s, n, { t: 'mended', c: o, as: c.w[o] }, c.w[o].cog), g); setSense(s, k, o, g); }
      }
    });
    if (rng.chance(0.03)) {
      const t = c.tune.map((l) => l.map((x) => x.slice())), l = rng.int(0, t.length - 1), q = rng.int(0, t[l].length - 1);
      if (!(l === t.length - 1 && q === t[l].length - 1)) {
        if (rng.chance(0.8)) t[l][q][0] = Math.max(-3, Math.min(8, t[l][q][0] + rng.pick([-1, 1, 1, -2, 2])));
        else if (q + 1 < t[l].length && t[l][q][1] > 0.5) { t[l][q][1] -= 0.5; t[l][q + 1][1] += 0.5; }
        setTune(s, t, g);
      }
    }
  };

  // ----- one people's speech giving way to another's
  const famAlive = (f) => cur.some((c) => c.fam === f);
  const checkDeath = (f, g, s) => { if (f >= 0 && !famAlive(f)) log(g, 'silence', { fam: f, site: s }); };
  const KEEPS = { plant: 3, animal: 2.4, place: 3, food: 2.2, home: 1, nature: 0.8, spirit: 1.2 };
  const takeOver = (s, src, fam, g, share) => {
    const c = cur[s], old = c.w.slice(), had = c.fam, oldSong = c.songP;
    setFam(s, fam, g);
    c.had = src === null ? new Map() : new Map(cur[src].had);
    for (let i = 0; i < NC; i++) set(s, i, src === null ? world.protos[fam][i] : cur[src].w[i], g);
    setTint(s, src === null ? [0, 0] : cur[src].tint, g);
    if (had < 0) return;
    for (let i = 0; i < NC; i++) if (old[i] && CONCEPTS[i].group in KEEPS && rng.chance(share * KEEPS[CONCEPTS[i].group])) set(s, i, node(adapt(old[i].form, s), g, s, old[i], { t: 'substrate', fam: had, c: i }), g);
    for (let i = SLOT_NAME; i < SLOT_SONG; i++) if (old[i]) set(s, i, node(adapt(old[i].form, s), g, s, old[i], { t: 'learned', from: s, fam: had, inPlace: true }), g);
    return { old, had, oldSong };
  };
  const shift = (s, src, g) => {
    const r = takeOver(s, src, cur[src].fam, g, 0.035);
    const kept = rng.chance(0.74);
    if (kept) for (let k = 0; k < SONG_MAX; k++) { const n = r.old[SLOT_SONG + k]; if (n) { set(s, SLOT_SONG + k, node(adapt(n.form, s), g, s, n, { t: 'carried', fam: r.had }), g); setSense(s, k, -1, g); } }
    else copySong(s, src, g);
    cur[s].lostAt = {};
    log(g, 'shift', { site: s, from: r.had, to: cur[src].fam, src, songKept: kept && r.oldSong !== cur[src].songP });
    checkDeath(r.had, g, s);
  };

  // ---------- the years ----------
  for (let g = 0; g <= GENS; g++) {
    let live = alive();

    for (const s of live) {
      const c = cur[s], cap = 0.8 + (S[s].coast ? 0.35 : 0) + (S[s].river >= 0 ? 0.4 : 0) - 0.9 * S[s].h + (s === landing ? 0.3 : 0);
      c.size = Math.max(0.3, Math.min(4.5, c.size * Math.exp(rng.gauss() * 0.1) * (1 + 0.09 * (cap - c.size))));
      track(world.size[s], g, c.size);
    }

    // founding
    if (g > 0) for (const s of live) {
      const c = cur[s], age = g - c.born;
      const p = c.fam === 0 ? 0.006 : age < 2 ? 0 : 0.3 * Math.min(1.4, c.size);
      if (!rng.chance(p)) continue;
      const open = near[s].filter(([j]) => cur[j].fam < 0 && !(cur[j].cursed > g));
      if (!open.length) continue;
      const t = rng.weighted(open.map(([j, w]) => [j, w * (1.2 - S[j].h)]));
      const again = world.fam[t].length > 0;
      settle(t, s, g);
      log(g, again ? 'resettled' : 'founded', { site: t, from: s, fam: c.fam });
    }

    // the late-comers
    if (g === lateGen) {
      const spot = rng.pick(coastal.slice().sort((a, b) => far(b, S[landing]) - far(a, S[landing])).slice(0, 5)).id;
      const taken = [spot, ...near[spot].slice(0, 7).filter(() => rng.chance(0.62)).map((x) => x[0])].slice(0, 6), seized = [];
      for (const s of taken) {
        const had = cur[s].fam;
        cur[s].born = g; if (had >= 0) seized.push([s, had]);
        const r = takeOver(s, null, 2, g, 0.03);
        startSong(s, 2, g);
        if (!r || rng.chance(0.4)) giveName(s, g);
        learnLand(s, g);
        cur[s].size = s === spot ? 3.4 : 2.1;
      }
      log(g, 'landing', { site: spot, fam: 2, sites: taken, seized: seized.map((x) => x[0]) });
      for (const [s, had] of seized) checkDeath(had, g, s);
    }

    // a bad winter
    if (g === plagueGen) {
      live = alive();
      const lost = [], fams = new Set();
      for (const s of live) if (live.length - lost.length > 14 && rng.chance(0.2 + (S[s].h > 0.35 ? 0.05 : 0))) { lost.push(s); fams.add(cur[s].fam); }
      for (const s of lost) { abandon(s, g); cur[s].cursed = g + rng.int(3, 8); }
      if (lost.length) log(g, 'plague', { sites: lost });
      for (const f of fams) checkDeath(f, g, lost[lost.length - 1]);
    }

    live = alive();

    // things nobody had a word for
    for (const v of inventions) if (v.g === g) {
      for (let t = 0; t < 8; t++) { const s = rng.weighted(live.filter((i) => cur[i].fam > 0).map((i) => [i, cur[i].size ** 2])); if (s !== undefined && replace(s, v.c, g)) { log(g, 'thing', { site: s, c: v.c }); break; } }
    }

    // sounds
    const rate = 0.02 * Math.min(3.2, Math.sqrt(60 / live.length));
    for (const s of live) if (rng.chance(rate)) innovate(s, g);
    for (const ch of world.changes) {
      const age = g - ch.g;
      if (age < 1 || age > 11) continue;
      const spreading = [];
      for (const s of live) {
        if (ch.adopt[s] !== undefined) continue;
        let push = 0;
        for (const [j, w] of near[s]) {
          if (ch.adopt[j] === undefined || ch.adopt[j] >= g || cur[j].fam < 0) continue;
          const kin = cur[j].fam === cur[s].fam ? Math.max(0.12, 1 - 1.5 * langDist(s, j, g)) : 0.07;
          push += w * kin * Math.min(2.2, cur[j].size / cur[s].size);
        }
        if (push > 0 && rng.chance(1 - Math.exp(-0.6 * push))) spreading.push(s);
      }
      for (const s of spreading) adopt(s, ch, g);
    }

    // words
    for (const s of live) {
      const c = cur[s];
      for (let i = 0; i < NC; i++) {
        const w = c.w[i];
        if (!w) continue;
        let hz = HAZARD[CONCEPTS[i].rate] * 0.42;
        if (w.form.length <= 2) hz *= 3.2;
        if (!rng.chance(hz * 2.6)) continue;
        const crowd = homophones(s, i);
        if (rng.chance((crowd ? 2.6 : 1) / 2.6)) replace(s, i, g);
      }
      borrow(s, g);
      stepSong(s, g);
    }

    // languages
    if (g > 6) for (const s of live) {
      const c = cur[s], pull = [0, 0, 0]; let own = c.size * 1.1 + 0.45;
      for (const [j, w] of near[s]) if (cur[j].fam >= 0) { if (cur[j].fam === c.fam) own += w * cur[j].size; else pull[cur[j].fam] += w * cur[j].size; }
      if (c.fam === 0) own *= 0.6;
      for (const f of [0, 1, 2]) {
        if (f === c.fam || !pull[f]) continue;
        const over = pull[f] * (f === 0 ? 0.4 : 1) / own - 1;
        if (over > 0 && rng.chance(0.07 * Math.min(1.5, over) * (S[s].h > 0.38 ? 0.3 : 1))) {
          const src = rng.weighted(near[s].filter(([j]) => cur[j].fam === f).map(([j, w]) => [j, w * cur[j].size]));
          shift(s, src, g); break;
        }
      }
    }
    yield { g, world };
  }
  world.nNodes = nid;
  return world;
}

export function grow(seed) {
  const it = simulate(seed);
  for (;;) { const r = it.next(); if (r.done) return r.value; }
}

// ---------- looking things up ----------

export function trackAt(arr, g) {
  if (!arr || !arr.length || arr[0][0] > g) return undefined;
  let lo = 0, hi = arr.length - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (arr[m][0] <= g) lo = m; else hi = m - 1; }
  return arr[lo][1];
}
export const famAt = (W, s, g) => { const f = trackAt(W.fam[s], g); return f === undefined ? -1 : f; };
export const wordAt = (W, s, slot, g) => trackAt(W.hist[s][slot], g) || null;
export const sizeAt = (W, s, g) => trackAt(W.size[s], g) || 1;
export const nameAt = (W, s, g) => wordAt(W, s, SLOT_NAME, g);

// The whole life of a word, oldest form first.
export function lineage(n) {
  const out = [];
  for (let k = n; k; k = k.prev) out.push(k);
  return out.reverse();
}

export function songAt(W, s, g) {
  const p = trackAt(W.songOf[s], g);
  if (p === undefined || famAt(W, s, g) < 0) return null;
  const P = PEOPLES[p]; let k = 0;
  const lines = P.song.words.map((ws) => ws.map((id) => {
    const slot = k++, n = wordAt(W, s, SLOT_SONG + slot, g), c = trackAt(W.sense[s][slot], g);
    const was = ci(id), sense = c === undefined ? -1 : c;
    let state = 'kept';
    if (sense < 0) state = 'fossil';
    else if (sense !== was) { state = 'drifted'; for (let q = n; q; q = q.prev) if (q.how.t === 'misheard') { state = 'misheard'; break; } }
    return { k: slot, n, was, sense, state };
  }));
  return { people: p, lines, tune: trackAt(W.tune[s], g) };
}

// Put a line of the song into English, as the singers understand it.
// Words nobody knows are left standing in the original.
export function readLine(tpl, words, spellFn, first) {
  return tpl.replace(/\{(\d)(?::(\w+))?\}/g, (_, i, kind) => {
    const t = words[+i], c = first ? t.was : t.sense;
    if (c < 0) return '\u27e8' + spellFn(t.n.form) + '\u27e9';
    const k = CONCEPTS[c];
    if (kind === 'va') { const who = first ? words[0].was : words[0].sense; return who >= 0 && (CONCEPTS[who].id === 'you' || CONCEPTS[who].id === 'i') ? k.gloss : k.third || k.gloss; }
    return kind === 'v' ? k.third || k.gloss : kind === 'np' ? k.plural || k.gloss : k.gloss;
  }).replace(/^./, (x) => x.toUpperCase()).replace(/^(\u27e8)(.)/, (_, a, b) => a + b);
}

// How much of each other two villages would catch, 0..1
const TALK = CONCEPTS.filter((c) => c.group !== 'late').map((c) => c.i);
export function understanding(W, a, b, g) {
  if (a === b) return 1;
  let sum = 0, n = 0;
  for (const i of TALK) {
    const x = wordAt(W, a, i, g), y = wordAt(W, b, i, g);
    if (!x || !y) continue;
    n++;
    if (x === y) { sum += 1; continue; }
    const d = wordDist(x.form, y.form);
    sum += d <= 0.12 ? 1 : d >= 0.46 ? 0 : (0.46 - d) / 0.34;
  }
  return n ? sum / n : 0;
}
