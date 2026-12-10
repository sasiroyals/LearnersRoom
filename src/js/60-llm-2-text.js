/* 60-llm-2-text.js: simulations for track 1, "Text to numbers". Each one computes its steps with 60-llm-0-engine.js. */

/* ---------- 1. Natural language processing: text is not numbers yet ---------- */
import { esc } from './00-core.js';
import { nqBars, nqFmt } from './41-nosql-0-kit.js';
import { LM, LM_BOS, LM_BPE_MAX, LM_CTX, LM_D, LM_IX, LM_POS, LM_V, LM_W, lmAdd, lmBpe, lmBpeDecode, lmBpeEncode, lmBytes, lmDot, lmLen, lmMap, lmNearest, lmNext, lmPrompt, lmTokText, lmWords } from './60-llm-0-engine.js';
import { LM_SIMS, LM_WORD_OPTS, lmCheck, lmChip, lmF, lmHeat, lmOdds, lmPc, lmRow, lmSafe, lmScatter, lmTone, lmVec } from './60-llm-1-kit.js';
LM_SIMS['nlp'] = {
  title:'From a sentence to numbers a model can use', engine:'model',
  controls:[{k:'text', type:'text', label:'A sentence (words from the stories)', def:'the dog found its bone'}],
  run(p){
    const P = lmCheck(p.text), words = P.words.slice(1), steps = [];
    const bytes = lmBytes(words.join(' '));
    const sorted = [...words].sort(), rev = [...words].reverse();
    steps.push({note:`A computer sees "${esc(words.join(' '))}" as ${bytes.length} characters. It has no idea these are words, or what they mean.`, view:{s:'text', words},
      metrics:[['Characters', bytes.length], ['Words', words.length]], why:'Every program that works with language starts here: turning text into numbers.'});
    steps.push({note:'Each character is stored as a number (its UTF-8 code). These numbers say how to draw a letter, not what a word means.', view:{s:'bytes', words, bytes},
      log:[[`UTF-8 bytes of "${words.join(' ')}"`, bytes.join(' ')]], metrics:[['Bytes', bytes.length]], why:'"dog" and "god" use the same three letter codes. Letters alone carry almost no meaning.'});
    steps.push({note:'Better: split the text into words and give each word its own number from a word list. This model\'s list has 60 entries.', view:{s:'ids', words, ids:P.ids.slice(1)},
      log:[['word → id', words.map((w, i)=> `${w} → ${P.ids[i + 1]}`).join('\n')]], metrics:[['Words', words.length], ['Word list size', LM_V.length]]});
    steps.push({note:`Counting words is not enough. "${esc(words.join(' '))}" and "${esc(rev.join(' '))}" contain exactly the same words, so a word count cannot tell them apart.`, view:{s:'bag', words, rev, sorted},
      why:'Order carries meaning. Models that read word order (like transformers) understand far more than word counts.', metrics:[['Same word counts', 'yes']]});
    const first = Math.max(1, words.length - 1), prompt = P.ids.slice(0, first + 1), nx = lmNext(prompt).slice(0, 5);
    steps.push({note:`What a language model learns: given the words so far, the odds of each possible next word. After "${esc(P.words.slice(1, first + 1).join(' '))}", the teaching model gives "${esc(nx[0].w)}" ${lmPc(nx[0].p)}.`,
      view:{s:'next', words:P.words.slice(1, first + 1), odds:nx, want:words[first]}, why:'Predicting the next word well forces a model to pick up grammar, facts and patterns from its training text.',
      metrics:[['Most likely next word', nx[0].w], ['Its odds', lmPc(nx[0].p)]], deep:'The odds come from a real forward pass of the teaching model (track 2 opens it up). It learned them from 111 sentences, so it only knows what those sentences say.'});
    return {steps};
  },
  draw(v){
    const chips = v.words.map((w, i)=> lmChip(w, {k:'w' + i, tone:lmTone(LM_IX[w] || 0)})).join('');
    if(v.s==='text') return `<div class="lm-pad">${lmRow('Text', `<span class="lm-text">${lmSafe(v.words.join(' '))}</span>`, 'a')}</div>`;
    if(v.s==='bytes'){ let k = 0; return `<div class="lm-pad">${lmRow('Characters', v.words.map((w, i)=> [...w].map(c=> lmChip(c, {k:'c' + (k++), id:c.charCodeAt(0), tone:'c' + (i % 5)})).join('') + (i < v.words.length - 1 ? lmChip('␣', {k:'c' + (k++), id:32, cls:'sp'}) : '')).join(''), 'a', {cls:'wrap'})}</div>`; }
    if(v.s==='ids') return `<div class="lm-pad">${lmRow('Words', v.words.map((w, i)=> lmChip(w, {k:'w' + i, id:v.ids[i], tone:lmTone(v.ids[i])})).join(''), 'a')}</div>`;
    if(v.s==='bag'){
      const cnt = {}; v.words.forEach(w=> cnt[w] = (cnt[w] || 0) + 1);
      return `<div class="lm-pad">${lmRow('Sentence', chips, 'a')}${lmRow('Reversed', v.rev.map((w, i)=> lmChip(w, {k:'r' + i, tone:lmTone(LM_IX[w])})).join(''), 'b')}
        ${lmRow('Word counts', `<span class="lm-bag">${Object.entries(cnt).sort().map(([w, n])=> `<span>${lmSafe(w)} <b class="tnum">${n}</b></span>`).join('')}</span><span class="lm-eq">the same for both</span>`, 'c')}</div>`;
    }
    return `<div class="lm-pad">${lmRow('So far', v.words.map((w, i)=> lmChip(w, {k:'w' + i, tone:lmTone(LM_IX[w])})).join('') + lmChip('?', {cls:'q'}), 'a')}${lmRow('Next word odds', lmOdds(v.odds, {mark:[v.want]}), 'b')}</div>`;
  },
};

