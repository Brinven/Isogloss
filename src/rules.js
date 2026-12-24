// Sound changes. Every rule here is one that real languages have gone through,
// and `real` says where. Rules are blind: they apply to every word that fits,
// whatever it means. That regularity is what lets anyone trace a word at all.
//
//   id     stable name
//   name   what the villagers would hear, in ordinary spelling
//   real   where it happened in our world
//   p      how readily it arises
//   go     (word) => word, or the same reference if nothing fits

import {
  F, setV, setC, isV, isC, isObs, isSon, isLiq, isGlide, isNas, isStop, isFrontV,
  isCoda, isOpen, nSyl, repair, same,
} from './phon.js';

// fn(f, i, w) returns undefined to keep, null to drop, or a sound / list of sounds
const each = (fn) => (w) => {
  let hit = false;
  const out = [];
  for (let i = 0; i < w.length; i++) {
    const r = fn(F(w[i]), i, w);
    if (r === undefined || r === w[i]) out.push(w[i]);
    else {
      hit = true;
      if (r === null) continue;
      if (Array.isArray(r)) out.push(...r); else out.push(r);
    }
  }
  return hit ? out : w;
};

const inter = (w, i) => isV(w[i - 1]) && isV(w[i + 1]);
const lastV = (w) => { for (let i = w.length - 1; i >= 0; i--) if (isV(w[i])) return i; return -1; };
const nextV = (w, i) => { for (let j = i + 1; j < w.length; j++) if (isV(w[j])) return j; return -1; };
const isI = (s) => s === 'j' || (isV(s) && F(s).h === 0 && F(s).b === 0);
const afterS = (w, i) => i > 0 && isC(w[i - 1]) && /fric/.test(F(w[i - 1]).man);
const map1 = (table, when) => each((f, i, w) => (table[w[i]] !== undefined && (!when || when(f, i, w)) ? table[w[i]] : undefined));
const vow = (table, when) => each((f, i, w) => {
  if (!f.v || !table[f.ipa] || (when && !when(f, i, w))) return undefined;
  const t = F(table[f.ipa]);
  return setV(w[i], { h: t.h, b: t.b, r: t.r });
});

const R = [];
const rule = (id, name, real, p, go) => R.push({ id, name, real, p, raw: go });

// ---- consonants loosening ----
rule('grimm', 'p, t and k loosened into f, th and kh', 'The oldest Germanic change. It is why Latin has pater, tres, cornu and English has father, three, horn.', 0.7,
  each((f, i, w) => (f.man === 'stop' && f.lar === 0 && 'bil alv vel lvl'.includes(f.place) && !afterS(w, i) && !(isC(w[i - 1]) && isObs(w[i - 1])) ? { p: 'f', t: 'θ', k: 'x', 'kʷ': 'xʷ' }[w[i]] : undefined)));
rule('aspfric', 'breathy ph, th, kh became f, th, kh made with friction', 'Greek did this: the ph in philosophy was once a p with a puff of air.', 2.2,
  map1({ 'pʰ': 'f', 'tʰ': 'θ', 'kʰ': 'x' }));
rule('deasp', 'the puff of air after p, t and k was lost', 'Most Slavic and Celtic languages lost their breathy stops this way.', 0.9,
  map1({ 'pʰ': 'p', 'tʰ': 't', 'kʰ': 'k' }));
rule('voiceiv', 'p, t and k between vowels softened to b, d and g', 'Latin vita, “life”, became Spanish vida.', 1.5,
  each((f, i, w) => (f.man === 'stop' && f.lar === 0 && f.place !== 'glo' && f.place !== 'uvu' && isV(w[i - 1]) && (isV(w[i + 1]) || isLiq(w[i + 1]) || isGlide(w[i + 1])) ? setC(w[i], { lar: 1 }) : undefined)));
rule('spiriv', 'b, d and g between vowels loosened to v, dh and gh', 'Listen to a Spanish speaker say nada: the d barely touches.', 1.3,
  each((f, i, w) => (f.man === 'stop' && f.lar === 1 && inter(w, i) ? { b: 'β', d: 'ð', g: 'ɣ', 'gʷ': 'w', ɟ: 'ʝ' }[w[i]] : undefined)));
