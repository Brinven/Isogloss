// The page itself.

import { simulate, famAt, wordAt, songAt, readLine, trackAt, yearOf, SLOT_NAME, SLOT_SONG, GENS } from '../sim.js';
import { CONCEPTS, PEOPLES, ci, byId } from '../concepts.js';
import { spell, spellName, ipa } from '../phon.js';
import { ruleById } from '../rules.js';
import { makeMap, INKS } from './map.js';
import { makePanel, h } from './panel.js';
import { say, perform, hush, audioReady } from './audio.js';
import { songSiteAt, songPath, placeName, count, cap, reach, TONGUE } from './chronicle.js';

const $ = (id) => document.getElementById(id);
const root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)');
const DEFAULT = 'salt-owl';
const A = 'salt winter long small red cold green white black old new bitter sweet warm sleeping lost quiet first last high low north grey wet far'.split(' ');
const B = 'owl moon stone river seal bell boat bread gull rope wolf ash horn wind lamp thorn bee star door net heron whale root song hearth'.split(' ');

const S = { W: null, g: GENS, layer: 'word', word: ci('moon'), sel: -1, tab: 'song', home: 'home', token: null, land: null, ipa: false, playing: false, lens: null, singing: 0 };
const map = makeMap($('map'));
const app = { state: S };
app.spell = (f) => (S.ipa ? ipa(f) : spell(f));
app.name = (f) => (S.ipa ? ipa(f) : spellName(f));
app.ipa = ipa;
map.spell = app.spell; map.name = app.name;
const panel = makePanel($('panel'), app);

// ---------- drawing ----------
let dirty = false, nightTo = 0, nightT = 0, glide = null, homeView = null;
const dark = () => { const t = root.dataset.theme; return t === 'dark' || (t !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches); };
function draw() { if (!dirty) { dirty = true; requestAnimationFrame(frame); } }
function frame(now) {
  dirty = false;
  if (map.night !== nightTo) { const dt = nightT ? Math.min(60, now - nightT) : 16; nightT = now; const v = still.matches ? 1 : dt / 1300; map.night = nightTo > map.night ? Math.min(nightTo, map.night + v) : Math.max(nightTo, map.night - v); if (map.night !== nightTo) draw(); else nightT = 0; }
  if (glide) { const t = still.matches ? 1 : Math.min(1, (now - (glide.t0 ??= now)) / 1100), e = t * t * (3 - 2 * t), a = glide.from, b = glide.to; map.view = { k: a.k + (b.k - a.k) * e, x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e }; if (t < 1) draw(); else glide = null; }
  Object.assign(map, { W: S.W, g: S.g, layer: S.layer, word: S.word, sel: S.sel, lens: S.lens, ipa: S.ipa });
  map.draw();
}
const setNight = () => { nightTo = S.singing || dark() ? 1 : 0; document.body.classList.toggle('singing', !!S.singing); root.classList.toggle('night', nightTo === 1); draw(); };
new MutationObserver(setNight).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', setNight);

function insets() {
  const wide = innerWidth >= 900;
  map.inset = wide ? { l: 24, r: 24, t: 118, b: 20 } : { l: 6, r: 6, t: 74, b: 6 };
}
// make room under the island for the words of the song, then put the map back
const moveTo = (to) => { glide = { from: { ...map.view }, to }; draw(); };
function songView() { const now = { ...map.view }; homeView ??= now; const wide = innerWidth >= 900; insets(); map.inset.t = wide ? 70 : 40; map.inset.b = Math.min($('map').clientHeight * 0.45, wide ? 250 : 165); map.fit(); const to = { ...map.view }; map.view = now; insets(); moveTo(to); }
function usualView() { if (homeView) moveTo(homeView); homeView = null; }
new ResizeObserver(() => { if (S.W) { glide = homeView = null; insets(); map.fit(); draw(); if (S.singing) songView(); } }).observe($('map'));