/* ---------- 2. Tokenization: letters, words or pieces ---------- */
export const LM_WORDLIST = [...new Set((LM.tokText.toLowerCase().match(/[a-z]+/g) || []))];
LM_SIMS['tokenize'] = {
  title:'Three ways to cut text into tokens', engine:'bpe',
  controls:[{k:'text', type:'text', label:'Text to cut up', def:'The bakers rebaked unbelievably fresh loaves.'}],
  run(p){
    const text = String(p.text).slice(0, 120); if(!text.trim()) throw new Error('Type some text first.');
    const chars = [...text], words = text.match(/[A-Za-z]+|[0-9]+|[^\sA-Za-z0-9]/g) || [], bpe = lmBpeEncode(lmBpe(), text);
    const unk = words.filter(w=> /[a-z]/i.test(w) && !LM_WORDLIST.includes(w.toLowerCase()));
    const steps = [], counts = ()=> [['Letters', chars.length], ['Words', words.length], ['BPE tokens', bpe.length]];
    steps.push({note:`Cut into letters: ${chars.length} tokens. Every possible text works, but even a short sentence becomes a long list, and one letter means very little.`, view:{s:'chars', chars}, metrics:[['Letter tokens', chars.length]],
      why:'The model must read every token one by one, and its cost grows with the number of tokens. Too many tokens is slow and expensive.'});
    steps.push({note: unk.length ? `Cut into whole words: ${words.length} tokens. But a word list built from the bakery text has no entry for ${unk.map(w=> '"' + esc(w) + '"').join(', ')}. Those become [UNK], and their meaning is lost.` : `Cut into whole words: ${words.length} tokens, and every word happens to be in the word list. Try a word the bakery text never uses.`,
      view:{s:'words', words, unk}, metrics:[['Word tokens', words.length], ['Unknown words', unk.length, unk.length ? 'bad' : '']],
      why:'A word list can never hold every name, typo, new word or word form, and a list with millions of entries is huge.'});
    steps.push({note:`Cut into BPE pieces: ${bpe.length} tokens. Common words stay whole, rare words break into familiar pieces, and nothing is ever unknown.`, view:{s:'bpe', bpe}, metrics:[['BPE tokens', bpe.length], ['Unknown', 0, 'good']],
      log:[['tokens', bpe.map(t=> t.t).join(' | ')]], why:'This middle way is what GPT, Claude, Llama and almost every modern model use, each with its own trained list of pieces.'});
    steps.push({note:'Side by side: subword pieces give far fewer tokens than letters and never fail on a new word the way a word list does.', view:{s:'cmp', counts:counts()}, metrics:counts()});
    return {steps};
  },
  draw(v){
    if(v.s==='chars') return `<div class="lm-pad">${lmRow('Letters', v.chars.map((c, i)=> lmChip(c===' ' ? '␣' : c, {k:'c' + i, tone:'c' + (i % 5), cls:c===' ' ? 'sp' : ''})).join(''), 'a', {cls:'wrap'})}</div>`;
    if(v.s==='words') return `<div class="lm-pad">${lmRow('Words', v.words.map((w, i)=> lmChip(v.unk.includes(w) ? '[UNK]' : w, {k:'w' + i, tone:v.unk.includes(w) ? '' : 'c' + (i % 5), cls:v.unk.includes(w) ? 'unk' : '', title:v.unk.includes(w) ? w + ' is not in the word list' : ''})).join(''), 'a', {cls:'wrap'})}</div>`;
    if(v.s==='bpe') return `<div class="lm-pad">${lmRow('BPE pieces', v.bpe.map((t, i)=> lmChip(t.t, {k:'b' + i, id:t.id, tone:lmTone(t.id)})).join(''), 'a', {cls:'wrap'})}</div>`;
    return `<div class="lm-pad">${nqBars(v.counts.map(([l, n])=> ({label:l, v:n})))}</div>`;
  },
};