rule('spirant', 'k and p loosened after vowels', 'Biblical Hebrew did this, so one letter came to stand for both b and v, or k and kh.', 0.6,
  each((f, i, w) => (f.man === 'stop' && f.lar === 0 && isV(w[i - 1]) && w[i + 1] !== w[i] && w[i - 1] !== w[i] ? { p: 'f', k: 'x', q: 'χ', t: 'θ' }[w[i]] : undefined)));
rule('ghloss', 'gh and dh between vowels faded out', 'Latin regina, “queen”, became Spanish reina.', 1.5,
  each((f, i, w) => ((w[i] === 'ɣ' || w[i] === 'ð' || w[i] === 'ʝ') && inter(w, i) ? null : undefined)));
rule('labdent', 'soft b settled into v', 'Latin caballus gave Italian cavallo.', 1.6, map1({ β: 'v', ɸ: 'f' }));
rule('ptophi', 'p at the start of words loosened to f', 'Japanese once had p where it now has h, and passed through this stage on the way.', 0.6,
  each((f, i, w) => ((w[i] === 'p' || w[i] === 'pʰ') && (i === 0 || inter(w, i)) && isV(w[i + 1]) ? 'f' : undefined)));
rule('ftoh', 'f at the start of words became h', 'Latin facere, “to do”, became Spanish hacer.', 0.8,
  each((f, i, w) => ((w[i] === 'f' || w[i] === 'ɸ') && i === 0 && isV(w[i + 1]) ? 'h' : undefined)));
rule('xtoh', 'kh weakened to h', 'The step between ancient *hurną with a rough kh and English horn.', 1.3,
  each((f, i, w) => ((w[i] === 'x' || w[i] === 'χ') && isV(w[i + 1]) ? 'h' : w[i] === 'xʷ' && isV(w[i + 1]) ? 'w' : undefined)));
rule('xcoda', 'kh at the end of a syllable vanished and stretched the vowel', 'English night still spells the sound it lost.', 1.2,
  each((f, i, w) => {
    if ((w[i] === 'x' || w[i] === 'χ' || w[i] === 'ɣ') && isV(w[i - 1]) && isCoda(w, i)) return null;
    if (f.v && 'xχɣ'.includes(w[i + 1] || '-') && isCoda(w, i + 1)) return setV(w[i], { long: true });
  }));
rule('hloss', 'h fell silent', 'Latin h was already going in Caesar’s day. French still writes it and never says it.', 1.3,
  each((f, i, w) => (w[i] === 'h' ? null : undefined)));
rule('stoh', 's before a vowel became h', 'Greek did this: hepta and hex beside Latin septem and sex.', 0.55,
  each((f, i, w) => (w[i] === 's' && isV(w[i + 1]) && (i === 0 || isV(w[i - 1])) ? 'h' : undefined)));
rule('scoda', 's before another consonant faded and stretched the vowel', 'Latin festa became French fête. The little hat marks the missing s.', 0.9,
  each((f, i, w) => {
    if ((w[i] === 's' || w[i] === 'z') && isV(w[i - 1]) && isC(w[i + 1])) return null;
    if (f.v && (w[i + 1] === 's' || w[i + 1] === 'z') && isC(w[i + 2])) return setV(w[i], { long: true });
  }));
rule('sfinal', 's at the ends of words was dropped', 'French les, Andalusian Spanish mas: written, not heard.', 0.6,
  each((f, i, w) => (w[i] === 's' && i === w.length - 1 && isV(w[i - 1]) && i > 1 ? null : undefined)));
rule('svoice', 's between vowels softened to z', 'French maison, German Rose.', 1.1, each((f, i, w) => (w[i] === 's' && inter(w, i) ? 'z' : undefined)));
rule('rhotac', 'z turned into r', 'Latin did it (flos, but floris). English did too, which is why we say was but were.', 1.2,
  map1({ z: 'r' }));
rule('thtot', 'th hardened to t and d', 'Thor’s day is torsdag in Swedish.', 1.0, map1({ θ: 't', ð: 'd' }));
rule('thtos', 'th became s', 'The Spartans did this to Greek, and the Athenians made fun of them for it.', 0.8, map1({ θ: 's', ð: 'z' }));
rule('thtof', 'th became f and v', 'Under way in London English now: fink, bruvver.', 0.6, map1({ θ: 'f', ð: 'v' }));