// ---------- the legend ----------
function legend() {
  const W = S.W, el = $('legend'); if (!W || !W.done) return;
  if (S.lens) {
    const r = ruleById[S.lens.rule], by = Object.values(S.lens.adopt).filter((g) => g <= S.g).length;
    el.replaceChildren(h('p', { cls: 'lens' }, h('b', {}, cap(r.name) + '.'), ` Began in ${placeName(W, S.lens.origin, S.lens.g, app.name)} in ${yearOf(S.lens.g)}. By the year ${yearOf(S.g)}, ${count(by, 'village')} had made the change.`, h('span', {}, ' The red line round them is an isogloss.')), h('button', { type: 'button', cls: 'chip', on: { click: () => app.openLens(null) } }, 'Close'));
    return;
  }
  if (S.layer === 'word') {
    const n = new Map(); let total = 0;
    for (const { id } of W.island.sites) { const w = famAt(W, id, S.g) >= 0 && wordAt(W, id, S.word, S.g); if (!w) continue; total++; if (!n.has(w.cog)) { let r = w; while (r.prev) r = r.prev; n.set(w.cog, { c: 0, r, w, id }); } n.get(w.cog).c++; }
    const top = [...n].sort((a, b) => b[1].c - a[1].c), dk = nightTo ? 1 : 0;
    const origin = (r) => { const t = r.how; return t.t === 'root' ? ['elder', 'boat people', 'late-comers'][t.fam] : t.t === 'comp' ? `${CONCEPTS[t.k.a].gloss} + ${CONCEPTS[t.k.b].gloss}` : t.t === 'coin' ? 'origin unknown' : ''; };
    const meaning = (r) => (r.how.t === 'root' && r.how.c !== S.word ? `once “${CONCEPTS[r.how.c].gloss}”, ` : r.how.t === 'comp' && r.how.k.to !== S.word ? `once “${CONCEPTS[r.how.k.to].gloss}”, ` : r.how.t === 'coin' && r.how.c !== S.word ? `once “${CONCEPTS[r.how.c].gloss}”, ` : '');
    el.replaceChildren(...(total ? top.slice(0, 5).map(([cog, x]) => h('button', { type: 'button', cls: 'set', title: 'Open this word’s story', on: { click: () => { S.token = S.land = null; app.select(x.id, 'word'); } } }, h('i', { style: `background:${map.inkOf(cog)[dk]}` }), h('b', {}, app.spell(x.r.form)), h('span', {}, `${x.c}`), h('small', {}, meaning(x.r) + origin(x.r)))) : [h('p', {}, `Nobody has one yet. Try a later year.`)]), top.length > 5 ? h('p', { cls: 'more' }, `and ${count(top.length - 5, 'rarer word')}`) : '');
  } else if (S.sel >= 0 && famAt(W, S.sel, S.g) >= 0) el.replaceChildren(h('p', {}, 'How much of the talk in ', h('b', {}, placeName(W, S.sel, S.g, app.name)), ' each village would catch.'));
  else el.replaceChildren(h('p', {}, 'Villages that went through the same changes share a colour. Lines divide the three peoples. Press a village to see who would understand it.'));
}

function refresh(keep) { $('year').textContent = yearOf(S.g); $('time').value = S.g; $('time').setAttribute('aria-valuetext', 'Year ' + yearOf(S.g)); $('time').style.setProperty('--at', (S.g / GENS) * 100 + '%'); legend(); draw(); if (keep !== 'nopanel') panel.render(keep); }

