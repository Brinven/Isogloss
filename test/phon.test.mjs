import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../src/phon.js';
import { ruleById as R, RULES } from '../src/rules.js';

const run = (w, ...ids) => ids.reduce((x, id) => R[id].go(x), w);

test('Germanic: a "pater" word becomes a "father" word', () => {
  assert.equal(P.key(run(['p', 'ˈa', 't', 'e', 'r'], 'grimm')), 'fˈaθer');
});
test('Germanic: k > x > h, as in cornu and horn', () => {
  assert.equal(P.key(run(['k', 'ˈo', 'r', 'n', 'u'], 'grimm', 'xtoh', 'apocope')), 'hˈorn');
});
test('Spanish: vita > vida, with the d loosening later', () => {
  assert.equal(P.key(run(['v', 'ˈiː', 't', 'a'], 'shorten', 'voiceiv')), 'vˈida');
  assert.equal(P.key(run(['v', 'ˈiː', 't', 'a'], 'shorten', 'voiceiv', 'spiriv')), 'vˈiða');
});
test('Spanish: terra and porta break', () => {
  assert.equal(P.key(run(['t', 'ˈɛ', 'r', 'r', 'a'], 'dipht')), 'tjˈerra');
  assert.equal(P.key(run(['p', 'ˈɔ', 'r', 't', 'a'], 'dipht')), 'pwˈerta');
});
test('Italian: octo > otto, calidu > caldo', () => {
  assert.equal(P.key(run(['ˈɔ', 'k', 't', 'o'], 'assimcl')), 'ˈɔtto');
  assert.equal(P.key(run(['k', 'ˈa', 'l', 'i', 'd', 'o'], 'syncope')), 'kˈaldo');
});
test('Spanish: stella > estella', () => {
  assert.equal(P.key(run(['s', 't', 'ˈe', 'l', 'l', 'a'], 'sproth')), 'estˈella');
});
test('English: the i that made mice, after which it vanished', () => {
  // *mūsi > mȳsi > mȳs > mīs > "mays"
  assert.equal(P.key(run(['m', 'ˈuː', 's', 'i'], 'iuml', 'apocope', 'unround', 'gvs')), 'mˈajs');
});
test('rule order matters: palatalising before or after fronting gives different words', () => {
  const w = ['k', 'ˈu', 's', 'i'];
  assert.equal(P.key(run(w, 'iuml', 'palk')), 'tʃˈysi');
  assert.equal(P.key(run(w, 'palk', 'iuml')), 'kˈysi');
});
test('French: vowels soak up the nasal', () => {
  assert.equal(P.key(run(['b', 'ˈo', 'n'], 'nasv')), 'bˈo\u0303');
});
test('Hawaiian: tapu > kapu; ika > iʔa', () => {
  assert.equal(P.key(run(['t', 'ˈa', 'p', 'u'], 'tok')), 'kˈapu');
  assert.equal(P.key(run(['ˈi', 'k', 'a'], 'kglott')), 'ˈiʔa');
});
test('no rule can destroy a word or produce one with no vowel', () => {
  const words = [['a', 'x'], ['ˈa', 's'], ['h', 'ˈa'], ['ʔ', 'ˈi'], ['k', 'ˈə'], ['s', 't', 'ˈa'], ['ˈi', 'ɣ', 'i'], ['n', 'ˈa', 'n'], ['k', 'n', 'ˈe']];
  for (const r of RULES) for (const w of words) {
    const o = r.go(w);
    assert.ok(o.length >= 2 && P.nSyl(o) >= 1, r.id + ' broke ' + w.join(' ') + ' -> ' + o.join(' '));
  }
});
test('spelling and phonetic writing', () => {
  assert.equal(P.spell(['ʃ', 'ˈaː', 'θ', 'e']), 'shāthe');
  assert.equal(P.ipa(['k', 'a', 't', 'ˈe', 'n']), 'kaˈten');
  assert.equal(P.ipa(['m', 'ˈa', 'n']), 'man');
});
test('word distance: near for sister forms, far for strangers', () => {
  const near = P.wordDist(['f', 'ˈa', 'θ', 'e', 'r'], ['p', 'ˈa', 't', 'e', 'r']);
  const far = P.wordDist(['f', 'ˈa', 'θ', 'e', 'r'], ['ʃ', 'ˈu', 'l', 'o']);
  assert.ok(near < 0.3 && far > 0.6, `${near} ${far}`);
});