// ---- consonants moving forward or back ----
rule('palk', 'k and g before e and i became ch and j', 'Old English cinn became chin. Latin centum became Italian cento.', 1.7,
  each((f, i, w) => ((w[i] === 'k' || w[i] === 'g' || w[i] === 'c' || w[i] === 'ɟ') && (isFrontV(w[i + 1]) && F(w[i + 1]).h <= 2 || w[i + 1] === 'j') && !afterS(w, i) ? (f.lar === 1 ? 'dʒ' : 'tʃ') : undefined)));
rule('palt', 't and d before i became ch and j', 'Say nature or soldier. English is partway through this one.', 0.9,
  each((f, i, w) => ((w[i] === 't' || w[i] === 'd') && isI(w[i + 1]) && !afterS(w, i) ? (f.lar === 1 ? 'dʒ' : 'tʃ') : undefined)));
rule('pals', 's before i became sh', 'Japanese has no plain “si”: sushi, shiro.', 1.1,
  each((f, i, w) => ((w[i] === 's' || w[i] === 'z') && isI(w[i + 1]) ? (f.lar === 1 ? 'ʒ' : 'ʃ') : undefined)));
rule('palson', 'n and l before y melted into ny and ly', 'Latin vinea became Spanish viña.', 1.4,
  (w) => { let hit = false; const o = []; for (let i = 0; i < w.length; i++) { if ((w[i] === 'n' || w[i] === 'l') && w[i + 1] === 'j') { o.push(w[i] === 'n' ? 'ɲ' : 'ʎ'); i++; hit = true; } else o.push(w[i]); } return hit ? o : w; });
rule('yabsorb', 'consonants swallowed the y after them', 'Latin ratio, with a y-sound in the middle, ended up as French raison.', 1.2,
  (w) => { const T = { t: 'ts', d: 'dz', s: 'ʃ', z: 'ʒ', k: 'tʃ', g: 'dʒ', θ: 'ts', ts: 'tʃ' }; let hit = false; const o = []; for (let i = 0; i < w.length; i++) { if (T[w[i]] && w[i + 1] === 'j') { o.push(T[w[i]]); i++; hit = true; } else o.push(w[i]); } return hit ? o : w; });
rule('assib', 't before u and i gained a hiss', 'Japanese tsunami was once closer to tunami.', 0.6,
  each((f, i, w) => ((w[i] === 't' || w[i] === 'd') && isV(w[i + 1]) && F(w[i + 1]).h === 0 ? (f.lar === 1 ? 'dz' : 'ts') : undefined)));
rule('hgshift', 't became ts and p became f', 'The change that split German from English: ten and zehn, ship and Schiff.', 0.6,
  each((f, i, w) => (afterS(w, i) || (isC(w[i - 1]) && isObs(w[i - 1])) || (isC(w[i + 1]) && isObs(w[i + 1])) ? undefined : w[i] === 't' && w[i + 1] !== 'r' ? 'ts' : w[i] === 'p' && isV(w[i - 1]) ? 'f' : undefined)));
rule('tstos', 'ts simplified to s', 'French cent was once said with a ts.', 1.3, map1({ ts: 's', dz: 'z', 'tsʼ': 's' }));
rule('chtosh', 'ch simplified to sh', 'Why English chief kept its ch and the later loan chef has a sh. French changed in between.', 1.1, map1({ tʃ: 'ʃ', dʒ: 'ʒ', 'tʃʼ': 'ʃ' }));
rule('chtots', 'ch moved forward to ts', 'Latin c passed from ch to ts on its way through Old French.', 0.5, map1({ tʃ: 'ts', dʒ: 'dz' }));
rule('shtokh', 'sh slid back to kh', 'Spanish Jerez was once Xerez, with a sh. English borrowed it early, as sherry.', 0.7, map1({ ʃ: 'x', ʒ: 'x' }));
rule('zhtoy', 'zh and j relaxed to y', 'Heard today in Swedish, where a written g before e is a y.', 0.5, map1({ ʒ: 'j', dʒ: 'j' }));
rule('tok', 't became k', 'Hawaiian did exactly this: tapu became kapu.', 0.25, each((f, i, w) => (w[i] === 't' && !w.includes('k') && isV(w[i + 1]) && !afterS(w, i) ? 'k' : undefined)));
rule('kglott', 'k closed up into a catch in the throat', 'Polynesian ika, “fish”, is iʻa in Hawaiian and Samoan.', 0.4,
  each((f, i, w) => ((w[i] === 'k' || w[i] === 'q') && isV(w[i + 1]) && (i === 0 || isV(w[i - 1])) ? 'ʔ' : undefined)));
