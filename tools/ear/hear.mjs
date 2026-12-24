// Say a set of words, have the recognizer write down what it hears, and score
// the difference with the island's own measure of phonetic distance.
//   node tools/ear/hear.mjs [EAR_DIR]     EAR_DIR holds model.onnx, vocab.json and venv/
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
import { speak, sing, SR } from '../../src/voice.js';
import { wordDist, stripStress, F, isV } from '../../src/phon.js';
import { SCALES, PEOPLES } from '../../src/concepts.js';

const EAR = process.argv[2] || 'M:/cache/isogloss-ear';
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'isogloss-ear-'));
export const wav = (file, x) => { const b = Buffer.alloc(44 + x.length * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + x.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(x.length * 2, 40); x.forEach((v, i) => b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32000), 44 + i * 2)); fs.writeFileSync(file, b); };

const said = {};
const say = (id, w) => { said[id] = w; wav(path.join(dir, id + '.wav'), speak([w]).samples); };
const cons = 'p b pʰ m f v θ ð t d tʰ n s z ts l r ʃ ʒ tʃ dʒ k g kʰ x ɣ ŋ kʷ w j h ɲ ʁ q χ ɬ'.split(' ');
cons.forEach((c, i) => { say(`c${String(i).padStart(2, '0')}a`, [c, 'ˈa', c, 'i']); say(`c${String(i).padStart(2, '0')}b`, ['m', 'ˈi', c, 'u']); });
'i y u e ø ə o ɛ ɔ æ a ɑ'.split(' ').forEach((v, i) => { say(`v${String(i).padStart(2, '0')}a`, ['b', 'ˈ' + v + 'ː', 't', v]); say(`v${String(i).padStart(2, '0')}b`, ['l', 'ˈ' + v + 'ː', 's']); });
const words = [['m', 'o', 'l', 'ˈoː', 'k', 'a'], ['l', 'e', 'm', 'ˈaː', 's'], ['k', 'ˈo', 'n'], ['t', 'ˈuː', 't', 'e'], ['ʃ', 'e', 'd', 'e', 'z', 'd', 'ˈiː', 't', 'a'], ['h', 'a', 'n', 'ˈe', 's', 'i'], ['b', 'r', 'ˈe', 'ŋ', 's'], ['s', 'n', 'ˈa', 'b', 'e', 'r'], ['l', 'ˈaː', 'b', 'e', 'n'], ['p', 'r', 'ˈoː', 'm', 'e', 's', 't', 'e']];
words.forEach((w, i) => say(`w${i}`, w));
const S = PEOPLES[1].song, line = [['m', 'o', 'l', 'ˈoː', 'k', 'a'], ['d', 'ˈa', 'm', 'a'], ['l', 'o', 's', 'ˈe', 'l', 'e'], ['m', 'o', 'l', 'ˈoː', 'k', 'a']];
said.zsong = line.flat(); wav(path.join(dir, 'zsong.wav'), sing(line, S.tune[0], SCALES[S.scale], S.root).samples);

const py = path.join(EAR, 'venv/Scripts/python.exe');
const heard = JSON.parse(execFileSync(py, ['-I', path.join(import.meta.dirname, 'ear.py'), EAR, dir], { encoding: 'utf8', maxBuffer: 1e8 }));
const MAP = { ɡ: 'g', ɹ: 'r', ɾ: 'r', ʀ: 'ʁ', ɐ: 'a', ʌ: 'a', ʊ: 'u', ɪ: 'i', ɜ: 'ə', ɚ: 'ə', ɒ: 'ɔ', ʋ: 'v', ɭ: 'l', ɫ: 'l', ʈ: 't', ɖ: 'd', ɳ: 'n', ʂ: 'ʃ', ʐ: 'ʒ', ɕ: 'ʃ', ʑ: 'ʒ', tɕ: 'tʃ', dʑ: 'dʒ', ɯ: 'ɨ', ɵ: 'ø', ʉ: 'y', ʏ: 'y', ɟ: 'ɟ', ʝ: 'ʝ', ħ: 'h', ɦ: 'h', ʍ: 'xʷ', ç: 'ç', ɤ: 'ə', ɘ: 'ə', ᵻ: 'i', ɝ: 'ə' };
const norm = (toks) => toks.flatMap(([t]) => { const long = t.includes('ː'); t = t.replace(/[ː\u02B2ˤ\u031A\u032A.ʲ]/g, ''); const nas = t.includes('\u0303'); t = t.replace(/\u0303/g, ''); if (MAP[t]) t = MAP[t]; try { F(t); return [t + (nas && isV(t) ? '\u0303' : '') + (long && isV(t) ? 'ː' : '')]; } catch { } const o = []; for (const ch of t) { const m = MAP[ch] || ch; try { F(m); o.push(m); } catch { } } return o; });
let sum = 0, n = 0; const rows = [];
for (const [id, w] of Object.entries(said)) { const h = norm(heard[id] || []), a = stripStress(w), d = h.length ? wordDist(a, h) : 1; sum += d; n++; rows.push([id, a.join(' '), (heard[id] || []).map((x) => x[0]).join(' ') || '(nothing)', d]); }
const col = 3, txt = rows.map((r) => `${r[0].padEnd(6)}${r[1].padEnd(16)}${r[2].padEnd(22)}${r[3].toFixed(2)}`);
for (let i = 0; i < Math.ceil(txt.length / col); i++) console.log(Array.from({ length: col }, (_, c) => (txt[i + c * Math.ceil(txt.length / col)] || '').padEnd(52)).join(''));
const g = (p) => { const r = rows.filter((x) => x[0][0] === p); return (r.reduce((a, x) => a + x[3], 0) / r.length).toFixed(3); };
console.log(`\nmean distance ${(sum / n).toFixed(3)} (0 = heard exactly, 1 = heard something else)   consonants ${g('c')}  vowels ${g('v')}  words ${g('w')}  sung ${g('z')}`);
fs.rmSync(dir, { recursive: true });