/* ---------- 3. Byte pair encoding: learning the pieces ---------- */
export const LM_BPE_SAMPLE = [' baker', ' baked', ' baking', ' bakery', ' walked', ' talking', ' unhappy', ' rechecked'];
LM_SIMS['bpe'] = {
  title:'Training a BPE tokenizer, one merge at a time', engine:'bpe',
  controls:[
    {k:'merges', type:'range', label:'Merges to learn', min:4, max:40, def:14},
    {k:'word', type:'text', label:'A new word to cut with what was learned', def:'rebaking'},
  ],
  run(p){
    const B = lmBpe(), steps = [], n = Math.max(1, Math.min(40, p.merges|0));
    const seg = m => LM_BPE_SAMPLE.map(w=> lmBpeEncode(B, w, m));
    steps.push({note:`Start: every word of the bakery text is split into single bytes. That is ${B.pieces} different words and spaces, made of 256 possible bytes.`, view:{m:0, seg:seg(0)},
      metrics:[['Vocabulary', 256], ['Merges learned', 0]], why:'Starting from bytes means any text at all can be written down, even emoji or a language the text never used.'});
    for(let m = 0; m < n; m++){
      const [a, b, c] = B.merges[m], tok = lmTokText(B.vocab[256 + m]);
      steps.push({note:`Merge ${m + 1}: the pair "${esc(lmTokText(B.vocab[a]))}" + "${esc(lmTokText(B.vocab[b]))}" appears ${c} times, more than any other. It becomes one new token, "${esc(tok)}" (id ${256 + m}).`,
        view:{m:m + 1, seg:seg(m + 1), top:B.history[m], made:tok}, log:[[`merge ${m + 1}`, `${lmTokText(B.vocab[a])} + ${lmTokText(B.vocab[b])} → ${tok}   (${c} times)`]],
        metrics:[['Vocabulary', 256 + m + 1], ['Merges learned', m + 1], ['Pair count', c]]});
    }
    const w = String(p.word || '').slice(0, 30) || 'rebaking', enc = lmBpeEncode(B, w.startsWith(' ') ? w : ' ' + w, n);
    steps.push({note:`Now cut "${esc(w)}", a word the text never contains, using the ${n} merges in the order they were learned. It becomes ${enc.length} pieces: ${enc.map(t=> '"' + esc(t.t) + '"').join(' ')}.`,
      view:{m:n, seg:seg(n), word:enc}, metrics:[['Pieces for your word', enc.length]], why:'New words are built from pieces learned from old words. Nothing is ever unknown.',
      deep:'Real tokenizers do this with 50,000 to 200,000 merges learned from billions of words, and apply them with the same rule: always merge the pair that was learned earliest.'});
    return {steps};
  },
  draw(v){
    return `<div class="lm-pad lm-bpe"><div class="lm-bpe-w">${v.seg.map((toks, i)=> lmRow(esc(LM_BPE_SAMPLE[i].trim()), toks.map((t, j)=> lmChip(t.t, {k:`s${i}-${j}-${t.t}`, tone:lmTone(t.id), cls:v.made && t.t===v.made ? 'new' : ''})).join(''), 'w' + i)).join('')}</div>
      ${v.top ? `<div class="lm-bpe-top"><p class="lm-cap">Most common neighbouring pairs</p>${lmOdds(v.top.map((x, i)=> ({w:x.t, p:x.n})), {k:'pair', fmt:x=> x.p + '×', mark:[v.top[0].t]})}</div>` : ''}
      ${v.word ? `<div class="lm-bpe-top">${lmRow('Your word', v.word.map((t, j)=> lmChip(t.t, {k:'y' + j, id:t.id, tone:lmTone(t.id)})).join(''), 'y')}</div>` : ''}</div>`;
  },
};

