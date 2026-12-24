// Grow many islands and check the numbers against what real languages do.
// Islands are independent, so they are shared out over half the machine's cores.
import os from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { grow, famAt, wordAt, songAt, readLine, nameAt, understanding, lineage, NC, GENS, yearOf } from '../src/sim.js';
import { CONCEPTS, PEOPLES, ci } from '../src/concepts.js';
import { spell, spellName, ipa, key, stripStress } from '../src/phon.js';

const n = +(process.argv[2] || 20), show = process.argv[3];
const seeds = isMainThread ? [] : workerData.seeds;
const SW = CONCEPTS.filter((c) => c.rate <= 2 && c.group !== 'late').map((c) => c.i);
const rows = [], states = { kept: 0, drifted: 0, misheard: 0, fossil: 0 };
let silent = [0, 0, 0], ruleUse = new Map();
for (const q of seeds) {
  const t = performance.now(), W = grow('s' + q), ms = performance.now() - t, G = GENS;
  const live = W.island.sites.map((s) => s.id).filter((s) => famAt(W, s, G) >= 0), fams = [0, 1, 2].map((f) => live.filter((s) => famAt(W, s, G) === f).length);
  fams.forEach((f, i) => { if (!f) silent[i]++; });
  let len = 0, wc = 0, inv = 0, homo = 0, ch = 0, ret = 0, rc = 0;
  for (const s of live) {
    const segs = new Set(), forms = new Map();
    for (let i = 0; i < NC; i++) { const w = wordAt(W, s, i, G); if (!w) continue; wc++; len += w.form.length; stripStress(w.form).forEach((x) => segs.add(x)); const k = key(w.form); forms.set(k, (forms.get(k) || new Set()).add(w.cog)); }
    inv += segs.size; for (const v of forms.values()) if (v.size > 1) homo += v.size;
    ch += W.changes.filter((c) => c.adopt[s] !== undefined && c.words[s]).length;
    if (famAt(W, s, G) === 1) for (const i of SW) { rc++; const w = wordAt(W, s, i, G); if (w && w.cog === W.protos[1][i].cog) ret++; }
    const so = songAt(W, s, G); so.lines.flat().forEach((x) => states[x.state]++);
  }
  let first = 0; for (let g = 0; g <= G; g++) if (W.island.sites.every((s) => W.fam[s.id].some((f) => f[0] <= g && f[1] >= 0))) { first = yearOf(g); break; }
  const u = []; for (let k = 0; k < 60; k++) { const f1 = live.filter((s) => famAt(W, s, G) === 1); if (f1.length < 2) break; const a = f1[(k * 7) % f1.length], b = f1[(k * 13 + 5) % f1.length]; if (a !== b) u.push(understanding(W, a, b, G)); }
  u.sort((a, b) => a - b);
  for (const c of W.changes) ruleUse.set(c.rule, (ruleUse.get(c.rule) || 0) + Object.keys(c.adopt).length);
  rows.push({ seed: 's' + q, ms: Math.round(ms), nodes: W.nNodes, live: live.length, fams: fams.join('/'), full: first, changes: W.changes.length, perVillage: +(ch / live.length).toFixed(1), len: +(len / wc).toFixed(2), sounds: +(inv / live.length).toFixed(0), homo: +(homo / wc * 100).toFixed(1), keep1000: +((ret / rc) ** (1 / 3)).toFixed(3), und10: +(u[u.length / 10 | 0] || 0).toFixed(2), und50: +(u[u.length >> 1] || 0).toFixed(2), und90: +(u[u.length * 0.9 | 0] || 0).toFixed(2) });
  if (workerData.show && q === 0) {
    const pick = [W.landing, ...live.filter((s) => s !== W.landing).filter((_, i) => i % 11 === 0)].filter((s) => famAt(W, s, G) >= 0);
    for (const s of pick) {
      const so = songAt(W, s, G), P = PEOPLES[so.people];
      console.log(`\n== ${spellName(nameAt(W, s, G).form)}  (${PEOPLES[famAt(W, s, G)].short}; sings the ${P.short} song)`);
      so.lines.forEach((l, i) => console.log('  ' + l.map((t) => spell(t.n.form)).join(' ').padEnd(38) + readLine(P.song.read[i], l, spell).padEnd(48) + l.map((t) => t.state[0]).join('')));
      console.log('  ' + ['water', 'hand', 'moon', 'window', 'bear', 'spirit', 'three', 'iron'].map((c) => c + '=' + (wordAt(W, s, ci(c), G) ? spell(wordAt(W, s, ci(c), G).form) : '-')).join('  '));
    }
    const s = pick[1], w = wordAt(W, s, ci('water'), G);
    console.log('\nwater in', spellName(nameAt(W, s, G).form)); for (const k of lineage(w)) console.log('  ', yearOf(k.g), spell(k.form), ipa(k.form), k.how.t, k.how.t === 'sound' ? W.changes[k.how.ch].rule : '');
  }
}
if (!isMainThread) parentPort.postMessage({ rows, states, silent, ruleUse });
else {
const k = Math.min(n, Math.max(1, os.availableParallelism() >> 1)), jobs = Array.from({ length: k }, () => []);
for (let q = 0; q < n; q++) jobs[q % k].push(q);
await Promise.all(jobs.map((seeds) => new Promise((ok, bad) => {
  const w = new Worker(new URL(import.meta.url), { workerData: { seeds, show } });
  w.on('error', bad); w.on('message', (m) => { rows.push(...m.rows); for (const x in states) states[x] += m.states[x]; m.silent.forEach((x, i) => { silent[i] += x; }); for (const [a, b] of m.ruleUse) ruleUse.set(a, (ruleUse.get(a) || 0) + b); ok(); });
})));
rows.sort((a, b) => a.seed.slice(1) - b.seed.slice(1));
console.table(rows);
const tot = Object.values(states).reduce((a, b) => a + b); console.log('song words:', Object.fromEntries(Object.entries(states).map(([k, v]) => [k, (v / tot * 100).toFixed(0) + '%'])), ' families gone silent by 3000 (elder/boat/late):', silent.join('/'), 'of', n);
console.log('least used rules:', [...ruleUse].sort((a, b) => a[1] - b[1]).slice(0, 14).map((x) => x.join(':')).join(' '), '\nmost used:', [...ruleUse].sort((a, b) => b[1] - a[1]).slice(0, 14).map((x) => x.join(':')).join(' '));
}