rule('qback', 'deep q moved up to k', 'Many everyday Arabic dialects have lost the old q one way or another.', 1.0, map1({ q: 'k', 'qʼ': 'kʼ', χ: 'x' }));
rule('qglott', 'deep q became a catch in the throat', 'In Cairo, classical qalb, “heart”, is ʾalb.', 0.8, map1({ q: 'ʔ', 'qʼ': 'ʔ' }));
rule('ejloss', 'the popping consonants lost their pop', 'The old Semitic popped t survives in Amharic. Modern Hebrew has only a plain t.', 1.3,
  map1({ 'pʼ': 'p', 'tʼ': 't', 'kʼ': 'k', 'qʼ': 'q', 'tsʼ': 'ts', 'tʃʼ': 'tʃ' }));
rule('hlloss', 'breathy hl became s', 'Hebrew once had this sound too, and it also ended as s.', 0.9, map1({ ɬ: 's' }));
rule('hltol', 'breathy hl gained a voice and became l', 'Old English hlāf lost its breath and became loaf.', 0.9, map1({ ɬ: 'l' }));
rule('glottloss', 'the catch in the throat was lost', 'Modern Hebrew still writes two letters for sounds made there, and most speakers skip both.', 1.3, each((f, i, w) => (w[i] === 'ʔ' ? null : undefined)));
rule('kwtop', 'kw and gw became p and b', 'Latin says quinque for “five”, Welsh says pump.', 1.0, map1({ 'kʷ': 'p', 'gʷ': 'b' }));
rule('kwtok', 'kw and gw lost their rounding', 'Latin qui was said with a kw. French qui has only a k.', 1.2, map1({ 'kʷ': 'k', 'gʷ': 'g', 'xʷ': 'x' }));
rule('wtov', 'w tightened to v', 'Julius Caesar said “weni, widi, wici”. Italians say it with v.', 1.2, each((f, i, w) => (w[i] === 'w' && !isCoda(w, i) && !(isC(w[i - 1]) && i === 1) ? 'v' : undefined)));
rule('wtogw', 'w at the start of words grew a g', 'English war and French guerre are the same word.', 0.6, each((f, i, w) => (w[i] === 'w' && i === 0 ? 'gʷ' : undefined)));
rule('wdrop', 'w before u and o dropped', 'English worm is Old Norse ormr.', 0.9, each((f, i, w) => (w[i] === 'w' && i === 0 && isV(w[1]) && F(w[1]).r ? null : undefined)));
rule('ytoj', 'y at the start of words hardened to j', 'Latin iocus is English joke.', 0.9, each((f, i, w) => (w[i] === 'j' && i === 0 ? 'dʒ' : undefined)));
rule('ydrop', 'y at the start of words dropped', 'English year is Swedish år.', 0.5, each((f, i, w) => (w[i] === 'j' && i === 0 && isV(w[1]) ? null : undefined)));
rule('vtob', 'v closed up to b', 'In Spanish, vaca and baca sound the same.', 0.6, each((f, i, w) => ((w[i] === 'v' || w[i] === 'β') && !isCoda(w, i) ? 'b' : undefined)));
rule('devstop', 'b, d and g hardened to p, t and k', 'The second Germanic step: Latin duo and decem, English two and ten.', 0.5,
  each((f, i, w) => (f.man === 'stop' && f.lar === 1 ? setC(w[i], { lar: 0 }) : undefined)));
