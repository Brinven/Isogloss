// What happened, told in sentences. Pure text: no page needed.

import { famAt, wordAt, nameAt, songAt, readLine, trackAt, lineage, yearOf, SLOT_NAME, SLOT_SONG, NC, GENS, CORE, understanding } from '../sim.js';
import { CONCEPTS, PEOPLES, ci } from '../concepts.js';
import { ruleById } from '../rules.js';
import { wordDist } from '../phon.js';

export const TONGUE = ['the elder tongue', 'the boat people’s language', 'the late-comers’ language'];
const NUM = 'no one two three four five six seven eight nine ten eleven twelve'.split(' ');
export const count = (n, one, many = one + 's') => `${n <= 12 ? NUM[n] : n} ${n === 1 ? one : many}`;
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const listOf = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);

export const placeName = (W, s, g, name) => { const n = nameAt(W, s, g) || nameAt(W, s, Math.max(0, g - 1)); return n ? name(n.form) : 'an empty place'; };
export const nameMeaning = (n) => { let k = n; while (k.prev && k.how.t !== 'name' && k.how.t !== 'name1') k = k.prev; const h = k.how; return h.t === 'name' ? `${CONCEPTS[h.a].gloss} ${CONCEPTS[h.b].gloss}` : h.t === 'name1' ? CONCEPTS[h.c].gloss : ''; };
export const lateYear = (W) => { const e = W.log.find((x) => x.type === 'landing' && x.fam === 2); return e ? e.g : 0; };

// Where a village's song came from, back to the first night: [[from generation, village], ...] newest first
export function songPath(W, s, g) {
  const out = []; let c = s, t = g;
  for (let guard = 0; guard < 90; guard++) {
    const ev = W.log.filter((e) => e.g <= t && ((e.site === c && (e.type === 'founded' || e.type === 'resettled' || e.type === 'shift')) || (e.type === 'landing' && (e.site === c || (e.sites || []).includes(c))) || (e.type === 'elders' && e.sites.includes(c)))).reverse();
    const e = ev.find((x) => x.type !== 'shift' || trackAt(W.songOf[c], x.g) !== trackAt(W.songOf[c], x.g - 1) || !songKeptAt(W, c, x.g));
    out.push([e ? e.g : 0, c]);
    if (!e || e.type === 'landing' || e.type === 'elders') break;
    t = e.g; c = e.type === 'shift' ? e.src : e.from;
  }
  return out;
}
const songKeptAt = (W, s, g) => { const n = wordAt(W, s, SLOT_SONG, g); return !!n && (n.how.t === 'carried' || lineage(n).some((k) => k.g === g && k.how.t === 'carried')); };
export const songSiteAt = (W, s, now, g) => { for (const [from, site] of songPath(W, s, now)) if (from <= g) return site; return s; };

// The village whose lullaby has gone strangest while still making a sentence.
export function showcase(W, g = GENS) {
  let best = null, bs = -1e9;
  for (const { id } of W.island.sites) {
    const so = songAt(W, id, g); if (!so || so.people !== 1 || famAt(W, id, g) !== 1) continue;
    const t = so.lines.flat(), n = (k) => t.filter((x) => x.state === k).length, nouns = t.filter((x) => /misheard|drifted/.test(x.state) && /n|v/.test(CONCEPTS[x.was].pos) && CONCEPTS[x.was].pos.length === 1).length;
    const sc = 2 * nouns + n('misheard') + n('drifted') - 1.5 * n('fossil') - Math.max(0, 5 - n('kept')) * 2;
    if (sc > bs) { bs = sc; best = id; }
  }
  return best === null ? W.landing : best;
}

// Villages that can follow each other, joined up, make a language. Where the line falls is a choice.
const langCache = new Map();
export function languages(W, g) {
  const k = W.seed + '/' + g + '/' + (W.done ? 1 : 0); if (langCache.has(k)) return langCache.get(k);
  const live = W.island.sites.map((s) => s.id).filter((s) => famAt(W, s, g) >= 0), up = new Map(live.map((s) => [s, s])), find = (x) => { while (up.get(x) !== x) x = up.get(x); return x; };
  const words = new Map(live.map((s) => [s, CORE.map((c) => wordAt(W, s, c, g))])), pairs = [];
  for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
    const a = live[i], b = live[j]; if (!W.contact[a][b] || famAt(W, a, g) !== famAt(W, b, g)) continue;
    const x = words.get(a), y = words.get(b); let d = 0; for (let q = 0; q < CORE.length; q++) d += x[q] === y[q] ? 0 : wordDist(x[q].form, y[q].form);
    if (d / CORE.length < 0.33) pairs.push([a, b]);
  }
  for (const [a, b] of pairs) up.set(find(a), find(b));
  const groups = new Map(); for (const s of live) { const r = find(s); groups.set(r, (groups.get(r) || []).concat(s)); }
  const out = [...groups.values()].sort((a, b) => b.length - a.length);
  if (langCache.size > 400) langCache.clear(); langCache.set(k, out); return out;
}

// Words of a dead language still in use in other mouths
export function leftovers(W, fam, g) {
  const seen = new Map();
  for (const { id } of W.island.sites) { const f = famAt(W, id, g); if (f < 0 || f === fam) continue; for (let i = 0; i < NC; i++) { const n = wordAt(W, id, i, g); if (!n) continue; let r = n; while (r.prev) r = r.prev; if (r.how.t === 'root' && r.how.fam === fam) { if (!seen.has(r.how.c)) seen.set(r.how.c, []); seen.get(r.how.c).push([id, i, n]); } } }
  return seen;
}
export const reach = (ch) => Object.keys(ch.adopt).length;

