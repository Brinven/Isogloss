// Press everything on several islands at once, and complain about any error or
// any sentence that came out broken.   node tools/monkey.mjs [seed ...]
import { open } from './look.mjs';
const seeds = process.argv.slice(2).length ? process.argv.slice(2) : ['salt-owl', 'winter-bell', 'long-lamp', 'grey-heron'];
const body = async () => {
  const bad = [], nap = (ms) => new Promise((r) => setTimeout(r, ms)), P = document.getElementById('panel'), check = (where) => { const t = document.body.innerText + [...document.querySelectorAll('#lyric, #legend')].map((e) => e.textContent).join(' '); const m = t.match(/.{0,50}(undefined|NaN|\[object|“”|\bnull\b| ,|\.\.| \.|  \?).{0,50}/); if (m) bad.push(where + ': ' + m[0]); if (document.documentElement.scrollWidth > innerWidth) bad.push(where + ': page scrolls sideways'); };
  const btn = (root, re) => [...root.querySelectorAll('button')].filter((b) => re.test(b.textContent.trim())), t = document.getElementById('time'), at = (g) => { t.value = g; t.dispatchEvent(new Event('input')); };
  let n = 0, slow = 0; const go = (b, w) => { const s = performance.now(); b.click(); slow = Math.max(slow, performance.now() - s); n++; check(w); };
  check('start'); go(btn(P, /^The years$/)[0], 'years');
  const ev = P.querySelectorAll('.chron button').length;
  for (let i = 0; i < ev; i++) { const b = P.querySelectorAll('.chron button')[i]; if (!b) { bad.push('chronicle lost event ' + i); break; } const text = b.textContent.slice(0, 40); go(b, 'event ' + text); await nap(8); if (P.querySelector('.back')) go(P.querySelector('.back'), 'back'); const close = btn(document.getElementById('legend'), /^Close$/)[0]; if (close) go(close, 'close lens'); if (!P.querySelector('.chron')) go(btn(P, /^The years$/)[0], 'years'); }
  at(120); go(btn(P, /^The song$/)[0], 'home');
  // walk from village to village by the links in the panel, through all the tabs
  go(P.querySelectorAll('.place')[0], 'first village'); const seen = new Set();
  for (let k = 0; k < 16; k++) {
    for (const g of [120, 77, 33]) { at(g); check('year ' + g); if (!P.querySelector('.tabs')) continue; for (const tab of [/^The song$/, /^A word$/, /^The village$/]) { const b = btn(P, tab)[0]; if (b) go(b, tab.source + g); } go(btn(P, /^The song$/)[0], 'song'); const toks = P.querySelectorAll('.tok').length; if (g === 120) for (let i = 0; i < toks; i += 2) { go(P.querySelectorAll('.tok')[i], 'token ' + i); P.querySelectorAll('details').forEach((d) => { d.open = true; }); check('token parts'); go(btn(P, /^Back to the song$/)[0], 'back to song'); } const name = P.querySelector('.sub .link'); if (name) go(name, 'village name'); }
    at(120); const v = btn(P, /^The village$/)[0]; if (v) go(v, 'village'); seen.add(P.querySelector('.vname').textContent);
    const links = [...P.querySelectorAll('.body .place')].filter((b) => !seen.has(b.textContent)); if (!links.length) break; go(links[links.length - 1], 'next village'); await nap(8);
  }
  // every word, on the map and in the panel
  for (let i = 0; i < 190; i += 3) { document.getElementById('wordbtn').click(); const b = document.querySelectorAll('#wordlist button')[i]; if (b) go(b, 'word ' + b.textContent); if (i % 30 === 0) await nap(8); }
  go(btn(document.getElementById('bar'), /^Speech$/)[0], 'speech'); go(document.getElementById('letters'), 'phonetic'); go(document.getElementById('letters'), 'spelling'); await nap(60);
  return { pressed: n, villages: seen.size, slowestClick: Math.round(slow), bad: [...new Set(bad)].slice(0, 12) };
};
const res = await Promise.all(seeds.map(async (s) => { const p = await open({ hash: s }); try { await p.grown(); const r = await p.js(`(${body})()`); return [s, r, p.errors]; } catch (e) { return [s, { bad: ['crashed: ' + e.message] }, p.errors]; } finally { await p.close(); } }));
let ok = true;
for (const [s, r, e] of res) { const errs = [...new Set(e)]; if (r.bad.length || errs.length) ok = false; console.log(s, JSON.stringify({ ...r, bad: undefined }), r.bad.length || errs.length ? '' : 'clean'); r.bad.forEach((b) => console.log('   ' + b.replace(/\n/g, ' / '))); errs.slice(0, 5).forEach((x) => console.log('   ERROR ' + x.slice(0, 300))); }
process.exit(ok ? 0 : 1);