/* ---------- 4. Vocabulary: how big should the list be? ---------- */
LM_SIMS['vocab'] = {
  title:'A bigger vocabulary means fewer tokens', engine:'bpe',
  controls:[
    {k:'merges', type:'range', label:'Merges learned', min:0, max:LM_BPE_MAX, step:20, def:100},
    {k:'text', type:'text', label:'A sentence to count', def:'The baker rebuilt the bakery before sunrise.'},
  ],
  run(p){
    const B = lmBpe(), m = p.merges|0, text = String(p.text).slice(0, 120) || 'The baker';
    const total = k => lmBpeEncode(B, LM.tokText, k).length, words = (LM.tokText.match(/[A-Za-z]+/g) || []).length;
    const curve = Array.from({length:LM_BPE_MAX/20 + 1}, (_, i)=> ({m:i*20, n:total(i*20)}));
    const here = total(m), mine = lmBpeEncode(B, text, m), steps = [];
    steps.push({note:`With ${m} merges the vocabulary has ${256 + m} tokens: the 256 bytes plus one new token per merge.`, view:{curve, m, here}, metrics:[['Vocabulary size', 256 + m]],
      why:'Each merge adds one row to the list of tokens the model must know.'});
    steps.push({note:`The whole bakery text (${words} words) becomes ${here} tokens, about ${(here/words).toFixed(2)} tokens a word.`, view:{curve, m, here, show:true}, metrics:[['Vocabulary size', 256 + m], ['Tokens in the text', here], ['Tokens per word', (here/words).toFixed(2)]]});
    steps.push({note:`Your sentence becomes ${mine.length} tokens.`, view:{curve, m, here, show:true, mine}, metrics:[['Tokens in your sentence', mine.length]], log:[['tokens', mine.map(t=> t.t).join(' | ')]]});
    steps.push({note:'The trade-off: each extra token in the vocabulary needs its own row of numbers in the model (an embedding), while each token saved in the text is work saved every time the model reads it.', view:{curve, m, here, show:true, mine, cost:true},
      metrics:[['Rows of numbers at 768 a row', nqFmt((256 + m)*768)]], deep:'768 is the embedding width of GPT-2 small. Production vocabularies are around 50,000 (GPT-2) to over 200,000 tokens, which suits text in many languages and code.'});
    return {steps};
  },
  draw(v){
    const W = 100, max = v.curve[0].n, min = v.curve[v.curve.length - 1].n, x = m => 6 + 88*m/LM_BPE_MAX, y = n => 10 + 78*(1 - (n - min)/(max - min || 1));
    const pts = v.curve.map(c=> `${x(c.m)},${y(c.n)}`).join(' ');
    return `<div class="lm-pad"><div class="lm-chart" role="img" aria-label="Tokens in the bakery text against merges learned">
      <svg viewBox="0 0 ${W} 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}"/>${v.show ? `<line class="now" x1="${x(v.m)}" y1="4" x2="${x(v.m)}" y2="92"/>` : ''}</svg>
      <span class="lm-dot" data-k="dot" style="left:${x(v.m)}%;top:${y(v.here)}%"></span>
      <span class="lm-ax y">tokens in the text</span><span class="lm-ax x">merges learned → vocabulary grows</span>
      <span class="lm-lab" style="left:${x(v.m)}%;top:${Math.max(4, y(v.here) - 14)}%">${v.here} tokens · ${256 + v.m} in vocabulary</span></div>
      ${v.mine ? lmRow('Your sentence', v.mine.map((t, j)=> lmChip(t.t, {k:'y' + j + t.t, tone:lmTone(t.id)})).join(''), 'y', {cls:'wrap'}) : ''}</div>`;
  },
};