// ---------- what can be done ----------
app.select = (s, tab) => { stopSong(); S.sel = s; if (tab) S.tab = tab; else if (s >= 0 && S.layer === 'word' && S.tab === 'life') S.tab = 'word'; if (s < 0) S.token = S.land = null; refresh(); };
app.tab = (t) => { S.tab = t; if (t !== 'word') { S.token = null; S.land = null; } refresh(); };
app.layer = (l) => { S.layer = l; S.lens = null; document.querySelectorAll('[data-layer]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.layer === l ? 'true' : 'false')); $('bar').classList.toggle('speech', l !== 'word'); refresh(true); };
app.setWord = (i) => { S.word = i; S.token = S.land = null; $('wordname').textContent = CONCEPTS[i].gloss; if (S.layer !== 'word') { app.layer('word'); } S.lens = null; if (S.sel >= 0) S.tab = 'word'; refresh(); };
app.openToken = (s, k) => { S.sel = s; S.token = k; S.land = null; S.tab = 'word'; refresh(); };
app.openLand = (s, slot) => { S.sel = s; S.land = slot; S.token = null; S.tab = 'word'; refresh(); };
app.openLens = (ch) => { S.lens = ch; if (ch) { const last = Math.max(...Object.values(ch.adopt)); if (S.g < last) S.g = last; } refresh(true); };
app.openEvent = (e) => { stopPlay(); S.g = e.g; S.lens = e.change || null; if (e.word !== undefined) { S.word = e.word; $('wordname').textContent = CONCEPTS[e.word].gloss; app.layer('word'); } if (e.change) { S.g = Math.min(GENS, Math.max(...Object.values(e.change.adopt))); } else if (e.site !== undefined && e.tab) { S.sel = e.site; S.tab = e.tab; S.token = S.land = null; } refresh(!!e.change); };
app.say = (form, el) => { if (S.singing) stopSong(); const ms = say(form); if (el) { el.classList.add('on'); setTimeout(() => el.classList.remove('on'), ms); } return ms; };
let hearing = 0;
app.hearLine = async (line, host) => { const me = ++hearing; for (const n of line) { if (me !== hearing) return; const el = host.querySelector(`.story > li > div > [data-n="${n.id}"]`); if (el) el.scrollIntoView({ block: 'center', behavior: still.matches ? 'auto' : 'smooth' }); const ms = app.say(n.form, el); await new Promise((ok) => setTimeout(ok, ms + 260)); } };

// ---------- singing, by night ----------
function stopSong() { hearing++; if (!S.singing) return; S.singing = 0; map.singing = null; hush(); usualView(); $('lyric').hidden = true; if (S.back !== undefined) { S.g = S.back; S.back = undefined; } setNight(); refresh(true); }
async function performVerses(verses, restore) {
  stopPlay(); stopSong(); const me = (S.singing = Date.now()); S.back = restore; S.lens = null; setNight(); $('lyric').hidden = false; songView(); $('lwords').replaceChildren(); $('leng').textContent = ''; $('lwhere').textContent = '';
  legend();
  await perform(verses, {
    cancelled: () => S.singing !== me,
    onLine: (v) => {
      if (v.g !== undefined && v.g !== S.g) { S.g = v.g; refresh('nopanel'); }
      map.singing = { site: v.site }; draw();
      $('lwords').replaceChildren(...v.forms.map((f) => h('span', {}, app.spell(f)))); $('leng').textContent = v.english; $('lwhere').textContent = v.where;
    },
    onWord: (k) => [...$('lwords').children].forEach((e, i) => e.classList.toggle('on', i === k)),
  });
  if (S.singing === me) stopSong();
}
const verseOf = (s, g, i) => { const so = songAt(S.W, s, g), P = PEOPLES[so.people].song; return { site: s, g, people: so.people, forms: so.lines[i].map((t) => t.n.form), notes: so.tune[i], english: readLine(P.read[i], so.lines[i], app.spell), where: `${placeName(S.W, s, g, app.name)}, year ${yearOf(g)}` }; };
app.sing = (s, how) => {
  const now = famAt(S.W, s, S.g) >= 0 ? S.g : GENS, verses = [];
  if (how === 'now') for (let i = 0; i < 4; i++) verses.push(verseOf(s, now, i));
  else { const path = songPath(S.W, s, now), start = path[path.length - 1][0]; for (let i = 0; i < 4; i++) { const g = Math.round(start + ((now - start) * i) / 3); verses.push(verseOf(songSiteAt(S.W, s, now, g), g, i)); } }
  performVerses(verses, S.g);
};
app.singFirst = () => { const v = []; for (let i = 0; i < 4; i++) v.push(verseOf(S.W.landing, 0, i)); performVerses(v, S.g); };

// ---------- time ----------
let timer = 0;
function stopPlay() { if (!S.playing) return; S.playing = false; clearInterval(timer); $('play').classList.remove('on'); $('play').setAttribute('aria-label', 'Play the years'); panel.render(true); }
function play() {
  if (S.playing) return stopPlay();
  stopSong(); if (S.g >= GENS) S.g = 0; S.playing = true; $('play').classList.add('on'); $('play').setAttribute('aria-label', 'Pause');
  timer = setInterval(() => { if (S.g >= GENS) return stopPlay(); S.g++; if (S.sel >= 0) refresh(true); else { refresh('nopanel'); if (S.home === 'chron') panel.follow(); } }, 150);
}
$('play').onclick = play;
$('time').oninput = (e) => { stopPlay(); if (S.singing) stopSong(); S.g = +e.target.value; refresh(true); };

function marks() {
  const names = { landing: (e) => (e.fam === 1 ? 'The boat lands' : 'The late-comers land'), plague: () => 'A terrible winter', silence: (e) => cap(TONGUE[e.fam]) + ' falls silent' };
  $('marks').replaceChildren(...S.W.log.filter((e) => names[e.type]).map((e) => h('button', { type: 'button', cls: e.type, title: `${names[e.type](e)}, ${yearOf(e.g)}`, 'aria-label': `${names[e.type](e)}, ${yearOf(e.g)}`, style: `left:${(e.g / GENS) * 100}%`, on: { click: () => { stopPlay(); S.g = e.g; refresh(true); } } })));
}

// ---------- choosing a word ----------
const GROUPS = { nature: 'Land and sky', time: 'Time', place: 'Places', plant: 'Plants', people: 'People', spirit: 'Unseen things', body: 'The body', animal: 'Animals', food: 'Food', home: 'The house', mind: 'Talk', number: 'Numbers', small: 'Small words', quality: 'Qualities', deed: 'Doing', late: 'Things made later' };
function words(filter = '') {
  const f = filter.trim().toLowerCase(), out = [];
  for (const [g, title] of Object.entries(GROUPS)) { const l = CONCEPTS.filter((c) => c.group === g && c.gloss.toLowerCase().includes(f)); if (l.length) out.push(h('section', {}, h('h4', {}, title), h('div', {}, l.map((c) => h('button', { type: 'button', 'aria-pressed': c.i === S.word ? 'true' : 'false', on: { click: () => { openWords(false); app.setWord(c.i); } } }, c.gloss))))); }
  $('wordlist').replaceChildren(...(out.length ? out : [h('p', {}, 'The islanders have no word for that.')]));
}
function openWords(on) { $('words').hidden = !on; $('wordbtn').setAttribute('aria-expanded', on ? 'true' : 'false'); if (on) { $('find').value = ''; words(); if (matchMedia('(hover: hover)').matches) $('find').focus(); } }
$('wordbtn').onclick = () => openWords($('words').hidden);
$('find').oninput = (e) => words(e.target.value);
$('find').onkeydown = (e) => { if (e.key === 'Enter') { const b = $('wordlist').querySelector('button'); if (b) b.click(); } };
document.addEventListener('pointerdown', (e) => { if (!$('words').hidden && !e.target.closest('#words, #wordbtn')) openWords(false); });
document.querySelectorAll('[data-layer]').forEach((b) => { b.onclick = () => app.layer(b.dataset.layer); });
$('letters').onclick = () => { S.ipa = !S.ipa; $('letters').setAttribute('aria-pressed', S.ipa ? 'true' : 'false'); refresh(true); };
$('stopsong').onclick = stopSong;

addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { if (!$('words').hidden) openWords(false); else if (S.singing) stopSong(); else if (S.lens) app.openLens(null); else if (S.sel >= 0) app.select(-1); }
  if (e.target.closest('input, button, summary')) return;
  if (e.key === ' ') { e.preventDefault(); play(); }
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { stopPlay(); S.g = Math.max(0, Math.min(GENS, S.g + (e.key === 'ArrowRight' ? 1 : -1))); refresh(true); }
});