rule('devfin', 'consonants at the ends of words lost their voice', 'German Tag ends in a k. Russian does it to every word.', 1.2,
  each((f, i, w) => (i === w.length - 1 && isObs(w[i]) && f.lar === 1 ? setC(w[i], { lar: 0 }) : undefined)));
rule('devsib', 'z and zh hardened to s and sh', 'Medieval Spanish casa had a z. Modern Spanish says s.', 0.7, map1({ z: 's', ʒ: 'ʃ', v: 'f' }));

// ---- l, r, and the nasals ----
rule('lvoc', 'l at the end of a syllable melted into w', 'Latin alba became French aube. Say English milk or talk.', 1.0, each((f, i, w) => (w[i] === 'l' && isV(w[i - 1]) && isCoda(w, i) ? 'w' : undefined)));
rule('ltor', 'l between vowels became r', 'Latin sol and caelum are Romanian soare and cer.', 0.7, each((f, i, w) => (w[i] === 'l' && inter(w, i) ? 'r' : undefined)));
rule('rtol', 'r became l', 'Hawaiian has l where Māori and Tahitian have r: aloha, aroha.', 0.3, map1({ r: 'l' }));
rule('lytoy', 'ly relaxed to y', 'Most Spanish speakers now say calle with a y.', 1.4, map1({ ʎ: 'j' }));
rule('rback', 'r moved to the back of the throat', 'It took hold in Paris and then spread across much of western Europe.', 0.4, (w) => (w.includes('r') ? w.map((s) => (s === 'r' ? 'ʁ' : s)) : w));
rule('rloss', 'r at the end of a syllable faded into the vowel', 'What happened to car and bird in England.', 0.9,
  each((f, i, w) => {
    if ((w[i] === 'r' || w[i] === 'ʁ') && isV(w[i - 1]) && isCoda(w, i)) return null;
    if (f.v && (w[i + 1] === 'r' || w[i + 1] === 'ʁ') && isCoda(w, i + 1)) return setV(w[i], { long: true });
  }));
rule('dissim', 'two r’s in one word pushed apart, and the first became l', 'Latin peregrinus became pilgrim.', 0.5,
  (w) => { const a = w.indexOf('r'), b = w.lastIndexOf('r'); return a >= 0 && b > a + 1 ? w.map((s, i) => (i === a ? 'l' : s)) : w; });
rule('metar', 'r swapped places with its vowel', 'Old English brid is bird. Hros is horse.', 0.7,
  (w) => { for (let i = 1; i < w.length - 2; i++) if (w[i] === 'r' && isC(w[i - 1]) && isV(w[i + 1]) && isC(w[i + 2])) { const o = w.slice(); o[i] = w[i + 1]; o[i + 1] = 'r'; return o; } return w; });
rule('mfinal', 'm at the ends of words became n', 'Greek did this to every ending it had with m.', 1.0, each((f, i, w) => (w[i] === 'm' && i === w.length - 1 ? 'n' : undefined)));
rule('nfinal', 'n and m at the ends of words were dropped', 'Romans wrote the m in lupum and had mostly stopped saying it.', 0.8, each((f, i, w) => (isNas(w[i]) && i === w.length - 1 && i > 1 ? null : undefined)));
rule('nasv', 'vowels soaked up the n after them', 'French bon, Portuguese pão: the n is gone and the vowel hums.', 1.0,
  each((f, i, w) => {
    if (isNas(w[i]) && isV(w[i - 1]) && isCoda(w, i)) return null;
    if (f.v && isNas(w[i + 1]) && isCoda(w, i + 1)) return setV(w[i], { nas: true });
  }));
rule('denas', 'humming vowels went plain again', 'Russian lost every nasal vowel it had. Polish kept some.', 1.0, each((f, i, w) => (f.v && f.nas ? setV(w[i], { nas: false }) : undefined)));
rule('ngton', 'ng became n', 'Polynesian langi, “sky”, is lani in Hawaiian.', 0.8, map1({ ŋ: 'n', ɲ: 'n' }));
rule('nasplace', 'n shifted to match the sound after it', 'Why it is impossible and not inpossible.', 1.4,
  each((f, i, w) => { if (!isNas(w[i]) || !isObs(w[i + 1])) return undefined; const p = F(w[i + 1]).place; return p === 'bil' || p === 'lab' ? 'm' : p === 'vel' || p === 'uvu' || p === 'lvl' ? 'ŋ' : p === 'glo' ? undefined : 'n'; }));