/* ---------- 5. Token ids: the numbers the model actually reads ---------- */
LM_SIMS['token-ids'] = {
  title:'Text to token ids and back', engine:'bpe',
  controls:[{k:'text', type:'text', label:'Text', def:'The baker baked bread. the baker'}],
  run(p){
    const B = lmBpe(), text = String(p.text).slice(0, 100) || 'The baker', toks = lmBpeEncode(B, text), ids = toks.map(t=> t.id), back = lmBpeDecode(B, ids), steps = [];
    steps.push({note:`Your text is cut into ${toks.length} pieces.`, view:{s:'pieces', toks}});
    steps.push({note:'Each piece is looked up in the vocabulary and replaced by its position there: its token id.', view:{s:'ids', toks}, log:toks.map(t=> [`"${t.t}"`, 'id ' + t.id])});
    steps.push({note:`This list of ${ids.length} whole numbers is all the model ever receives.`, view:{s:'list', ids}, log:[['ids', '[' + ids.join(', ') + ']']], metrics:[['Ids', ids.length]],
      why:'The model never sees letters. Everything it learns, it learns about these numbers.'});
    const same = {};
    toks.forEach(t=>{ const w = t.t.replace(/^␣/, '').toLowerCase(); (same[w] = same[w] || new Set()).add(t.id); });
    const twins = Object.entries(same).filter(([, s])=> s.size > 1).map(([w, s])=> `"${w}" → ${[...s].join(' and ')}`);
    steps.push({note: twins.length ? `Watch out: ${twins.map(esc).join('; ')}. A capital letter or a space in front makes a different token, so the model learns each form separately.` : 'Tip: the same word with a capital letter, or with a space in front, is a different token with a different id. Try "the The the".',
      view:{s:'ids', toks, twins:true}, metrics:[['Words with more than one id', twins.length]]});
    steps.push({note:`Decoding glues the pieces' bytes back together: "${esc(back)}". ${back===text ? 'Exactly the original text.' : 'It differs from the input, which should never happen.'}`, view:{s:'back', toks, back}, metrics:[['Round trip exact', back===text ? 'yes' : 'no', back===text ? 'good' : 'bad']]});
    return {steps};
  },
  draw(v){
    if(v.s==='list') return `<div class="lm-pad">${lmRow('Model input', `<code class="lm-ids">[${v.ids.map((id, i)=> `<span data-k="t${i}">${id}</span>`).join(', ')}]</code>`, 'b')}</div>`;
    const chips = v.toks.map((t, i)=> lmChip(t.t, {k:'t' + i, id:v.s==='pieces' ? null : t.id, tone:lmTone(t.id)})).join('');
    return `<div class="lm-pad">${lmRow(v.s==='pieces' ? 'Pieces' : 'Pieces and ids', chips, 'a', {cls:'wrap'})}${v.s==='back' ? lmRow('Decoded', `<span class="lm-text">${lmSafe(v.back)}</span>`, 'c') : ''}</div>`;
  },
};

