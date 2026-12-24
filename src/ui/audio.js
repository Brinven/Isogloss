// Getting the voice out of the speakers, with a little night air around it.

import { speak, sing, SR } from '../voice.js';
import { SCALES, PEOPLES } from '../concepts.js';
import { key } from '../phon.js';

let ac = null, dry, wet, sea = null, live = [];
export function audioReady() {
  if (!ac) {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    dry = ac.createGain(); dry.gain.value = 0.9; dry.connect(ac.destination);
    const len = Math.floor(ac.sampleRate * 2.6), ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < len; i++) { const t = i / len; lp += ((Math.random() * 2 - 1) - lp) * (0.5 - 0.42 * t); d[i] = lp * (1 - t) ** 3.2 * Math.min(1, i / 700); } }
    const cv = ac.createConvolver(); cv.buffer = ir; wet = ac.createGain(); wet.gain.value = 0.5; wet.connect(cv); cv.connect(ac.destination);
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
const bufCache = new Map();
const toBuf = (x) => { const b = ac.createBuffer(1, x.length, SR); b.copyToChannel(x, 0); return b; };
function start(buf, when, air) {
  const s = ac.createBufferSource(); s.buffer = buf; s.connect(dry);
  if (air) { const g = ac.createGain(); g.gain.value = air; s.connect(g); g.connect(wet); }
  s.start(when); live.push(s); s.onended = () => { live = live.filter((x) => x !== s); };
}
export function hush() { for (const s of live) try { s.stop(); } catch { /* already over */ } live = []; seaOff(0.8); }

export function say(form) {
  audioReady(); hush();
  const k = key(form); let b = bufCache.get(k);
  if (!b) { b = toBuf(speak([form]).samples); if (bufCache.size > 200) bufCache.clear(); bufCache.set(k, b); }
  start(b, ac.currentTime + 0.03, 0.12);
  return b.duration * 1000;
}

// waves on a beach, far off
function seaOn() {
  if (sea) return;
  const len = ac.sampleRate * 9, b = ac.createBuffer(2, len, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let a = 0; for (let i = 0; i < len; i++) { a += ((Math.random() * 2 - 1) - a) * 0.06; const w = (i / len + c * 0.12) % 1; d[i] = a * (0.25 + 0.75 * Math.sin(Math.PI * w) ** 4 + 0.35 * Math.sin(Math.PI * ((w * 2.3 + 0.4) % 1)) ** 6); } }
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; g.gain.linearRampToValueAtTime(0.16, ac.currentTime + 2.5); s.connect(g); g.connect(ac.destination); s.start(); sea = { s, g };
}
function seaOff(t) { if (!sea) return; const { s, g } = sea; sea = null; g.gain.cancelScheduledValues(ac.currentTime); g.gain.setValueAtTime(g.gain.value, ac.currentTime); g.gain.linearRampToValueAtTime(0, ac.currentTime + t); s.stop(ac.currentTime + t + 0.1); }

// verses: [{ people, forms, notes, ...anything }], one line each.
// onLine(verse, i) as a line begins, onWord(k) as each word does.
export async function perform(verses, { onLine, onWord, cancelled }) {
  audioReady(); hush(); seaOn();
  const wait = (t) => new Promise((ok) => { const f = () => (cancelled() || ac.currentTime >= t ? ok() : setTimeout(f, 12)); f(); });
  let t = ac.currentTime + 1.5;
  const make = (v, i) => { const s = PEOPLES[v.people].song; return sing(v.forms, v.notes, SCALES[s.scale], s.root, { beat: 690, seed: 7 + i }); };
  let next = make(verses[0], 0);
  for (let i = 0; i < verses.length; i++) {
    const r = next, buf = toBuf(r.samples);
    if (cancelled()) return;
    start(buf, t, 0.75);
    await wait(t - 0.05); if (cancelled()) return;
    onLine(verses[i], i);
    setTimeout(() => { if (i + 1 < verses.length) next = make(verses[i + 1], i + 1); }, 60);
    for (let k = 0; k < r.marks.length; k++) { await wait(t + r.marks[k][0] / 1000); if (cancelled()) return; onWord(k); }
    t += r.ms / 1000 + 0.42;
    await wait(t - 0.4); if (cancelled()) return;
    onWord(-1);
  }
  await wait(t + 0.9);
  seaOff(2.5);
}
