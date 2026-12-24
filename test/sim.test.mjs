import test from 'node:test';
import assert from 'node:assert/strict';
import { grow, lineage, famAt, wordAt, songAt, readLine, understanding, trackAt, NC, NSLOT, SLOT_NAME, GENS } from '../src/sim.js';
import { ruleById } from '../src/rules.js';
import { CONCEPTS, PEOPLES } from '../src/concepts.js';
import { key, nSyl, spell } from '../src/phon.js';

const W = grow('test-island'), G = GENS, sites = W.island.sites.map((s) => s.id);
const live = sites.filter((s) => famAt(W, s, G) >= 0);

test('the same seed grows the same history', () => {
  const V = grow('test-island');
  assert.equal(V.nNodes, W.nNodes);
  assert.deepEqual(V.log, W.log);
  for (const s of live) assert.equal(key(wordAt(V, s, SLOT_NAME, G).form), key(wordAt(W, s, SLOT_NAME, G).form));
});
test('every word everywhere can be followed back to an origin, and time only runs forward', () => {
  let n = 0;
  const origins = new Set(['root', 'coin', 'comp', 'name', 'landname2']);
  for (const s of live) for (let i = 0; i < NSLOT; i++) {
    const w = wordAt(W, s, i, G); if (!w) continue;
    const line = lineage(w); n++;
    assert.ok(origins.has(line[0].how.t), `${CONCEPTS[i]?.id} begins with ${line[0].how.t}`);
    for (let k = 1; k < line.length; k++) assert.ok(line[k].g >= line[k - 1].g);
    if (line[0].how.parts) for (const p of line[0].how.parts) assert.ok(p.g <= line[0].g);
  }
  assert.ok(n > 5000);
});
test('replaying each sound change on the older form gives exactly the newer one', () => {
  for (const s of live.slice(0, 20)) for (let i = 0; i < NC; i++) {
    const w = wordAt(W, s, i, G); if (!w) continue;
    for (const k of lineage(w)) if (k.how.t === 'sound') assert.equal(key(ruleById[W.changes[k.how.ch].rule].go(k.prev.form)), key(k.form));
  }
});
test('sound change has no exceptions: a village applies it to every word it had', () => {
  for (const ch of W.changes.slice(0, 60)) for (const [s, g] of Object.entries(ch.adopt).slice(0, 4)) for (let i = 0; i < NC; i++) {
    const h = W.hist[s][i]; if (!h || g === 0) continue;
    const before = trackAt(h, g - 1), at = h.find((x) => x[0] === g);
    if (!before || (at && !at[1])) continue;
    const want = ruleById[ch.rule].go(before.form);
    if (want !== before.form) assert.ok(at, `${CONCEPTS[i].id} escaped ${ch.rule}`);
  }
});
test('every form can be said and written', () => {
  for (const s of live) for (let i = 0; i < NC; i++) { const w = wordAt(W, s, i, G); if (w) { assert.ok(nSyl(w.form) >= 1 && w.form.length >= 2); assert.ok(spell(w.form).length > 0); } }
});
test('songs read as English at every age, with unknown words left standing', () => {
  for (const s of live.slice(0, 25)) for (let g = 0; g <= G; g += 6) {
    const so = songAt(W, s, g); if (!so) continue;
    so.lines.forEach((l, i) => {
      const r = readLine(PEOPLES[so.people].song.read[i], l, spell);
      assert.ok(!/undefined|\{|\}/.test(r), r);
      for (const t of l) assert.equal(t.sense < 0, t.state === 'fossil');
    });
  }
});
test('in the first year the song means what it says', () => {
  const so = songAt(W, W.landing, 0);
  assert.equal(readLine(PEOPLES[1].song.read[1], so.lines[1], spell), 'The moon walks on the sea,');
  assert.ok(so.lines.flat().every((t) => t.state === 'kept'));
});
test('neighbours understand each other better than strangers do', () => {
  const fam1 = live.filter((s) => famAt(W, s, G) === 1);
  let near = 0, nn = 0, far = 0, fn = 0;
  for (const a of fam1.slice(0, 18)) {
    const o = fam1.filter((b) => b !== a).sort((x, y) => W.contact[a][y] - W.contact[a][x]);
    near += understanding(W, a, o[0], G); nn++; far += understanding(W, a, o[o.length - 1], G); fn++;
  }
  assert.ok(near / nn > far / fn + 0.1, `${near / nn} vs ${far / fn}`);
});
