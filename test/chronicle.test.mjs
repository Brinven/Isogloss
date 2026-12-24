import test from 'node:test'; import assert from 'node:assert/strict';
import { grow, famAt, GENS, SLOT_SONG, wordAt } from '../src/sim.js';
import { spell, spellName } from '../src/phon.js';
import { chronicle, languages, showcase, songPath, songSiteAt, followers } from '../src/ui/chronicle.js';

const names = Object.assign((f) => spellName(f), { word: spell });
for (const seed of ['salt-owl', 'grey-heron', 'last-gull']) {
  const W = grow(seed); W.done = true;
  test(`${seed}: the chronicle is in order and reads as sentences`, () => {
    const c = chronicle(W, names); assert.ok(c.length > 12, 'only ' + c.length + ' events');
    c.forEach((e, i) => {
      assert.ok(i === 0 || c[i - 1].g <= e.g, 'out of order at ' + e.text);
      assert.match(e.text, /^[\p{Lu}“\d]/u); assert.match(e.text, /[.”]$/); assert.doesNotMatch(e.text, /undefined|NaN|null|\[object|“”| {2}|\.\./, e.text);
    });
    assert.equal(new Set(c.map((e) => e.g + e.text)).size, c.length, 'an event is told twice');
  });
  test(`${seed}: the showcase village is alive and has a song that changed`, () => {
    const s = showcase(W); assert.ok(famAt(W, s, GENS) >= 0); assert.ok(wordAt(W, s, SLOT_SONG, GENS));
  });
  test(`${seed}: a song can be followed back to where it began`, () => {
    for (const { id } of W.island.sites) {
      if (famAt(W, id, GENS) < 0) continue;
      const p = songPath(W, id, GENS); assert.ok(p.length); p.forEach((x, i) => assert.ok(i === 0 || x[0] <= p[i - 1][0]));
      for (const g of [p[p.length - 1][0], 60, GENS]) { if (g < p[p.length - 1][0]) continue; const at = songSiteAt(W, id, GENS, g); assert.ok(wordAt(W, at, SLOT_SONG, g), `no song at site ${at} in generation ${g}`); }
    }
  });
  test(`${seed}: languages split up as time passes`, () => {
    const a = languages(W, 10).length, b = languages(W, GENS).length; assert.ok(a >= 2 && b > a, `${a} then ${b}`);
    followers(W, showcase(W), GENS).forEach(([, u]) => assert.ok(u >= 0 && u <= 1));
  });
}