/* ---------- 6. Embeddings: an id picks a row of learned numbers ---------- */
LM_SIMS['embeddings'] = {
  title:'Token ids become vectors', engine:'model',
  controls:[{k:'text', type:'text', label:'Words (from the stories)', def:'dog cat apple park'}],
  run(p){
    const P = lmCheck(p.text), words = P.words.slice(1).filter(w=> w!=='.').slice(0, 6), steps = [];
    if(!words.length) throw new Error('Type a word or two the model knows, like dog or apple.');
    const M = lmMap();
    steps.push({note:`The model has an embedding table: one row of ${LM_D} numbers for each of its ${LM_V.length} tokens. Training set every number in it.`, view:{s:'table', words}, metrics:[['Rows', LM_V.length], ['Numbers a row', LM_D], ['Numbers in the table', LM_V.length*LM_D]]});
    words.forEach((w, i)=> steps.push({note:`"${esc(w)}" has id ${LM_IX[w]}, so it takes row ${LM_IX[w]}: ${LM_D} numbers that stand for the word from now on.`, view:{s:'row', words, i},
      log:[[`emb[${LM_IX[w]}]  (${w})`, LM_W.emb[LM_IX[w]].map(x=> lmF(x)).join(' ')]], metrics:[['Id', LM_IX[w]], ['Length of the vector', lmF(lmLen(LM_W.emb[LM_IX[w]]))]]}));
    steps.push({note:`Squash the ${LM_D} numbers down to the 2 directions where words differ most, and every word gets a place on a map. Words the stories use the same way end up near each other.`, view:{s:'map', words},
      metrics:[['Spread shown by the map', lmPc(M.share[0] + M.share[1])]], why:'Nobody told the model that apple and cake are both food. It put them close together because they appear in the same kinds of sentences.',
      deep:`The map uses principal component analysis: the two directions that keep the most of the spread between words (${lmPc(M.share[0] + M.share[1])} here). The rest of the spread is in the other ${LM_D - 2} directions, so some neighbours on the map are closer than they really are.`});
    return {steps};
  },
  draw(v){
    if(v.s==='map') return `<div class="lm-pad">${lmScatter({hi:v.words})}</div>`;
    const rows = v.words.map((w, i)=> lmRow(`${lmSafe(w)} <small class="tnum">id ${LM_IX[w]}</small>`, v.s==='row' && i <= v.i ? lmVec(LM_W.emb[LM_IX[w]], {k:'e-' + w, max:1.6}) : '<span class="lm-wait">…</span>', 'r' + i)).join('');
    const tbl = `<div class="lm-table" aria-hidden="true">${LM_V.map((w, i)=> `<i class="${v.words.includes(w) ? 'hi' : ''}${v.s==='row' && v.words[v.i]===w ? ' now' : ''}"></i>`).join('')}</div>`;
    return `<div class="lm-pad lm-embed"><div><p class="lm-cap">Embedding table · ${LM_V.length} rows</p>${tbl}</div><div class="lm-embed-r">${rows}</div></div>`;
  },
};

/* ---------- 7. Semantic similarity: the angle between two vectors ---------- */
LM_SIMS['similarity'] = {
  title:'How alike are two words?', engine:'model',
  controls:[
    {k:'a', type:'select', label:'First word', opts:LM_WORD_OPTS(), def:'park'},
    {k:'b', type:'select', label:'Second word', opts:LM_WORD_OPTS(), def:'river'},
  ],
  run(p){
    const a = LM_W.emb[LM_IX[p.a]], b = LM_W.emb[LM_IX[p.b]], prod = a.map((x, i)=> x*b[i]);
    const dot = lmDot(a, b), la = lmLen(a), lb = lmLen(b), cos = dot/(la*lb), near = lmNearest(p.a, 5), steps = [];
    steps.push({note:`Two words, two vectors of ${LM_D} numbers from the embedding table.`, view:{s:'vecs', a:p.a, b:p.b}});
    steps.push({note:`Multiply them number by number. Where both are positive or both negative, the product is positive: the words agree on that direction.`, view:{s:'prod', a:p.a, b:p.b, prod}, metrics:[['Positive products', prod.filter(x=> x > 0).length + ' of ' + LM_D]]});
    steps.push({note:`Add the products: the dot product is ${lmF(dot)}. Divide by both lengths (${lmF(la)} and ${lmF(lb)}) and you get the cosine similarity: ${lmF(cos, 3)}.`, view:{s:'cos', a:p.a, b:p.b, prod, cos},
      log:[['dot(a, b)', lmF(dot, 4)], ['|a| · |b|', `${lmF(la, 4)} · ${lmF(lb, 4)}`], ['cosine', lmF(cos, 4)]], metrics:[['Dot product', lmF(dot)], ['Cosine similarity', lmF(cos, 3), cos > .5 ? 'good' : cos < 0 ? 'bad' : '']],
      why:'Cosine measures the angle, not the length: 1 means the same direction, 0 unrelated, below 0 opposite. Length mostly reflects how often a word is seen.'});
    steps.push({note:`The 5 words closest to "${esc(p.a)}" by cosine: ${near.map(x=> esc(x.w)).join(', ')}.`, view:{s:'near', a:p.a, b:p.b, near}, metrics:near.map(x=> [x.w, lmF(x.cos, 3)]),
      deep:'Searching for the most similar vectors is exactly what a vector database and a RAG system do, with real embedding models of hundreds of numbers (track 5).'});
    return {steps};
  },
  draw(v){
    const ea = LM_W.emb[LM_IX[v.a]], eb = LM_W.emb[LM_IX[v.b]];
    if(v.s==='near') return `<div class="lm-pad lm-two">${lmScatter({hi:[v.a], near:v.near.map(x=> x.w), lines:v.near.map(x=> [v.a, x.w, 'near'])})}${lmOdds(v.near.map(x=> ({w:x.w, p:Math.max(0, x.cos), show:Math.max(0, x.cos)})), {fmt:x=> lmF(x.p, 2), max:1})}</div>`;
    return `<div class="lm-pad">${lmRow(lmSafe(v.a), lmVec(ea, {k:'a', max:1.6}), 'a')}${lmRow(lmSafe(v.b), lmVec(eb, {k:'b', max:1.6}), 'b')}
      ${v.prod ? lmRow('a × b', lmVec(v.prod, {k:'p'}), 'c') : ''}${v.cos!=null ? `<div class="lm-gauge" role="img" aria-label="cosine ${lmF(v.cos, 3)}"><span>−1</span><span class="lm-gt"><i style="left:${(50 + 50*v.cos).toFixed(1)}%"></i></span><span>1</span><b class="tnum">${lmF(v.cos, 3)}</b></div>` : ''}</div>`;
  },
};