// Events worth a line. Each: { g, big, text, site?, change?, tab? }
export function chronicle(W, name) {
  const out = [], N = (s, g) => placeName(W, s, g, name), isl = W.island.sites.length;
  let founded = 0; const total = isl, marks = new Set();
  for (const e of W.log) {
    const at = e.site === undefined ? '' : N(e.site, e.g);
    if (e.type === 'elders') { founded += e.sites.length; out.push({ g: 0, big: 1, text: `${cap(count(e.sites.length, 'village'))} stand here already. Nobody knows for how long. They have named the rivers.`, site: e.sites[0] }); }
    else if (e.type === 'landing' && e.fam === 1) { founded++; out.push({ g: 0, big: 1, mark: 'boat', text: `A boat lands. The people in it call the place ${at}, “${nameMeaning(nameAt(W, e.site, 0))}”, and sing their children a song about the moon.`, site: e.site, tab: 'song' }); }
    else if (e.type === 'landing') out.push({ g: e.g, big: 1, mark: 'boat', text: `Strangers land at ${at}.${e.seized.length ? ` They take ${count(e.seized.length, 'village')}.` : ''} Nobody on the island can understand them.`, site: e.site, tab: 'song' });
    else if (e.type === 'founded') { founded++; for (const m of [0.33, 0.66]) if (founded >= total * m && !marks.has(m)) { marks.add(m); out.push({ g: e.g, text: m < 0.5 ? `A third of the valleys are lived in. ${at} is the newest village.` : `People have reached most of the island. The founders of ${at} walked there from ${N(e.from, e.g)}.`, site: e.site, tab: 'life' }); } }
    else if (e.type === 'plague') out.push({ g: e.g, big: 1, mark: 'dark', text: `A terrible winter. ${cap(count(e.sites.length, 'village stands', 'villages stand'))} empty by spring, ${N(e.sites[0], e.g - 1)}${e.sites.length > 1 ? ' and ' + N(e.sites[1], e.g - 1) + ' among them' : ''}.` });
    else if (e.type === 'thing') { const w = wordAt(W, e.site, e.c, e.g); if (!w) continue; const h = w.how, how = h.t === 'comp' ? `, “${CONCEPTS[h.k.a].gloss} ${CONCEPTS[h.k.b].gloss}”` : h.t === 'shift' ? `, which until now meant “${CONCEPTS[h.s.from].gloss}”` : ', a word nobody had heard before'; const art = { iron: 'The first iron on the island is worked in', plough: 'The first plough is made in', mill: 'The first mill turns in', window: 'The first window is cut in', coin: 'The first coins are struck in', bell: 'The first bell is cast in', glass: 'The first glass is blown in', book: 'The first book is bound in' }[CONCEPTS[e.c].id]; out.push({ g: e.g, text: `${art} ${at}. They call it ${name.word(w.form)}${how}.`, site: e.site, word: e.c, tab: 'word' }); }
    else if (e.type === 'silence') { const kin = leftovers(W, e.fam, GENS); out.push({ g: e.g, big: 1, mark: 'dark', text: `The last village speaking ${TONGUE[e.fam]} gives it up${kin.size ? `. In the year 3000, ${count(kin.size, 'of its words is', 'of its words are')} still in use in other people’s mouths` : ' and nothing of it is left'}.`, site: e.site, tab: 'song' }); }
  }
  // a few villages that changed language and kept the song
  const kept = W.log.filter((e) => e.type === 'shift' && e.songKept);
  for (const e of kept.filter((_, i) => i % Math.max(1, Math.ceil(kept.length / 3)) === 0).slice(0, 3)) out.push({ g: e.g, text: `${N(e.site, e.g)} gives up ${TONGUE[e.from]}. The children are still sung to sleep in it.`, site: e.site, tab: 'song' });
  // the sound changes that travelled farthest
  for (const ch of W.changes.slice().sort((a, b) => reach(b) - reach(a)).slice(0, 7)) out.push({ g: ch.g, change: ch, text: `In ${N(ch.origin, ch.g)}, ${ruleById[ch.rule].name}. The habit spreads to ${count(reach(ch) - 1, 'other village')}.`, site: ch.origin });
  // the best mishearings, spread through time
  const mis = W.log.filter((e) => e.type === 'misheard' && /^(n|v)$/.test(CONCEPTS[e.was].pos) && famAt(W, e.site, e.g) >= 0), slots = new Map();
  const told = new Set();
  for (const e of mis) { const k = Math.floor(e.g / 14), pair = e.was + '>' + e.c; if (!slots.has(k) && !told.has(pair)) { slots.set(k, e); told.add(pair); } }
  for (const e of slots.values()) {
    const so = songAt(W, e.site, e.g); if (!so) continue;
    let q = 0; for (let i = 0; i < so.lines.length; i++) { if (e.k < q + so.lines[i].length) { out.push({ g: e.g, text: `In ${N(e.site, e.g)} the children sing “${readLine(PEOPLES[so.people].song.read[i], so.lines[i], (f) => name.word(f)).replace(/[.,?]$/, '')}”. It used to be ${CONCEPTS[e.was].pos === 'v' ? CONCEPTS[e.was].third : 'the ' + CONCEPTS[e.was].gloss}.`, site: e.site, tab: 'song' }); break; } q += so.lines[i].length; }
  }
  return out.sort((a, b) => a.g - b.g || (b.big || 0) - (a.big || 0));
}

// Who could still follow whom
export function followers(W, s, g) {
  return W.island.sites.map((x) => x.id).filter((x) => x !== s && famAt(W, x, g) >= 0).map((x) => [x, understanding(W, s, x, g), W.island.cost[s][x]]).sort((a, b) => b[1] - a[1]);
}