rule('nvoice', 'stops after n and m gained a voice', 'Ancient Greek pente, “five”, is pende in Greece today.', 1.0, each((f, i, w) => (isStop(w[i]) && f.lar === 0 && f.place !== 'glo' && isNas(w[i - 1]) ? setC(w[i], { lar: 1 }) : undefined)));
rule('mbtom', 'mb, nd and ng dropped their second half', 'English still writes the b in lamb and comb.', 0.9, each((f, i, w) => (isStop(w[i]) && f.lar === 1 && isNas(w[i - 1]) ? null : undefined)));

// ---- clusters ----
rule('assimcl', 'crowded stops blended into one', 'Latin octo and septem are Italian otto and sette.', 1.2, each((f, i, w) => (isStop(w[i]) && isObs(w[i + 1]) && F(w[i + 1]).man !== 'fric' && w[i] !== w[i + 1] && i > 0 ? w[i + 1] : undefined)));
rule('ktoy', 'k before another stop became y', 'Latin factum gave French fait. The i is what is left of the k.', 0.7, each((f, i, w) => ((w[i] === 'k' || w[i] === 'x') && isV(w[i - 1]) && isC(w[i + 1]) && F(w[i + 1]).place === 'alv' ? 'j' : undefined)));
rule('degem', 'doubled consonants became single', 'Latin cappa became Spanish capa.', 1.3, each((f, i, w) => (isC(w[i]) && w[i] === w[i + 1] ? null : undefined)));
rule('kndrop', 'the first sound of kn and similar clusters fell silent', 'English knee, knife, gnaw.', 1.2, each((f, i, w) => (i === 0 && isStop(w[0]) && isNas(w[1]) ? null : undefined)));
rule('sproth', 'words starting with s and a consonant grew a vowel in front', 'Latin stella is Spanish estrella. School is escuela.', 0.9, each((f, i, w) => (i === 0 && (w[0] === 's' || w[0] === 'ʃ') && isC(w[1]) && !isGlide(w[1]) ? ['e', w[0]] : undefined)));
rule('cltoy', 'l after p, k and f softened to y', 'Latin planus is Italian piano. Latin florem is fiore.', 0.8, each((f, i, w) => (w[i] === 'l' && isObs(w[i - 1]) && isV(w[i + 1]) ? 'j' : undefined)));
rule('finstop', 'stops at the ends of words were dropped', 'French petit and trop. Polynesian went further and dropped every final consonant.', 0.8, each((f, i, w) => (i === w.length - 1 && isStop(w[i]) && isV(w[i - 1]) && i > 1 ? null : undefined)));
rule('finglott', 'k and t at the ends of words became a catch in the throat', 'Malay writes the k in anak and does not say it.', 0.6, each((f, i, w) => (i === w.length - 1 && isStop(w[i]) && f.lar !== 1 && isV(w[i - 1]) ? 'ʔ' : undefined)));
rule('svarab', 'a small vowel slipped into final clusters', 'Irish English says fillum for film.', 0.6, each((f, i, w) => (i === w.length - 1 && isC(w[i]) && isSon(w[i - 1]) && !isGlide(w[i - 1]) ? ['ə', w[i]] : undefined)));

// ---- vowels wearing away ----
rule('apocope', 'unstressed vowels at the ends of words were dropped', 'Old English nama became name, with an e nobody says.', 1.2,
  each((f, i, w) => (f.v && !f.str && !f.long && i === w.length - 1 && nSyl(w) > 1 ? null : undefined)));
rule('schwaloss', 'the dull vowel ë at the ends of words was dropped', 'French and English both finished off their final e’s this way.', 1.6,
  each((f, i, w) => (f.ipa === 'ə' && !f.str && i === w.length - 1 && nSyl(w) > 1 ? null : undefined)));