// ---------- moving the map ----------
{
  const cv = $('map'), P = new Map(); let moved = 0, pinch = 0;
  const zoom = (f, x, y) => { const k = Math.max(map.base * 0.8, Math.min(map.base * 7, map.view.k * f)), r = k / map.view.k; map.view = { k, x: x - (x - map.view.x) * r, y: y - (y - map.view.y) * r }; draw(); };
  const at = (e) => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  cv.addEventListener('wheel', (e) => { if (!S.W) return; e.preventDefault(); const [x, y] = at(e); zoom(Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0014)), x, y); }, { passive: false });
  cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); P.set(e.pointerId, at(e)); if (P.size === 1) moved = 0; if (P.size === 2) { const [a, b] = [...P.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
  cv.addEventListener('pointermove', (e) => {
    if (!S.W) return; const p = at(e);
    if (!P.has(e.pointerId)) { const s = map.pick(...p); const land = s < 0 && map.pickLand(...p); if (s !== map.hover) { map.hover = s; draw(); } cv.style.cursor = s >= 0 || land ? 'pointer' : 'grab'; return; }
    const o = P.get(e.pointerId); P.set(e.pointerId, p);
    if (P.size === 1) { const dx = p[0] - o[0], dy = p[1] - o[1]; moved += Math.abs(dx) + Math.abs(dy); if (moved > 5) { map.view.x += dx; map.view.y += dy; draw(); } }
    else { moved = 99; const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(d / pinch, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pinch = d; }
  });
  const up = (e) => { const had = P.delete(e.pointerId); if (!had || P.size || moved > 5 || !S.W || !S.W.done) return; const p = at(e), land = map.pickLand(...p); if (land) return app.openLand(land.s, land.slot); const s = map.pick(...p); if (s >= 0) { const t = S.sel < 0 ? (S.layer === 'word' && !S.lens ? 'word' : 'song') : S.tab; S.token = null; S.land = null; app.select(s, t); } };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', (e) => P.delete(e.pointerId));
  cv.addEventListener('pointerleave', () => { if (map.hover !== -1) { map.hover = -1; draw(); } });
  $('zin').onclick = () => zoom(1.5, cv.clientWidth / 2, cv.clientHeight / 2); $('zout').onclick = () => zoom(1 / 1.5, cv.clientWidth / 2, cv.clientHeight / 2); $('zfit').onclick = () => { map.fit(); draw(); };
}

// ---------- growing an island ----------
let growing = 0;
async function growIsland(seed) {
  const me = ++growing; stopSong(); stopPlay(); Object.assign(S, { sel: -1, lens: null, token: null, land: null, home: 'home' });
  $('seed').textContent = seed.replace(/-/g, ' '); document.body.classList.add('growing');
  $('panel').replaceChildren(h('div', { cls: 'body wait' }, h('h2', {}, 'Growing an island'), h('p', {}, 'Three thousand years of people talking, one generation at a time.'), h('p', { cls: 'big', id: 'gy' }, 'Year 0')));
  $('legend').replaceChildren();
  await new Promise((ok) => setTimeout(ok, 30));
  const layer = S.layer; S.layer = 'speech'; let last = performance.now();
  for (const step of simulate(seed)) {
    if (me !== growing) return;
    if (!S.W || S.W !== step.world) { S.W = step.world; map.setIsland(S.W.island); insets(); map.fit(); }
    S.g = step.g;
    if (performance.now() - last > 34) { $('gy').textContent = 'Year ' + yearOf(step.g); $('year').textContent = yearOf(step.g); $('time').value = step.g; $('time').style.setProperty('--at', (step.g / GENS) * 100 + '%'); draw(); await new Promise((ok) => requestAnimationFrame(() => setTimeout(ok, 0))); last = performance.now(); }
  }
  if (me !== growing) return;
  S.W.done = true; S.g = GENS; document.body.classList.remove('growing'); marks(); app.layer(layer);
  panel.render();
}
const seedFrom = () => { const s = decodeURIComponent(location.hash.slice(1)).toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 40); return s || DEFAULT; };
$('new').onclick = () => { const p = (a) => a[Math.floor(Math.random() * a.length)]; location.hash = `${p(A)}-${p(B)}`; };
addEventListener('hashchange', () => growIsland(seedFrom()));
$('wordname').textContent = CONCEPTS[S.word].gloss;
setNight(); map.night = nightTo;
Promise.race([document.fonts ? document.fonts.ready : 0, new Promise((ok) => setTimeout(ok, 800))]).then(() => growIsland(seedFrom()));
if (document.fonts) document.fonts.load('17px "Isogloss Serif"').then(draw, () => {});
