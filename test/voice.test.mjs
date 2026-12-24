import test from 'node:test';
import assert from 'node:assert/strict';
import { speak, sing, syllables, fitNotes, SR } from '../src/voice.js';
import { allConsonants, allVowels } from '../src/phon.js';
import { SCALES } from '../src/concepts.js';

test('every sound on the island can be voiced without blowing up', () => {
  for (const c of allConsonants) for (const v of ['a', 'i', 'u']) {
    const r = speak([[c, 'ˈ' + v, c, 'ə']]);
    let e = 0; for (const x of r.samples) { assert.ok(Number.isFinite(x), c + v); e += x * x; }
    assert.ok(e / r.samples.length > 1e-5, 'silent: ' + c + v);
  }
  for (const v of allVowels) for (const m of ['', 'ː', '\u0303', '\u0303ː']) assert.ok(speak([['m', 'ˈ' + v + m]]).samples.every(Number.isFinite));
});
test('syllables', () => {
  assert.deepEqual(syllables(['k', 'ˈa', 'l', 'd', 'o']).map((s) => [s.a, s.b]), [[0, 3], [3, 5]]);
  assert.deepEqual(syllables(['a', 'p', 'l', 'ˈi']).map((s) => [s.a, s.b]), [[0, 1], [1, 4]]);
});
test('a tune keeps its length however many syllables are left', () => {
  const notes = [[0, 1.5], [1, 0.5], [2, 2]], sum = (f) => f.flat().reduce((a, x) => a + x[1], 0);
  for (const n of [1, 2, 3, 5, 9]) { const f = fitNotes(Array.from({ length: n }, () => ({})), notes); assert.equal(f.length, n); assert.ok(f.every((x) => x.length)); assert.ok(Math.abs(sum(f) - 4) < 1e-9); }
});
test('the sung pitch is the written note', () => {
  const r = sing([['m', 'ˈaː']], [[0, 4]], SCALES.dorian, 57); // A3, 220 Hz
  const a = r.samples.subarray(Math.floor(0.6 * SR), Math.floor(1.4 * SR));
  let best = 0, bl = 0; for (let lag = 80; lag < 160; lag++) { let s = 0; for (let i = 0; i + lag < a.length; i++) s += a[i] * a[i + lag]; if (s > best) { best = s; bl = lag; } }
  assert.ok(Math.abs(SR / bl - 220) < 5, String(SR / bl));
});