rule('syncope', 'unstressed vowels in the middle of words were squeezed out', 'Latin calidus, “hot”, became Italian caldo.', 1.2,
  each((f, i, w) => {
    if (!f.v || f.str || f.long || nSyl(w) < 3 || i === 0 || i === w.length - 1 || i === lastV(w)) return undefined;
    return isC(w[i - 1]) && isC(w[i + 1]) && isV(w[i + 2]) ? null : undefined;
  }));
rule('presync', 'vowels before the stress were swallowed', 'Portuguese as spoken in Lisbon does this all the time: telefone comes out close to tlfon.', 0.5,
  each((f, i, w) => (f.v && !f.str && !f.long && i === 1 && isObs(w[0]) && (isLiq(w[2]) || isGlide(w[2])) && isV(w[3]) ? null : undefined)));
rule('reduce', 'unstressed vowels dulled to ë', 'The a in sofa. English does this to almost everything.', 1.2, each((f, i, w) => (f.v && !f.str && !f.long && f.ipa !== 'ə' && f.h > 0 ? setV(w[i], { h: 1, b: 1, r: 0, nas: false }) : undefined)));
rule('unlong', 'long unstressed vowels shortened', 'One of the first steps from Latin toward the Romance languages.', 1.0, each((f, i, w) => (f.v && f.long && !f.str ? setV(w[i], { long: false }) : undefined)));
rule('shorten', 'long and short vowels fell together', 'Latin told anus, “old woman”, from ānus by length alone. No Romance language kept that.', 0.6, each((f, i, w) => (f.v && f.long ? setV(w[i], { long: false }) : undefined)));
rule('schwafull', 'the dull vowel ë cleared up into e', 'The Russian word for sleep, son, once had only a dull vowel in the middle.', 0.7, each((f, i, w) => (f.ipa === 'ə' ? setV(w[i], { h: 2, b: 0 }) : undefined)));

// ---- vowels moving ----
rule('openlen', 'stressed vowels in open syllables stretched', 'How Middle English name got its long a.', 1.0, each((f, i, w) => (f.v && f.str && !f.long && f.h > 0 && isOpen(w, i) && i !== w.length - 1 ? setV(w[i], { long: true }) : undefined)));
rule('gvs', 'long vowels climbed, and the highest broke in two', 'The Great Vowel Shift. Chaucer’s time rhymed with our team.', 0.8,
  each((f, i, w) => {
    if (!f.v || !f.long) return undefined;
    if (f.h === 0) return f.b === 2 ? [setV(w[i], { h: 3, b: 1, r: 0, long: false }), 'w'] : [setV(w[i], { h: 3, b: 1, r: 0, long: false }), 'j'];
    if (f.h === 3) return setV(w[i], { h: 2, b: 0 });
    return setV(w[i], { h: f.h - 1 });
  }));
rule('highbreak', 'long ī and ū broke into ay and aw', 'Old German mīn hūs is now mein Haus.', 0.8,
  each((f, i, w) => (f.v && f.long && f.h === 0 && f.b !== 1 ? [setV(w[i], { h: 3, b: 1, r: 0, long: false }), f.b === 2 ? 'w' : 'j'] : undefined)));
rule('mono', 'ay and aw smoothed into ē and ō', 'Latin aurum, “gold”, became Spanish oro.', 1.3,
  (w) => { let hit = false; const o = []; for (let i = 0; i < w.length; i++) { const f = F(w[i]), g = w[i + 1]; if (f.v && f.h >= 2 && isGlide(g) && !isV(w[i + 2])) { o.push(setV(w[i], g === 'j' ? { h: 1, b: 0, r: 0, long: true } : { h: 1, b: 2, r: 1, long: true })); i++; hit = true; } else o.push(w[i]); } return hit ? o : w; });
rule('dipht', 'stressed è and ò broke into ye and we', 'Latin terra and porta are Spanish tierra and puerta.', 0.9,
  each((f, i, w) => (f.v && f.str && !f.long && (f.h === 2 || f.h === 1) && f.b !== 1 && isC(w[i - 1]) && !isGlide(w[i - 1]) && (i === 1 || isV(w[i - 2])) ? [f.b === 0 ? 'j' : 'w', setV(w[i], { h: 1, b: 0, r: 0 })] : undefined)));
