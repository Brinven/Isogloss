// Everything in words: the lullaby, the life of a word, the life of a village.

import { famAt, wordAt, nameAt, songAt, readLine, trackAt, lineage, yearOf, understanding, SLOT_NAME, SLOT_RIVER, SLOT_SONG, GENS } from '../sim.js';
import { CONCEPTS, PEOPLES } from '../concepts.js';
import { ruleById } from '../rules.js';
import { TONGUE, count, cap, listOf, placeName, nameMeaning, lateYear, songPath, songSiteAt, showcase, chronicle, followers, reach, languages } from './chronicle.js';

export function h(tag, at, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(at || {})) { if (v === undefined || v === false || v === null) continue; if (k === 'on') for (const [n, f] of Object.entries(v)) e.addEventListener(n, f); else if (k === 'cls') e.className = v; else e.setAttribute(k, v === true ? '' : v); }
  for (const c of kids.flat(9)) if (c !== null && c !== undefined && c !== false) e.append(c.nodeType ? c : String(c));
  return e;
}
const q = (t) => `“${t}”`;

export function makePanel(root, app) {
  const S = app.state, word = (f) => app.spell(f), nm = (f) => app.name(f), names = Object.assign(nm, { word });
  const place = (s, g = S.g) => placeName(S.W, s, g, nm);
  const villageLink = (s, g = S.g) => h('button', { cls: 'link place', type: 'button', on: { click: () => app.select(s) } }, place(s, g));
  // a word you can press to hear
  const sound = (n, cls = '', write = word) => h('button', { cls: 'say ' + cls, type: 'button', title: 'Hear it', 'data-n': n.id, on: { click: (e) => { e.stopPropagation(); app.say(n.form, e.currentTarget); } } }, write(n.form));
  const button = (label, fn, cls = '') => h('button', { cls: 'btn ' + cls, type: 'button', on: { click: fn } }, label);

  // ---------- the lullaby ----------
  const english = (so, first) => so.lines.map((l, i) => readLine(PEOPLES[so.people].song.read[i], l, word, first));
  const firstSong = (p) => { const W = S.W, L = W.protos[p]; return PEOPLES[p].song.words.map((ws) => ws.map((id) => { const c = CONCEPTS.find((x) => x.id === id).i; return { n: L[c], was: c, sense: c, state: 'kept' }; })); };
  const STATE = { kept: 'still means what it did', drifted: 'the word has come to mean something else', misheard: 'heard as another word', fossil: 'nobody knows this word any more' };
  const songLines = (so, s) => so.lines.map((l, i) => h('li', {},
    h('div', { cls: 'gloss' }, l.map((t) => h('button', { type: 'button', cls: 'tok ' + t.state, title: STATE[t.state] + '. Open its story', on: { click: () => app.openToken(s, t.k) } }, h('span', { cls: 'w' }, word(t.n.form)), h('span', { cls: 'm' }, t.sense < 0 ? '?' : CONCEPTS[t.sense].gloss)))),
    h('p', { cls: 'eng' }, readLine(PEOPLES[so.people].song.read[i], l, word))));
  const songCount = (so) => {
    const t = so.lines.flat(), n = (k) => t.filter((x) => x.state === k).length, k = n('kept'), m = n('misheard'), d = n('drifted'), f = n('fossil'), parts = [];
    if (k === t.length) return 'Every word still means what it meant at first.';
    parts.push(`${k} still mean${k === 1 ? 's' : ''} what ${k === 1 ? 'it' : 'they'} did`);
    if (d) parts.push(`${d} ${d === 1 ? 'has' : 'have'} drifted to another meaning`);
    if (m) parts.push(`${m} ${m === 1 ? 'was' : 'were'} misheard into other words`);
    if (f) parts.push(`${f} mean${f === 1 ? 's' : ''} nothing to anyone`);
    return `Of its ${t.length} words, ${listOf(parts)}.`;
  };
  const songView = (s) => {
    const W = S.W, g = S.g, so = songAt(W, s, g), fam = famAt(W, s, g), path = songPath(W, s, g), first = path[path.length - 1];
    const foreign = so.people !== fam, el = [];
    if (foreign) el.push(h('p', { cls: 'note' }, `The people here speak ${TONGUE[fam]} now. The song is in ${TONGUE[so.people]}, which they no longer understand.`));
    el.push(h('ol', { cls: 'song' }, songLines(so, s)));
    el.push(h('div', { cls: 'row' }, button('Sing it', () => app.sing(s, 'now'), 'main'), g - first[0] > 12 ? button('Sing it down the years', () => app.sing(s, 'years')) : null));
    el.push(h('p', { cls: 'tally' }, songCount(so), ' Press a word for its story.'));
    if (so.lines.flat().some((t) => t.state !== 'kept')) el.push(h('div', { cls: 'first' }, h('h3', {}, 'What it said at first'), h('p', { cls: 'verse' }, english(so, true).map((l, i) => [i ? h('br') : null, l]))));
    return el;
  };

  // ---------- the life of a word ----------
  const step = (g, form, body, cls = '') => h('li', { cls }, h('span', { cls: 'yr' }, g), h('div', {}, form, body));
  const changeNote = (ch) => { const r = ruleById[ch.rule], n = reach(ch) - 1; return [h('p', {}, cap(r.name) + '.'), h('p', { cls: 'real' }, r.real), h('button', { cls: 'link', type: 'button', on: { click: () => app.openLens(ch) } }, `Began in ${place(ch.origin, ch.g)}${n ? `, reached ${count(n, 'more village')}` : ' and stayed there'}. See where`)]; };
  function story(n, depth = 0) {
    const W = S.W, rows = [], line = lineage(n), late = lateYear(W);
    line.forEach((k) => {
      const t = k.how, yr = String(yearOf(k.g)), f = sound(k, 'big');
      const G = (c) => q(CONCEPTS[c].gloss);
      if (t.t === 'root') rows.push(step(t.fam === 1 ? '0' : t.fam === 0 ? 'before 0' : `before ${yearOf(late)}`, f, h('p', {}, t.fam === 1 ? `The word for ${G(t.c)} that came on the boat.` : t.fam === 0 ? `The elder word for ${G(t.c)}, already old when this map begins.` : `The late-comers’ word for ${G(t.c)}, from wherever they lived before.`)));
      else if (t.t === 'sound') rows.push(step(yr, f, changeNote(W.changes[t.ch])));
      else if (t.t === 'shift') rows.push(step(yr, f, [h('p', {}, t.displaced ? `Pushed out of its old job by a newer word, it settled for a smaller one: from ${G(t.s.from)} to ${G(t.s.to)}.` : `The word for ${G(t.s.from)} began to be used for ${G(t.s.to)}.`), h('p', { cls: 'real' }, t.s.real)], 'turn'));
      else if (t.t === 'loan') rows.push(step(yr, f, h('p', {}, `${k.site >= 0 ? place(k.site, k.g) : 'The village'} took it from ${place(t.from, k.g)}`, t.fam !== famAt(W, k.site, k.g) ? `, out of ${TONGUE[t.fam]}` : '', k.prev && word(k.prev.form) !== word(k.form) ? `, where people said ${word(k.prev.form)}.` : '.'), 'turn'));
      else if (t.t === 'coin') rows.push(step(yr, f, [h('p', {}, `Nobody can say where this word for ${G(t.c)} came from. One day in ${place(k.site, k.g)} it is simply there.`), h('p', { cls: 'real' }, 'English dog is the same. It turns up a thousand years ago with no relatives at all.')], 'turn'));
      else if (t.t === 'comp') rows.push(step(yr, f, [h('p', {}, `Made in ${place(k.site, k.g)} out of ${G(t.k.a)} and ${G(t.k.b)}, to mean ${G(t.k.to)}.`), h('p', { cls: 'real' }, t.k.real), parts(t.parts, [t.k.a, t.k.b], depth)], 'turn'));
      else if (t.t === 'name') rows.push(step(yr, f, [h('p', {}, `The founders called it ${q(CONCEPTS[t.a].gloss + ' ' + CONCEPTS[t.b].gloss)}.`), parts(t.parts, [t.a, t.b], depth)], 'turn'));
      else if (t.t === 'landname2') rows.push(step('before 0', f, [h('p', {}, `The elder people called it ${q(CONCEPTS[t.a].gloss + ' ' + CONCEPTS[t.b].gloss)}.`), parts(t.parts, [t.a, t.b], depth)], 'turn'));
      else if (t.t === 'landname' || t.t === 'name1') rows.push(step(t.t === 'name1' ? yr : 'before 0', f, [h('p', {}, `Used as its name. It is only the elder word for ${G(t.c)}: ask someone what that is, and that is what they say.`), t.t === 'landname' ? h('p', { cls: 'real' }, 'The River Avon is this too. Avon is the old British word for a river.') : null], 'turn'));
      else if (t.t === 'learned') rows.push(step(yr, f, h('p', {}, t.inPlace ? 'The village changed its language. The name stayed, and fitted itself to the new speech.' : t.from >= 0 ? `The people of ${place(k.site, k.g)} learned the name from ${place(t.from, k.g)}, without asking what it meant.` : `The people of ${place(k.site, k.g)} learned the name from the elder people, without asking what it meant.`), 'turn'));
      else if (t.t === 'substrate') rows.push(step(yr, f, h('p', {}, `When ${place(k.site, k.g)} gave up ${TONGUE[t.fam]}, this word for ${G(t.c)} was one of the few it kept.`), 'turn'));
      else if (t.t === 'carried') rows.push(step(yr, f, h('p', {}, `${place(k.site, k.g)} gave up ${TONGUE[t.fam]}, but went on singing in it.`), 'turn'));
      else if (t.t === 'misheard') rows.push(step(yr, f, [h('p', {}, `It meant nothing to anyone by now. Somebody in ${place(k.site, k.g)} heard the word for ${G(t.c)} in it, and sang that.`), h('p', { cls: 'real' }, 'The word for this is mondegreen, after a listener who heard “laid him on the green” as “Lady Mondegreen”.')], 'turn hot'));
      else if (t.t === 'mended') rows.push(step(yr, f, h('p', {}, `The old word was gone. Someone who knew what the line was about sang the everyday word for ${G(t.c)} instead.`), 'turn'));
    });
    return rows;
  }
  const parts = (ps, cs, depth) => (depth > 2 ? null : h('div', { cls: 'parts' }, ps.map((p, i) => h('details', {}, h('summary', {}, `Where ${q(CONCEPTS[cs[i]].gloss)} came from: `, word(p.form)), h('ol', { cls: 'story sub' }, story(p, depth + 1))))));
  // what the word came to mean, in the song, while its sound was changing
  const senseRows = (s, k, was) => {
    const W = S.W, path = songPath(W, s, S.g), rows = [];
    for (let i = path.length - 1; i >= 0; i--) {
      const [from, site] = path[i], to = i > 0 ? path[i - 1][0] : S.g; let prev = trackAt(W.sense[site][k], from);
      for (const [g, c] of W.sense[site][k]) {
        if (g <= from || g > to || c === prev) continue;
        const n = wordAt(W, site, SLOT_SONG + k, g); if (!n) continue;
        const fresh = n.g === g && /misheard|mended|carried/.test(n.how.t);
        if (!fresh) {
          if (c < 0 && prev >= 0) { const now = wordAt(W, site, prev, g); rows.push([g, h('p', {}, `In everyday speech ${place(site, g)} has stopped using it for ${q(CONCEPTS[prev].gloss)}`, now ? [' and says ', sound(now), ' instead'] : '', '. It lives on only in the song.'), 'lost']); }
          else if (c >= 0) rows.push([g, h('p', {}, `To anyone listening it now sounds like the word for ${q(CONCEPTS[c].gloss)}, and that is what they take it to mean.`), 'turn hot']);
        }
        prev = c;
      }
    }
    return rows;
  };
  const wordView = (s) => {
    const W = S.W, g = S.g, tok = S.token, n = tok !== null ? wordAt(W, s, SLOT_SONG + tok, g) : S.land !== null ? wordAt(W, s, S.land, g) : wordAt(W, s, S.word, g);
    if (!n) return [h('p', { cls: 'note' }, `Nobody in ${place(s)} has a word for ${q(CONCEPTS[S.word].gloss)} yet.`)];
    const el = [], line = lineage(n); let rows = story(n), head;
    if (tok !== null) {
      const t = songAt(W, s, g).lines.flat()[tok];
      head = [h('h3', {}, 'A word from the lullaby'), h('p', { cls: 'lead' }, `It first meant ${q(CONCEPTS[t.was].gloss)}. `, t.state === 'fossil' ? 'Now nobody knows what it means.' : t.sense === t.was ? 'It still does.' : `The children think it is ${q(CONCEPTS[t.sense].gloss)}.`)];
      const extra = senseRows(s, tok, t.was).map(([y, body, cls]) => ({ y, el: step(String(yearOf(y)), null, body, cls) }));
      const all = line.map((k, i) => ({ y: k.g, el: rows[i] })).concat(extra); rows = all.map((x, i) => [x, i]).sort((a, b) => a[0].y - b[0].y || a[1] - b[1]).map((x) => x[0].el);
    } else if (S.land !== null) head = [h('h3', {}, S.land === SLOT_NAME ? 'The name of the village' : S.land < SLOT_RIVER + 8 ? 'The name of a river' : 'The name of a mountain')];
    else head = [h('h3', {}, `The word for ${q(CONCEPTS[S.word].gloss)}`)];
    el.push(...head, h('div', { cls: 'nowform' }, sound(n, 'huge', S.land !== null && tok === null ? nm : word), app.state.ipa ? null : h('span', { cls: 'ipa' }, '[' + app.ipa(n.form) + ']')));
    if (line.length > 2) el.push(h('div', { cls: 'row' }, button('Hear it change', () => app.hearLine(line, root), 'main')));
    el.push(h('ol', { cls: 'story' }, rows));
    if (tok !== null) el.push(h('div', { cls: 'row' }, button('Back to the song', () => app.tab('song'))));
    return el;
  };

  // ---------- the life of a village ----------
  const lifeView = (s) => {
    const W = S.W, g = S.g, el = [], ev = [], fam = famAt(W, s, g);
    const f = followers(W, s, g), good = f.filter((x) => x[1] >= 0.6), near = f.slice().sort((a, b) => a[2] - b[2])[0], far = good.slice().sort((a, b) => b[2] - a[2])[0];
    const pct = (u) => Math.round(u * 100) + '%';
    el.push(h('h3', {}, 'Who they can talk to'));
    if (near) el.push(h('p', {}, 'The nearest village, ', villageLink(near[0]), `, would catch about ${pct(near[1])} of what is said here. `, good.length ? [`${cap(count(good.length, 'village'))} would follow most of it. The farthest is `, villageLink(far[0]), '.'] : 'Nowhere else would follow most of it.', f.length && f[0][0] !== near[0] ? [' Best understood in ', villageLink(f[0][0]), `, ${pct(f[0][1])}.`] : ''));
    el.push(h('div', { cls: 'row' }, button('Show on the map', () => app.layer('speech'))));
    for (const e of W.log) {
      if (e.g > g) break;
      if (e.type === 'elders' && e.sites.includes(s)) ev.push([0, 'Already standing when the map begins.']);
      if (e.type === 'landing' && (e.site === s || (e.sites || []).includes(s))) ev.push([e.g, e.fam === 1 ? 'The boat people come ashore here.' : e.site === s ? 'The late-comers come ashore here.' : 'Taken by the late-comers.']);
      if (e.site !== s && !(e.sites || []).includes(s)) continue;
      if (e.type === 'founded' || e.type === 'resettled') ev.push([e.g, [e.type === 'founded' ? 'Founded by people from ' : 'Settled again, by people from ', villageLink(e.from, e.g), '.']]);
      if (e.type === 'plague') ev.push([e.g, 'Left empty after a terrible winter.']);
      if (e.type === 'shift') ev.push([e.g, `Gives up ${TONGUE[e.from]} for ${TONGUE[e.to]}.${e.songKept ? ' Keeps the old lullaby.' : ''}`]);
      if (e.type === 'thing') { const w = wordAt(W, s, e.c, e.g); if (w) ev.push([e.g, ['Makes the first ' + CONCEPTS[e.c].gloss + ' on the island, and calls it ', sound(w), '.']]); }
    }
    for (const ch of W.changes) if (ch.adopt[s] !== undefined && ch.adopt[s] <= g && ch.words[s]) ev.push([ch.adopt[s], [`${cap(ruleById[ch.rule].name)}. `, h('button', { cls: 'link', type: 'button', on: { click: () => app.openLens(ch) } }, 'See where')], ch.origin === s ? 'own' : '']);
    const from = W.fam[s].filter((x) => x[0] <= g && x[1] >= 0), since = (() => { let b = 0; for (const [y, v] of W.fam[s]) { if (y > g) break; if (v < 0) b = -1; else if (b < 0) b = y; } return Math.max(0, b); })();
    el.push(h('h3', {}, 'What happened here'), h('ol', { cls: 'events' }, ev.map((e, i) => [e, i]).sort((a, b) => a[0][0] - b[0][0] || a[1] - b[1]).map(([[y, t, c]]) => h('li', { cls: c || '' }, h('span', { cls: 'yr' }, yearOf(y)), h('div', {}, t)))));
    if (!from.length || since < 0 || fam < 0) return el;
    return el;
  };

  // ---------- first page and chronicle ----------
  const intro = () => {
    const W = S.W, s = showcase(W), so = songAt(W, s, GENS), P = 1, first = firstSong(P);
    return [
      h('h2', {}, 'What became of the lullaby'),
      h('p', {}, `In the year 0 a boat landed at ${place(W.landing, 0)}. This is what the people in it sang to their children:`),
      h('blockquote', {}, h('p', { cls: 'verse' }, first.map((l, i) => [i ? h('br') : null, readLine(PEOPLES[P].song.read[i], l, word)])), h('p', { cls: 'orig' }, first.map((l, i) => [i ? h('br') : null, l.map((t) => word(t.n.form)).join(' ')])), button('Hear it', () => app.singFirst(P))),
      h('p', {}, `Three thousand years later, in `, villageLink(s, GENS), `, this is what the same song has become:`),
      h('blockquote', { cls: 'now' }, h('p', { cls: 'verse' }, so.lines.map((l, i) => [i ? h('br') : null, readLine(PEOPLES[so.people].song.read[i], l, word)])), h('p', { cls: 'orig' }, so.lines.map((l, i) => [i ? h('br') : null, l.map((t) => word(t.n.form)).join(' ')])), button('Hear it', () => app.sing(s, 'now'), 'main')),
      h('p', {}, 'Nobody changed it on purpose. Sounds wore down, words went out of use, and when a line stopped making sense, some child heard a new one in it.'),
      h('p', {}, 'Press any village to hear its version. Choose a word to see what every village calls it, and follow it back to where it started. Drag the year to watch it happen.'),
    ];
  };
  let chron = null, chronFor = '';
  const chronicleView = () => {
    const W = S.W; const key = W.seed + S.ipa; if (chronFor !== key) { chron = chronicle(W, names); chronFor = key; }
    const nl = languages(W, S.g).length, nv = W.island.sites.filter((s) => famAt(W, s.id, S.g) >= 0).length;
    return [h('h2', {}, 'What happened on the island'),
      h('p', { cls: 'tally' }, `In the year ${yearOf(S.g)}: ${count(nv, 'village')}, and roughly ${count(nl, 'language')}, depending on where you draw the line.`, S.g > 90 && nl > 14 ? ' That is not many. Vanuatu was settled about three thousand years ago and has well over a hundred.' : ''),
      h('ol', { cls: 'events chron' }, chron.map((e) => h('li', { cls: (e.big ? 'big ' : '') + (e.g > S.g ? 'later' : ''), 'data-g': e.g }, h('span', { cls: 'yr' }, yearOf(e.g)), h('button', { type: 'button', on: { click: () => app.openEvent(e) } }, e.text))))];
  };

  // ---------- putting it together ----------
  const api = {};
  api.render = (keepScroll) => {
    const W = S.W, y = root.scrollTop; if (!W || !W.done) return;
    const s = S.sel, g = S.g, out = [];
    if (s < 0) {
      out.push(h('div', { cls: 'tabs', role: 'tablist' }, [['home', 'The song'], ['chron', 'The years']].map(([k, t]) => h('button', { type: 'button', role: 'tab', 'aria-selected': S.home === k ? 'true' : 'false', on: { click: () => { S.home = k; api.render(); } } }, t))));
      out.push(h('div', { cls: 'body' }, S.home === 'home' ? intro() : chronicleView()));
    } else {
      const fam = famAt(W, s, g), n = nameAt(W, s, g);
      out.push(h('header', {}, h('button', { type: 'button', cls: 'back', on: { click: () => app.select(-1) } }, 'Whole island'),
        n ? h('h2', { cls: 'vname' }, sound(n, 'bare', nm)) : h('h2', { cls: 'vname' }, 'Nobody here'),
        fam < 0 ? h('p', { cls: 'sub' }, (() => { const nx = W.fam[s].find((x) => x[0] > g && x[1] >= 0); return `In the year ${yearOf(g)} nobody lives here${nx ? `. People come in ${yearOf(nx[0])}.` : '.'}`; })())
          : h('p', { cls: 'sub' }, h('button', { type: 'button', cls: 'link', on: { click: () => app.openLand(s, SLOT_NAME) } }, q(nameMeaning(n))), `. They speak ${TONGUE[fam]}.`)));
      if (fam >= 0) {
        out.push(h('div', { cls: 'tabs', role: 'tablist' }, [['song', 'The song'], ['word', 'A word'], ['life', 'The village']].map(([k, t]) => h('button', { type: 'button', role: 'tab', 'aria-selected': S.tab === k ? 'true' : 'false', on: { click: () => app.tab(k) } }, t))));
        out.push(h('div', { cls: 'body' }, S.tab === 'song' ? songView(s) : S.tab === 'word' ? wordView(s) : lifeView(s)));
      }
    }
    // redrawing must not throw a keyboard user back to the top of the page
    const had = document.activeElement, inside = root.contains(had) && had !== root, label = inside ? had.textContent : '';
    root.replaceChildren(...out); root.scrollTop = keepScroll ? y : 0;
    if (inside) ([...root.querySelectorAll('button, summary')].find((b) => b.textContent === label) || root).focus({ preventScroll: true });
  };
  api.follow = () => { const l = [...root.querySelectorAll('.chron li')]; let t = null; for (const e of l) { const past = +e.dataset.g <= S.g; e.classList.toggle('later', !past); if (past) t = e; } if (t && S.playing) root.scrollTo({ top: t.offsetTop - root.clientHeight * 0.6 }); };
  return api;
}