/* ---------- 8. Positional encoding: where a word sits ---------- */
LM_SIMS['position'] = {
  title:'Adding where each word sits', engine:'model',
  controls:[{k:'text', type:'text', label:'A short sentence', def:'the sky is blue'}],
  run(p){
    const P = lmCheck(p.text), words = P.words, steps = [], rev = [LM_IX[LM_BOS], ...P.ids.slice(1).reverse()];
    steps.push({note:`Attention (track 2) compares every word with every other word, but on its own it has no idea which came first. "${esc(words.slice(1).join(' '))}" and the same words shuffled would look identical.`, view:{s:'words', words}});
    steps.push({note:`So each position gets its own pattern of ${LM_D} numbers, made from sine and cosine waves. Early numbers wiggle fast as the position changes, later ones slowly.`, view:{s:'waves', words}, why:'Waves of many speeds give every position a unique fingerprint, and nearby positions get similar fingerprints.'});
    words.forEach((w, i)=> i && steps.push({note:`"${esc(w)}" at position ${i}: its embedding plus the position pattern gives the vector the model actually reads.`, view:{s:'add', words, i}, metrics:[['Position', i]]}));
    const same = words.findIndex((w, i)=> i > 0 && words.indexOf(w, i + 1) > 0);
    const a = lmNext(P.ids)[0], b = lmNext(rev)[0];
    steps.push({note:`Same words, different order, different result. After "${esc(words.slice(1).join(' '))}" the model expects "${esc(a.w)}" (${lmPc(a.p)}); after "${esc(rev.slice(1).map(i=> LM_V[i]).join(' '))}" it expects "${esc(b.w)}" (${lmPc(b.p)}).`, view:{s:'cmp', words, a, b, rev:rev.map(i=> LM_V[i])},
      metrics:[['Next word in order', a.w], ['Next word reversed', b.w]], deep:'These waves come from the original transformer paper (2017). Many newer models use rotary position embeddings (RoPE), which rotate pairs of numbers by an angle that grows with position, with the same purpose.' + (same > 0 ? '' : '')});
    return {steps};
  },
  draw(v){
    const chips = v.words.map((w, i)=> lmChip(w, {k:'w' + i, id:i, tone:lmTone(LM_IX[w])})).join('');
    if(v.s==='words') return `<div class="lm-pad">${lmRow('Words and positions', chips, 'a')}</div>`;
    if(v.s==='waves') return `<div class="lm-pad">${lmRow('Words', chips, 'a')}<p class="lm-cap">Position patterns (one row per position, ${LM_D} numbers each)</p>${lmHeat(v.words.map((w, i)=> 'pos ' + i), Array.from({length:LM_D}, (_, j)=> j % 4 ? '' : String(j)), LM_POS.slice(0, v.words.length), {nums:false, max:1, cls:'wide'})}</div>`;
    if(v.s==='add'){ const i = v.i, w = v.words[i], e = LM_W.emb[LM_IX[w]], ps = LM_POS[i];
      return `<div class="lm-pad">${lmRow('Words', chips, 'a')}${lmRow(`embedding of ${lmSafe(w)}`, lmVec(e, {max:1.6}), 'b')}${lmRow(`position ${i}`, lmVec(ps, {max:1.6}), 'c')}${lmRow('= what the model reads', lmVec(lmAdd(e, ps), {k:'x', max:1.6}), 'd')}</div>`; }
    return `<div class="lm-pad">${lmRow('In order', v.words.slice(1).map((w, i)=> lmChip(w, {k:'w' + (i + 1), tone:lmTone(LM_IX[w])})).join('') + lmChip(v.a.w, {cls:'new', title:lmPc(v.a.p)}), 'a')}${lmRow('Reversed', v.rev.slice(1).map((w, i)=> lmChip(w, {k:'r' + i, tone:lmTone(LM_IX[w])})).join('') + lmChip(v.b.w, {cls:'new', title:lmPc(v.b.p)}), 'b')}</div>`;
  },
};