rule('iuml', 'vowels leaned forward ahead of an i in the next syllable', 'Why the plural of mouse is mice and the plural of foot is feet.', 1.3,
  each((f, i, w) => { if (!f.v || f.b === 0) return undefined; const j = nextV(w, i); return j > 0 && (isI(w[j]) || w[j - 1] === 'j') ? setV(w[i], f.h === 3 ? { h: 2, b: 0, r: 0 } : { b: 0 }) : undefined; }));
rule('uuml', 'a rounded ahead of a u in the next syllable', 'Old Norse did it, and Icelandic still shows it: barn, “child”, but börn, “children”.', 0.7,
  each((f, i, w) => { if (!f.v || f.h !== 3) return undefined; const j = nextV(w, i); return j > 0 && F(w[j]).h === 0 && F(w[j]).b === 2 ? setV(w[i], { h: 2, b: 2, r: 1 }) : undefined; }));
rule('raisefin', 'unstressed e and o rose to i and u', 'Sicilian does this where Italian does not.', 0.8, vow({ e: 'i', o: 'u', ɛ: 'i', ɔ: 'u' }, (f) => !f.str));
rule('itacism', 'e climbed to i', 'Greek ran half its vowels together into i. The spelling never recovered.', 0.5, vow({ e: 'i' }, (f) => f.long || f.str));
rule('otou', 'o climbed to u', 'English moon and food are spelled with the o they used to have.', 0.6, vow({ o: 'u' }, (f) => f.long || f.str));
rule('ufront', 'u slid forward to ü', 'Latin luna is French lune, said with rounded lips and the tongue forward.', 0.8, vow({ u: 'y' }));
rule('unround', 'ü and ö lost their rounding', 'Old English fyllan is fill.', 1.2, vow({ y: 'i', ø: 'e', œ: 'ɛ' }));
rule('atoo', 'long a rounded to ō', 'Old English stān is stone and hām is home.', 1.0, vow({ a: 'ɔ', ɑ: 'ɔ' }, (f) => f.long));
rule('atoe', 'a moved forward and up toward e', 'Germanic dag became Old English dæg, then day.', 0.8, vow({ a: 'æ', æ: 'ɛ' }, (f, i, w) => !(isLiq(w[i + 1]) || isNas(w[i + 1]) || w[i + 1] === 'w')));
rule('aeclose', 'ä closed to è', 'New Zealanders say cat with a vowel close to ket.', 1.0, vow({ æ: 'ɛ' }));
rule('open', 'è and ò opened to a', 'Americans say hot and lot with an ah. The British kept the o.', 0.5, vow({ ɛ: 'a', ɔ: 'a' }, (f) => !f.long));
rule('ertoar', 'e before r opened to a', 'Why clerk rhymes with dark in Britain, and why person split into person and parson.', 0.8, vow({ e: 'a', ɛ: 'a', ə: 'a' }, (f, i, w) => w[i + 1] === 'r' && isCoda(w, i + 1)));
rule('midmerge', 'open and close e and o fell together', 'Italian keeps è apart from é. Spanish gave up the difference.', 0.9, vow({ ɛ: 'e', ɔ: 'o', œ: 'ø' }));
rule('backa', 'å and a fell together', 'Paris has nearly stopped telling patte from pâte.', 1.0, vow({ ɑ: 'a' }));
rule('itoe', 'short i and u loosened to e and o', 'Latin pilus, “hair”, is Italian pelo.', 0.8, vow({ i: 'e', u: 'o' }, (f) => !f.long));
rule('bari', 'ï and i fell together', 'South Wales merged them. North Wales kept them apart.', 1.0, vow({ ɨ: 'i' }));

const MIN_LEN = 2;
export const RULES = R.map((r) => ({
  id: r.id, name: r.name, real: r.real, p: r.p,
  go: (w) => {
    const o = r.raw(w);
    if (o === w) return w;
    const fixed = repair(o);
    // A word cannot wear away to nothing.
    if (fixed.length < MIN_LEN || nSyl(fixed) < 1 || same(fixed, w)) return w;
    return fixed;
  },
}));
export const ruleById = Object.fromEntries(RULES.map((r) => [r.id, r]));