/* ---------- 9. Context window: what the model can still see ---------- */
LM_SIMS['context'] = {
  title:'Only the last few tokens fit', engine:'model',
  controls:[
    {k:'text', type:'text', label:'Text (words from the stories)', def:'the dog found its'},
    {k:'win', type:'range', label:'Context window (tokens, with the start marker)', min:2, max:LM_CTX, def:LM_CTX},
  ],
  run(p){
    const t = lmWords(p.text); if(t.unknown.length) throw new Error(`Not in the stories: ${t.unknown.join(', ')}.`);
    if(!t.ids.length) throw new Error('Type some words the model knows.');
    const steps = [], sizes = [];
    /* from the window you chose (or just big enough for the whole text) down to the smallest */
    for(let w = Math.min(LM_CTX, Math.max(p.win, 2), t.ids.length + 1); w >= 2; w--) sizes.push(w);
    const want = sizes[0], full = lmNext(lmPrompt(t.words.join(' ')).ids)[0];
    sizes.forEach(w=>{
      const P = lmPrompt(t.words.join(' '), w), nx = lmNext(P.ids).slice(0, 4);
      steps.push({note: P.dropped.length ? `Window of ${w}: the model sees only "${esc(P.words.slice(1).join(' '))}". "${esc(P.dropped.join(' '))}" has fallen out. ${nx[0].w===full.w ? `It still guesses "${esc(nx[0].w)}", now at ${lmPc(nx[0].p)}.` : `Its guess changes to "${esc(nx[0].w)}" (${lmPc(nx[0].p)}).`}` : `Window of ${w}: ${t.ids.length + 1 > LM_CTX ? 'the text is too long to fit, so the oldest words are already gone' : 'everything fits'}. The model's best guess is "${esc(nx[0].w)}" (${lmPc(nx[0].p)}).`,
        view:{all:t.words, win:w, dropped:P.dropped.length, odds:nx}, metrics:[['Window', w + ' tokens'], ['Words dropped', P.dropped.length, P.dropped.length ? 'bad' : ''], ['Best guess', nx[0].w], ['Attention scores to compute', (P.ids.length*(P.ids.length + 1)/2) + ' (causal)']]});
    });
    steps.push({note:`Why not make the window huge? Every token is compared with every earlier token, so doubling the window roughly quadruples that work: ${LM_CTX} tokens means ${LM_CTX*(LM_CTX + 1)/2} comparisons a layer and head, 200,000 tokens means about 20 billion.`, view:{all:t.words, win:want, dropped:Math.max(0, t.ids.length + 1 - want), odds:lmNext(lmPrompt(t.words.join(' '), want).ids).slice(0, 4), grid:true},
      deep:`This teaching model was trained on sentences of at most 9 tokens, so its window is ${LM_CTX}. Production models have windows from about 8,000 to over 1,000,000 tokens, using memory-saving attention code and position schemes designed to stretch.`});
    return {steps};
  },
  draw(v){
    const n = v.all.length, keep = v.win - 1;
    return `<div class="lm-pad">${lmRow('Your text', v.all.map((w, i)=> lmChip(w, {k:'w' + i, tone:lmTone(LM_IX[w]), cls:i < n - keep ? 'out' : 'in'})).join(''), 'a')}
      <p class="lm-cap">The window holds the start marker and the last ${keep} word${keep===1 ? '' : 's'}</p>${lmRow('Next word odds', lmOdds(v.odds), 'b')}
      ${v.grid ? `<div class="lm-grid" style="--n:${v.win}" aria-hidden="true">${Array.from({length:v.win*v.win}, (_, i)=> `<i class="${(i % v.win) <= Math.floor(i/v.win) ? 'on' : ''}"></i>`).join('')}</div>` : ''}</div>`;
  },
};
