/* 15m-labs-ai.js: labs for the AI System Design concepts (content/ai-sd/). Every GPU number comes from aiServe
   (70-aisd-0-model.js), the roofline model whose assumptions are written out there; each lab's `note` states the rest.
   Prices are AWS us-east-1 on-demand list prices checked 2026-12-08. Nothing here calls or runs an AI model. */

/* 8B on one H100 or 70B on four: the two set-ups most lessons compare */
import { esc } from './00-core.js';
import { LABS, labSeg } from './15-labs.js';
import { labBars, labBig, labSheet } from './15a-labs-web.js';
import { labNote, labPct } from './15f-labs-found.js';
import { AI_MODELS, aiFmt, aiKvPerToken, aiServe } from './70-aisd-0-model.js';
export const aiSetup = m=> m==='70b' ? {model:'70b', tp:4} : {model:'8b', tp:1};
export const aiUsd = v=> aiFmt.usd(v);
/* a memory bar for one copy of a model: weights, cache in use, cache reserved but empty, free */
export function aiMemBar(S, reserved){
  const tot = S.tp * S.G.mem, seg = (v, c, t)=> v > 0 ? `<i class="${c}" style="width:${Math.max(.6, v/tot*100).toFixed(2)}%" title="${esc(t)}"></i>` : '';
  const w = Math.min(S.weights, tot), used = S.fits ? S.kvUsed : 0, res = S.fits && reserved ? Math.max(0, reserved - used) : 0;
  const free = Math.max(0, tot - w - used - res);
  return `<div class="ai-mem${S.fits ? '' : ' over'}" role="img" aria-label="GPU memory: ${esc(aiFmt.gb(S.weights))} of weights, ${esc(aiFmt.gb(used))} of cache in use, out of ${esc(aiFmt.gb(tot))}">`
    + seg(w, 'w', 'weights') + seg(used, 'kv', 'KV cache in use') + seg(res, 'res', 'reserved, empty') + seg(free, 'free', 'free') + `</div>`
    + `<div class="ai-mem-k"><span><i class="w"></i>Weights ${esc(aiFmt.gb(S.weights))}</span><span><i class="kv"></i>KV cache in use ${esc(aiFmt.gb(used))}</span>${reserved ? `<span><i class="res"></i>Reserved, empty ${esc(aiFmt.gb(res))}</span>` : ''}<span><i class="free"></i>Free ${esc(aiFmt.gb(free))}</span><span class="ai-mem-t">${S.tp > 1 ? S.tp + ' × ' : ''}${esc(S.G.name)} = ${esc(aiFmt.gb(tot))}${S.fits ? '' : ' · weights do not fit'}</span></div>`;
}

/* ---------- streaming: when do the words reach the reader ---------- */
export const AI_RTT = .05, AI_READ = 5;   /* network round trip 50 ms; people read about 5 tokens (4 words) a second */
export function aiStream(S){
  const sv = aiServe({batch:S.batch, output:S.out}), tool = S.tool ? 90 : 0, half = Math.floor(S.out/2);
  /* token i is written at prefill + (i+1) steps, plus the tool call's pause after half the answer */
  const at = i=> sv.prefill + (i + 1)*sv.step + (S.tool && i >= half ? tool : 0);
  const done = at(S.out - 1), gap = S.tool ? tool : sv.step;
  /* a proxy closes a connection that sends nothing for longer than its idle timeout; heartbeats (an SSE comment line every 15 s) count as traffic */
  const silent = S.stream ? (S.beat ? Math.min(gap, 15) : gap) : done;
  const cut = silent > S.timeout;
  const first = cut && !S.stream ? Infinity : AI_RTT + (S.stream ? at(0) : done);
  return {sv, at, done, first, cut, cutAt: S.stream ? at(half - 1) + S.timeout : S.timeout, seen: cut ? (S.stream ? half : 0) : S.out, perUser: 1/sv.step};
}

/* ---------- static and continuous batching: a picture of 16 slots ---------- */
export const AI_LENS = [50, 70, 90, 110, 130, 150, 170, 190, 210, 230, 250, 270, 290, 320, 380, 1000];   /* answers from 50 to 1,000 tokens, mean 249 */
export function aiBatch(S){
  const B = S.how==='one' ? 1 : S.cap, sv = aiServe({batch:B});
  if(S.how!=='static') return {B, sv, rps: sv.rps, step: sv.step, useful: 1, perM: sv.usdPerM, perUser: 1/sv.step};
  /* a static batch starts full, reads its prompts, then decodes until its longest answer ends (the 1,000-token limit) */
  const rps = B / (1000*sv.decode + B*sv.prefill), useful = 250/1000;
  return {B, sv, rps, step: sv.decode, useful, perM: sv.usdHour / (rps*250*3600) * 1e6, perUser: 1/sv.decode};
}
export function aiSlots(S){
  const W = 560, rows = S.how==='one' ? 1 : 16, H = rows*12, steps = 1000, x = s=> s/steps*W;
  let r = '';
  for(let i = 0; i < rows; i++){
    const y = i*12;
    if(S.how==='static'){ const L = AI_LENS[i]; r += `<rect class="u" x="0" y="${y}" width="${x(L).toFixed(1)}" height="9" rx="2"/><rect class="e" x="${x(L).toFixed(1)}" y="${y}" width="${(W - x(L)).toFixed(1)}" height="9" rx="2"/>`; }
    else { let s = 0, k = i; while(s < steps){ const L = Math.min(AI_LENS[(k*7) % 16], steps - s); r += `<rect class="u${k % 2 ? ' alt' : ''}" x="${x(s).toFixed(1)}" y="${y}" width="${Math.max(1, x(L) - 1.5).toFixed(1)}" height="9" rx="2"/>`; s += L; k++; } }
  }
  return `<svg class="ai-slots ai-${S.how}" viewBox="0 0 ${W} ${H + 18}" role="img" aria-label="Batch slots over 1,000 decode steps"><g class="sweep">${r}</g><text x="0" y="${H + 14}">step 0</text><text x="${W}" y="${H + 14}" text-anchor="end">step 1,000</text></svg>`;
}

/* ---------- GPU autoscaling: one day, minute by minute ---------- */
export function gsDemand(p){
  return Array.from({length:1440}, (_, t)=>{
    const day = 100 + 400*(1 - Math.cos(2*Math.PI*(t - 480)/1440))/2;                  /* 100/s at 08:00 ... 500/s at 20:00 */
    const up = p==='launch' && t >= 720 && t < 840 ? 600*Math.min(1, (t - 719)/2) : 0;  /* launch: +600/s from 12:00 to 14:00 */
    return day + up;
  });
}
export function gsStart(model, warm){
  const w = AI_MODELS[model].params*2;
  return warm ? [['Start a stopped instance', 60], ['Weights from local disk (5 GB/s)', w/5e9], ['Engine warm-up', 30]]
    : [['Boot a new GPU instance', 240], ['Pull the serving image (10 GB)', 40], ['Weights from object storage (1 GB/s)', w/1e9], ['Engine warm-up', 30]];
}
export function gsRun(S){
  const sv = aiServe(aiSetup(S.model)), c = sv.rps, per = c*.7;
  const d = gsDemand(S.p), peak = Math.max(...d), parts = gsStart(S.model, S.policy==='warm' || S.policy==='sched');
  const delay = parts.reduce((a, x)=> a + x[1], 0)/60, cap = [], pending = [];
  let have = S.policy==='peak' ? Math.ceil(peak/per) : Math.ceil(d[0]/per), lastUp = -99;
  for(let t = 0; t < 1440; t++){
    for(let i = pending.length - 1; i >= 0; i--) if(pending[i][0] <= t){ have += pending[i][1]; pending.splice(i, 1); }
    if(S.policy!=='peak'){
      let want = Math.ceil(d[Math.max(0, t - 1)]/per);                                    /* the metric is a minute old */
      if(S.policy==='sched' && S.p==='launch' && t >= 705 && t < 840) want = Math.max(want, Math.ceil(d[725]/per));   /* 11:45 */
      const coming = pending.reduce((a, x)=> a + x[1], 0);
      if(want > have + coming){ pending.push([t + delay, want - have - coming]); lastUp = t; }
      else if(want < have && !coming && t - lastUp >= 10) have = Math.max(want, 1);       /* scale in after 10 quiet minutes */
    }
    cap.push(have + pending.reduce((a, x)=> a + (x[0] < t + 1 ? (t + 1 - x[0])*x[1] : 0), 0));
  }
  let need = 0, lost = 0, ln = 0, ll = 0, used = 0;
  d.forEach((x, t)=>{ const l = Math.max(0, x - cap[t]*c); need += x; lost += l; used += cap[t]; if(t >= 720 && t < 840){ ln += x; ll += l; } });
  const gpuH = used*sv.tp/60, fixedH = Math.ceil(peak/per)*sv.tp*24;
  return {d, cap, c, sv, per, peak, parts, delay, drop: lost/need, launchDrop: ln ? ll/ln : 0, gpuH, usd: gpuH*sv.G.usd, fixedUsd: fixedH*sv.G.usd, most: Math.max(...cap)};
}

Object.assign(LABS, {
/* ---------- Tokens: the unit of load and cost ---------- */
tokens: {
  intro: 'Change the prompt, the answer and the model, and see what one answer costs in GPU time. The chat answer (1,000 tokens in, 250 out, 8B model) is the yardstick.',
  note: 'Model: one copy of the model (8B on one H100 at $6.88 an hour, or 70B on four), working out how many answers a second it finishes from its memory and bandwidth (aiServe, stated in the System Design module code). Cost of one answer = GPU price a second ÷ answers a second. Reading the prompt (prefill) costs 2 × parameters operations per token; writing each answer token costs one step shared with the rest of the batch. The server reads new prompts in pieces inside those same steps, so once the arithmetic, not the memory read, sets the step time, longer prompts slow every step.',
  init: ()=>({prompt:1000, output:250, model:'8b'}),
  controls: S=> labSeg('prompt','Prompt',[[250,'Short question (250)'],[1000,'Chat (1,000)'],[4000,'With documents (4,000)'],[8000,'Long document (8,000)']],S.prompt)
    + labSeg('output','Answer',[[100,'100 tokens'],[250,'250 tokens'],[1000,'1,000 tokens']],S.output)
    + labSeg('model','Model',[['8b','8B on 1 H100'],['70b','70B on 4 H100s']],S.model),
  model(S){
    const sv = aiServe(Object.assign(aiSetup(S.model), {prompt:S.prompt, output:S.output})), base = aiServe({});
    const each = sv.usdHour/3600/sv.rps, baseEach = base.usdHour/3600/base.rps;
    return {sv, each, ratio: each/baseEach, baseEach};
  },
  view(S, M){
    const sv = M.sv;
    return labSheet([
      ['Prompt read once', `2 × ${labBig(sv.M.params)} × ${labBig(S.prompt)} tokens`, aiFmt.ms(sv.prefill) + ' of GPU'],
      ['Answer written', `${S.output} steps × ${aiFmt.ms(sv.step)}, shared by ${sv.batch}${sv.batch > 1 ? ', new prompts read in pieces inside the steps' : ''}`, aiFmt.ms(sv.gen) + ' to finish'],
      ['One copy finishes', sv.batch > 1 ? `${sv.batch} ÷ (${S.output} × ${aiFmt.ms(sv.step)})` : `1 ÷ (${aiFmt.ms(sv.prefill)} + ${S.output} × ${aiFmt.ms(sv.step)})`, labBig(sv.rps) + ' answers/s'],
      ['One answer costs', `${aiUsd(sv.usdHour)}/h ÷ 3,600 ÷ ${labBig(sv.rps)}`, '$' + M.each.toFixed(5), 'lx-key'],
    ], 'The work in one answer')
      + labBars([['Chat answer, 8B', M.baseEach, Math.max(M.each, M.baseEach), 'ref', '$' + M.baseEach.toFixed(5)], ['This answer', M.each, Math.max(M.each, M.baseEach), M.ratio > 1.5 ? 'bad' : 'good', '$' + M.each.toFixed(5) + ` (${M.ratio.toFixed(1)}×)`]], 'GPU time per answer')
      + labNote(this.note);
  },
  nums: (S, M)=>[['Answers/s per copy', labBig(M.sv.rps)], ['Per answer', '$' + M.each.toFixed(5), M.ratio > 1.5 ? 'bad' : ''], ['Per million answers', aiUsd(M.each*1e6)], ['vs chat answer', M.ratio.toFixed(1) + '×']],
  say(S, M){
    if(M.ratio >= 5) return `Each answer now costs **${M.ratio.toFixed(1)}×** the chat answer. Long prompts are read in full on every request, and they fill GPU memory, so fewer requests share each step.`;
    if(M.ratio <= .5) return `Short in, short out: **${M.ratio.toFixed(2)}×** the chat answer. Every token you do not send or write is GPU time saved.`;
    return `About **$${M.each.toFixed(5)}** an answer: ${labBig(M.sv.rps)} answers a second from one copy. Tokens in and out, not requests, set the bill.`;
  },
  goals: [
    {text:'Make one answer cost at least **5×** the chat answer by changing only the **prompt**.', test:(S,M)=> S.model==='8b' && S.output===250 && M.ratio >= 5, win:'An 8,000-token prompt costs about 7× as much as a 1,000-token one: trimming history and documents is the first cost lever.'},
    {text:'Find a prompt and answer that cost under **half** the chat answer.', test:(S,M)=> S.model==='8b' && M.ratio < .5},
    {text:'Price the plain chat answer on the **70B** model.', test:(S,M)=> S.model==='70b' && S.prompt===1000 && S.output===250, win:'About 9× the 8B model for the same tokens: model size multiplies everything.'},
  ],
},

/* ---------- Streaming answers ---------- */
aistream: {
  intro: 'One answer leaves the GPU a token at a time. Choose whether the app waits for the whole answer or streams it, then add a slow tool call in the middle and see if the connection survives the proxy.',
  note: 'Model: the 8B model on one H100; time per token is one step at the chosen batch, which also reads newly arrived prompts in pieces (aiServe). The network adds 50 ms. People read about 5 tokens (4 words) a second. A proxy or load balancer closes a connection that sends nothing for longer than its idle timeout; with heartbeats the server sends an SSE comment line (": ping") every 15 s while it waits. The tool call pauses generation for 90 s after half the answer.',
  init: ()=>({stream:false, out:250, batch:256, tool:false, timeout:60, beat:false}),
  controls: S=> labSeg('stream','Delivery',[[false,'Wait for the whole answer'],[true,'Stream tokens (SSE)']],S.stream)
    + labSeg('out','Answer length',[[100,'100 tokens'],[250,'250 tokens'],[1000,'1,000 tokens']],S.out)
    + labSeg('batch','Requests sharing the GPU',[[1,'1'],[64,'64'],[256,'256']],S.batch)
    + labSeg('tool','In the middle',[[false,'Nothing'],[true,'A 90 s tool call']],S.tool)
    + labSeg('timeout','Proxy idle timeout',[[60,'60 s (a common default)'],[300,'300 s']],S.timeout)
    + labSeg('beat','Heartbeats',[[false,'Off'],[true,'Every 15 s']],S.beat),
  model: S=> aiStream(S),
  view(S, M){
    /* the reader's screen: tokens appear when they arrive, replayed at a fixed speed-up so the whole answer plays in a few seconds */
    const show = Math.min(S.out, 120), end = Math.max(M.done, M.cut ? M.cutAt : 0) + AI_RTT, k = 5/Math.max(end, .5);
    const tok = i=> !S.stream ? (M.cut ? null : M.done + AI_RTT) : (M.cut && i >= M.seen ? null : M.at(i) + AI_RTT);
    /* when the answer is longer than the screen, each chip stands for out ÷ show tokens */
    const chips = Array.from({length:show}, (_, j)=>{ const t = tok(Math.floor(j*S.out/show)); return t===null ? '' : `<i style="animation-delay:${(t*k).toFixed(2)}s"></i>`; }).join('');
    const bad = M.cut ? `<b class="ai-cut" style="animation-delay:${(M.cutAt*k).toFixed(2)}s">Connection closed by the proxy after ${M.cutAt >= 100 ? Math.round(M.cutAt) : M.cutAt.toFixed(1)} s</b>` : '';
    return `<div class="lx-h">What the reader sees (replayed ${k < 1 ? (1/k).toFixed(0) + '× faster' : 'in real time'}${S.out > show ? `, one chip per ${(S.out/show).toFixed(1).replace(/\.0$/, '')} tokens` : ''})</div>`
      + `<div class="ai-screen${S.stream ? ' on' : ''}" data-k="${S.stream}-${S.out}-${S.batch}-${S.tool}-${S.timeout}-${S.beat}">${chips}${bad}</div>`
      + labBars([['First words', isFinite(M.first) ? M.first : 0, Math.max(1, M.done + AI_RTT), isFinite(M.first) && M.first < 1 ? 'good' : 'bad', isFinite(M.first) ? aiFmt.ms(M.first) : 'never'],
        ['Whole answer written', M.cut ? 0 : M.done, Math.max(1, M.done + AI_RTT), M.cut ? 'bad' : 'ref', M.cut ? 'never: cut off' : aiFmt.ms(M.done)],
        ['Tokens a second per user', M.perUser, 200, M.perUser > 2*AI_READ ? 'good' : 'bad', Math.round(M.perUser) + ' (reading: 5)']], 'Timing')
      + labNote(this.note);
  },
  nums: (S, M)=>[['First words', isFinite(M.first) ? aiFmt.ms(M.first) : 'never', isFinite(M.first) && M.first < 1 ? 'good' : 'bad'], ['Per token', aiFmt.ms(M.sv.step)], ['Answer', M.cut ? 'cut off' : 'complete', M.cut ? 'bad' : 'good']],
  say(S, M){
    if(M.cut) return S.stream ? `The tool call left the connection silent for 90 s and the proxy closed it at ${Math.round(M.cutAt)} s: the reader keeps half an answer and an error. Send heartbeats, or raise the timeout on every hop.` : `Nothing is sent until the answer is complete, so the proxy closes the silent connection after ${S.timeout} s.`;
    if(!S.stream) return `The reader stares at a spinner for **${aiFmt.ms(M.first)}**, then everything appears at once. The GPU work is the same either way.`;
    return `First words after **${aiFmt.ms(M.first)}**, then ${Math.round(M.perUser)} tokens a second: faster than anyone reads. The whole answer still takes ${aiFmt.ms(M.done)}.`;
  },
  goals: [
    {text:'Wait for a whole **1,000**-token answer and see how long the spinner lasts.', test:(S,M)=> !S.stream && S.out===1000 && M.first > 15},
    {text:'Stream it: first words in under **0.2 s** while **256** requests share the GPU.', test:(S,M)=> S.stream && S.batch===256 && M.first < .2, win:'Streaming does not make the GPU faster; it shows the work as it happens.'},
    {text:'Survive a **90 s** tool call behind a **60 s** idle timeout, without changing the timeout.', test:(S,M)=> S.stream && S.tool && S.timeout===60 && !M.cut, win:'Heartbeats keep every hop from treating a thinking model as a dead connection.'},
  ],
},

/* ---------- Estimating AI capacity ---------- */
aicap: {
  intro: 'Size a GPU fleet from the product numbers: daily users, messages each, prompt and answer sizes, the model, and how busy you let each server run.',
  note: 'Model: requests a second = daily users × messages ÷ 86,400; the evening peak is 3 × the average (stated assumption). One copy\'s answers a second come from aiServe for these token sizes. Copies = peak ÷ (answers a second per copy × target busy), rounded up; GPUs = copies × GPUs per copy. Monthly bill = GPUs × $6.88 × 730 hours, as if the peak fleet ran all month (autoscaling lowers this; see GPU autoscaling).',
  init: ()=>({dau:1e6, per:8, size:'chat', model:'8b', util:.8}),
  controls: S=> labSeg('dau','Daily users',[[1e5,'100k'],[1e6,'1 million'],[2e6,'2 million'],[1e7,'10 million']],S.dau)
    + labSeg('per','Messages per user a day',[[2,'2'],[8,'8'],[20,'20']],S.per)
    + labSeg('size','Tokens in and out',[['short','500 in, 150 out'],['chat','1,500 in, 300 out'],['docs','6,000 in, 400 out']],S.size)
    + labSeg('model','Model',[['8b','8B on 1 H100'],['70b','70B on 4 H100s']],S.model)
    + labSeg('util','Run servers at',[[.6,'60% busy'],[.8,'80% busy'],[1,'100% busy']],S.util),
  model(S){
    const z = {short:[500, 150], chat:[1500, 300], docs:[6000, 400]}[S.size];
    const sv = aiServe(Object.assign(aiSetup(S.model), {prompt:z[0], output:z[1]}));
    const avg = S.dau*S.per/86400, peak = 3*avg, copies = Math.ceil(peak/(sv.rps*S.util)), gpus = copies*sv.tp;
    const month = gpus*sv.G.usd*730;
    return {z, sv, avg, peak, copies, gpus, month, perUser: month/S.dau, inTok: peak*z[0], outTok: peak*z[1]};
  },
  view(S, M){
    return labSheet([
      ['Requests a day', `${labBig(S.dau)} × ${S.per}`, labBig(S.dau*S.per)],
      ['Average', `÷ 86,400 s`, labBig(M.avg) + '/s'],
      ['Evening peak', `× 3`, labBig(M.peak) + '/s'],
      ['Tokens at the peak', `× ${M.z[0].toLocaleString('en')} in, ${M.z[1]} out`, `${aiFmt.n(M.inTok)} in, ${aiFmt.n(M.outTok)} out /s`],
      ['One copy finishes', M.sv.tp > 1 ? `${M.sv.tp} H100s, batch ${M.sv.batch}` : `1 H100, batch ${M.sv.batch}`, labBig(M.sv.rps) + ' answers/s'],
      ['Copies', `${labBig(M.peak)} ÷ (${labBig(M.sv.rps)} × ${Math.round(S.util*100)}%)`, labBig(M.copies)],
      ['GPUs and bill', `${labBig(M.gpus)} × $6.88 × 730 h`, aiUsd(M.month) + '/month', 'lx-key'],
    ], 'The estimate, step by step')
      + labBars([['GPU cost per user a month', M.perUser, Math.max(.5, M.perUser), M.perUser > .1 ? 'bad' : 'good', '$' + M.perUser.toFixed(3)]])
      + labNote(this.note);
  },
  nums: (S, M)=>[['Peak', labBig(M.peak) + '/s'], ['GPUs', labBig(M.gpus)], ['Per month', aiUsd(M.month)], ['Per user', '$' + M.perUser.toFixed(3), M.perUser > .1 ? 'bad' : 'good']],
  say(S, M){
    if(S.util===1) return `At 100% busy every burst queues and one failed server overloads the rest. Plan for about 80%.`;
    return `**${labBig(M.peak)}** requests a second at the peak need **${labBig(M.gpus)}** GPUs: about **${aiUsd(M.month)}** a month, **$${M.perUser.toFixed(3)}** per user.`;
  },
  goals: [
    {text:'Size the writing assistant: **2 million** users, **8** messages each, 1,500 in and 300 out, the 8B model at **80%** busy.', test:S=> S.dau===2e6 && S.per===8 && S.size==='chat' && S.model==='8b' && S.util===.8, win:'About 41 GPUs and $206,000 a month for the peak fleet.'},
    {text:'Keep **2 million** users and **8** messages, but bring GPU cost under **$0.05** per user a month (still at 80% busy or less).', test:(S,M)=> S.dau===2e6 && S.per===8 && S.util <= .8 && M.perUser < .05, win:'Shorter prompts and answers cut the fleet to a third: tokens, not users, set the bill.'},
    {text:'Find a product that would need more than **1,000** GPUs.', test:(S,M)=> M.gpus > 1000},
  ],
},

/* ---------- What fits on a GPU ---------- */
gpumem: {
  intro: 'Load a model onto GPUs and see what is left for the KV cache, how many requests fit at once, and what that does to answers a second.',
  note: 'Model: usable memory is 90% of the GPUs\' memory. Weights = parameters × bits ÷ 8. KV cache per token = 2 × layers × KV heads × head size × 2 bytes (Llama 3 shapes: 131 KB for 8B, 328 KB for 70B); a request keeps its prompt and, on average, half its 250-token answer. Requests at once = free memory ÷ one request\'s cache, at most 256. Answers a second and cost from aiServe.',
  init: ()=>({gpu:'h100', model:'8b', bits:16, tp:1, prompt:1000}),
  controls: S=> labSeg('gpu','GPU',[['h100','H100 (80 GB)'],['l4','L4 (24 GB)']],S.gpu)
    + labSeg('model','Model',[['8b','8B'],['70b','70B']],S.model)
    + labSeg('bits','Weights stored in',[[16,'16 bits'],[8,'8 bits'],[4,'4 bits']],S.bits)
    + labSeg('tp','GPUs per copy',[[1,'1'],[2,'2'],[4,'4'],[8,'8']],S.tp)
    + labSeg('prompt','Prompt',[[1000,'1,000 tokens'],[8000,'8,000 tokens'],[32000,'32,000 tokens']],S.prompt),
  model: S=> aiServe({gpu:S.gpu, model:S.model, bits:S.bits, tp:S.tp, prompt:S.prompt, output:250}),
  view(S, M){
    return aiMemBar(M)
      + labSheet([
        ['Weights', `${labBig(M.M.params)} × ${S.bits/8} bytes`, aiFmt.gb(M.weights), M.fits ? '' : 'lx-warn'],
        ['Usable memory', `${S.tp} × ${aiFmt.gb(M.G.mem)} × 90%`, aiFmt.gb(M.mem)],
        ['One request\'s cache', `${labBig(S.prompt + 125)} tokens × ${Math.round(M.kvTok/1000)} KB`, aiFmt.mb(M.kvSeq)],
        ['Requests at once', M.fits ? `${aiFmt.gb(M.kvFree)} ÷ ${aiFmt.mb(M.kvSeq)}` : 'weights do not fit', M.fits ? String(M.batch) + (M.memBatch > 256 ? ' (limit 256)' : '') : '0', 'lx-key'],
      ])
      + labNote(this.note);
  },
  nums: (S, M)=>[['Requests at once', M.fits ? String(M.batch) : 'does not fit', M.fits ? (M.batch < 32 ? 'bad' : 'good') : 'bad'], ['Answers/s per copy', M.fits ? labBig(M.rps) : '0'], ['Per 1M output tokens', M.fits && M.batch ? aiUsd(M.usdPerM) : '—']],
  say(S, M){
    if(!M.fits) return `**${aiFmt.gb(M.weights)}** of weights cannot fit in **${aiFmt.gb(M.mem)}** of usable memory. Add GPUs per copy, or store the weights in fewer bits.`;
    if(M.batch < 16) return `It fits, but only **${M.batch}** requests have room for their cache. Each step reads all the weights for a handful of tokens: expensive answers.`;
    return `${aiFmt.gb(M.kvFree)} left for the cache: **${M.batch}** requests at once, about ${labBig(M.rps)} answers a second per copy.`;
  },
  goals: [
    {text:'Try to load the **70B** model in **16 bits** on **one** H100.', test:(S,M)=> S.model==='70b' && S.bits===16 && S.gpu==='h100' && S.tp===1 && !M.fits},
    {text:'Run the 70B model in **16 bits** with room for at least **100** requests at once.', test:(S,M)=> S.model==='70b' && S.bits===16 && M.batch >= 100, win:'Four H100s: 141 GB of weights and plenty of cache. Two would fit the weights but only 7 requests.'},
    {text:'Give the 8B model **8,000**-token prompts on one H100 and watch the batch fall below **60**.', test:(S,M)=> S.model==='8b' && S.gpu==='h100' && S.tp===1 && S.bits===16 && S.prompt===8000 && M.batch < 60},
    {text:'Fit the 8B model on one **L4** with room for at least **80** chat requests.', test:(S,M)=> S.model==='8b' && S.gpu==='l4' && S.tp===1 && S.prompt===1000 && M.batch >= 80, win:'Fewer bits per weight leave more of the small GPU for the cache.'},
  ],
},

/* ---------- Batching on GPU servers ---------- */
batching: {
  intro: 'One H100 serves an 8B model. Choose how requests share it: one at a time, static batches that wait for their slowest answer, or continuous batching that refills every free slot before each step.',
  note: 'Model: aiServe for the 8B model on one H100, 1,000 tokens in and 250 out on average. A step reads the weights and every running request\'s cache once, so it grows slowly with the batch, until the arithmetic for the batch\'s tokens and the new prompts read inside the step takes longer than that read. Static batches start full and end with their longest answer; answers range from 50 tokens to the 1,000-token limit, so a batch runs 1,000 steps for 250 useful ones per slot. Continuous batching admits a waiting request into any free slot before each step. The picture shows 16 of the slots.',
  init: ()=>({how:'one', cap:32}),
  controls: S=> labSeg('how','Scheduling',[['one','One request at a time'],['static','Static batches'],['cont','Continuous batching']],S.how)
    + (S.how==='one' ? '' : labSeg('cap','Batch size',[[8,'8'],[32,'32'],[64,'64'],[128,'128'],[256,'256']],S.cap)),
  model: S=> aiBatch(S),
  view(S, M){
    return `<div class="lx-h">Slots over 1,000 decode steps: coloured = writing a token, grey = empty</div>` + aiSlots(S)
      + labBars([['Step time', M.step, .045, 'ref', aiFmt.ms(M.step)], ['Answers a second', M.rps, 25, M.rps > 10 ? 'good' : 'bad', labBig(M.rps)], ['Slot-steps doing work', M.useful, 1, M.useful < .5 ? 'bad' : 'good', labPct(M.useful*100)]])
      + labNote(this.note);
  },
  nums: (S, M)=>[['Answers/s', labBig(M.rps)], ['Tokens/s per user', String(Math.round(M.perUser)), M.perUser >= 100 ? 'good' : ''], ['Per 1M output tokens', aiUsd(M.perM), M.perM > 2 ? 'bad' : 'good']],
  say(S, M){
    if(S.how==='one') return `Each step reads all 16 GB of weights to write **one** token. The user gets ${Math.round(M.perUser)} tokens a second, and the GPU costs **${aiUsd(M.perM)}** per million tokens.`;
    if(S.how==='static') return `Short answers finish early, but their slots stay empty until the longest one ends: only **${labPct(M.useful*100)}** of slot-steps do work, and new requests wait outside.`;
    if(!M.sv.memBound) return `${M.B} requests: the arithmetic in each step (their tokens, plus new prompts read in pieces) now takes longer than reading memory, so more requests add no answers (**${labBig(M.rps)}** a second). They only slow each user to ${Math.round(M.perUser)} tokens a second.`;
    return `${M.B} requests share every weight read: **${labBig(M.rps)}** answers a second at **${aiUsd(M.perM)}** per million tokens, ${Math.round(M.perUser)} tokens a second for each user.`;
  },
  goals: [
    {text:'Run **one request at a time** and see the cost per million tokens.', test:(S,M)=> S.how==='one' && M.perM > 10},
    {text:'Run **static batches of 32** and see how much of each batch sits empty.', test:(S,M)=> S.how==='static' && S.cap===32, win:'Three quarters of the slot-steps wait for the slowest answer.'},
    {text:'Reach about **24** answers a second.', test:(S,M)=> M.rps >= 24},
    {text:'Keep those **24** answers a second while every user still gets at least **90** tokens a second.', test:(S,M)=> M.perUser >= 90 && M.rps >= 24, win:'Batch 64: past about 64 requests the GPU\'s arithmetic is full, so a bigger batch only slows each user.'},
  ],
},

/* ---------- Paged KV cache and prefix reuse ---------- */
kvpage: {
  intro: 'Choose how the server hands out KV cache memory, and whether every request shares the same 500-token system prompt, then count how many requests fit.',
  note: 'Model: the 8B model, 1,000 tokens in and 250 out. Reserving keeps room for the whole 4,096-token window per request (537 MB). Paged blocks keep only the tokens a request really has: its prompt and, on average, half its answer (147 MB). With prefix caching the shared 500 tokens are stored once for everyone and not read again, so each request keeps and prefills only its own tokens. Answers a second and cost from aiServe.',
  init: ()=>({gpu:'l4', cache:'reserve', shared:0}),
  controls: S=> labSeg('gpu','GPU',[['l4','L4 (24 GB)'],['h100','H100 (80 GB)']],S.gpu)
    + labSeg('cache','KV cache',[['reserve','Reserve 4,096 tokens each'],['paged','Paged blocks']],S.cache)
    + labSeg('shared','Shared system prompt',[[0,'Not reused'],[500,'500 tokens, cached once']],S.shared),
  model(S){
    const paged = S.cache==='paged', sv = aiServe({gpu:S.gpu, paged, shared:S.shared});
    return {sv, paged, reserved: paged ? 0 : sv.batch*sv.kvSeq, prefixUsed: paged && S.shared > 0};
  },
  view(S, M){
    const sv = M.sv, real = sv.batch * aiKvPerToken(sv.M) * (1000 + 125);
    /* with reserving, the bar shows what the requests really use and the empty rest of their reservations */
    const bar = M.paged ? aiMemBar(sv) : aiMemBar(Object.assign({}, sv, {kvUsed: real}), M.reserved);
    return bar + labSheet([
      ['Per request', M.paged ? `${(1000 - S.shared + 125).toLocaleString('en')} own tokens × 131 KB` : '4,096 tokens × 131 KB', aiFmt.mb(sv.kvSeq)],
      ['Requests at once', `${aiFmt.gb(sv.kvFree)} ÷ ${aiFmt.mb(sv.kvSeq)}`, String(sv.batch) + (sv.memBatch > 256 ? ' (limit 256)' : ''), 'lx-key'],
      ['Prompt read per request', M.prefixUsed ? '500 shared tokens skipped' : 'whole prompt', aiFmt.ms(sv.prefill)],
    ])
      + (!M.paged && S.shared ? labNote('A reserved cache cannot share blocks between requests, so the shared prompt is stored and read again for each one.') : '')
      + labNote(this.note);
  },
  nums: (S, M)=>[['Requests at once', String(M.sv.batch), M.sv.batch < 32 ? 'bad' : 'good'], ['Answers/s', labBig(M.sv.rps)], ['Per 1M output tokens', aiUsd(M.sv.usdPerM)]],
  say(S, M){
    if(!M.paged) return `Each request holds **537 MB** but uses about 147 MB: most of the memory is reserved and empty, so only **${M.sv.batch}** requests fit.`;
    if(M.prefixUsed) return `The shared 500 tokens live once in memory and are not read again: **${M.sv.batch}** requests at once and **${labBig(M.sv.rps)}** answers a second.`;
    return `Blocks are handed out as tokens are written: **${M.sv.batch}** requests fit instead of ${aiServe({gpu:S.gpu, paged:false}).batch}.`;
  },
  goals: [
    {text:'On the **L4**, reserve whole windows and count the requests that fit.', test:(S,M)=> S.gpu==='l4' && !M.paged && M.sv.batch===10},
    {text:'Fit more than **60** requests on the **L4**.', test:(S,M)=> S.gpu==='l4' && M.sv.batch > 60, win:'Paged blocks plus a cached shared prefix: more than six times as many requests on the same GPU.'},
    {text:'On an **H100**, serve more than **30** answers a second.', test:(S,M)=> S.gpu==='h100' && M.sv.rps > 30},
  ],
},

/* ---------- Quantization ---------- */
quant: {
  intro: 'Store the weights in 16, 8 or 4 bits and see what changes: memory, requests at once, answers a second and cost per million tokens. Quality is not modelled here; it must be measured on your own tasks.',
  note: 'Model: weight-only quantization. Weights take bits ÷ 8 bytes per parameter; the KV cache stays 16-bit and the arithmetic runs at 16-bit speed, so only memory and the bytes read per step shrink (aiServe). Change = cost per million output tokens against the same set-up in 16 bits on four GPUs for 70B, one GPU otherwise. Quality loss depends on the model and the task and is not shown: no number here could be honest without your own evaluation set.',
  init: ()=>({setup:'l4', bits:16, tp:4}),
  controls: S=> labSeg('setup','Set-up',[['l4','8B on one L4'],['h100','8B on one H100'],['big','70B on H100s']],S.setup)
    + labSeg('bits','Weights stored in',[[16,'16 bits'],[8,'8 bits'],[4,'4 bits']],S.bits)
    + (S.setup==='big' ? labSeg('tp','GPUs per copy',[[1,'1'],[2,'2'],[4,'4']],S.tp) : ''),
  model(S){
    const o = S.setup==='big' ? {model:'70b', tp:S.tp} : {gpu:S.setup, model:'8b'};
    const sv = aiServe(Object.assign({bits:S.bits}, o)), base = aiServe(S.setup==='big' ? {model:'70b', tp:4} : {gpu:S.setup, model:'8b'});
    return {sv, base, change: sv.fits && sv.batch ? sv.usdPerM/base.usdPerM - 1 : NaN};
  },
  view(S, M){
    const sv = M.sv, ok = sv.fits && sv.batch > 0;
    return aiMemBar(sv)
      + labBars([['16-bit baseline', M.base.usdPerM, Math.max(M.base.usdPerM, ok ? sv.usdPerM : 0), 'ref', aiUsd(M.base.usdPerM) + ' per 1M'],
        ['This set-up', ok ? sv.usdPerM : 0, Math.max(M.base.usdPerM, ok ? sv.usdPerM : 0), !ok || M.change > 0 ? 'bad' : 'good', ok ? `${aiUsd(sv.usdPerM)} per 1M (${M.change > 0 ? '+' : ''}${Math.round(M.change*100)}%)` : 'does not run']], 'GPU cost per million output tokens')
      + labNote(this.note);
  },
  nums: (S, M)=>[['Weights', aiFmt.gb(M.sv.weights)], ['Requests at once', M.sv.fits ? String(M.sv.batch) : 'does not fit', M.sv.fits && M.sv.batch >= 32 ? 'good' : 'bad'], ['Answers/s per copy', labBig(M.sv.rps)], ['Cost change', isNaN(M.change) ? '—' : (M.change > 0 ? '+' : '') + Math.round(M.change*100) + '%', M.change < 0 ? 'good' : '']],
  say(S, M){
    const sv = M.sv;
    if(!sv.fits || !sv.batch) return `**${aiFmt.gb(sv.weights)}** of weights leave no room in ${aiFmt.gb(sv.mem)}. Fewer bits, or more GPUs per copy.`;
    if(S.bits===16) return `The 16-bit starting point: ${sv.batch} requests at once, ${aiUsd(sv.usdPerM)} per million tokens.`;
    if(M.change > -.1) return `${Math.round(-M.change*100) < 1 ? '**No** cheaper' : `Only **${Math.round(-M.change*100)}%** cheaper`}: memory was not what limited this set-up${sv.memBound ? '' : ' (the arithmetic was)'}, so smaller weights save little. Is it worth the quality risk?`;
    return `**${Math.round(-M.change*100)}%** cheaper per token: the smaller weights free memory for **${sv.batch}** requests at once and read fewer bytes per step. Now check quality on your own tasks.`;
  },
  goals: [
    {text:'Cut the **L4**\'s cost per million tokens by more than **35%**.', test:(S,M)=> S.setup==='l4' && M.change < -.35, win:'Memory limited the small GPU, so smaller weights mean a much bigger batch.'},
    {text:'On the **H100**, see that 4-bit weights save almost **nothing**.', test:(S,M)=> S.setup==='h100' && S.bits===4 && M.change > -.1},
    {text:'Run the **70B** model on **one** GPU with room for at least **50** requests.', test:(S,M)=> S.setup==='big' && S.tp===1 && M.sv.batch >= 50, win:'4-bit weights: 35 GB on one H100, with about 37 GB left for the cache.'},
  ],
},

/* ---------- GPU autoscaling and cold starts ---------- */
gpuscale: {
  intro: 'One day of chat traffic, minute by minute, with an optional product launch at noon. Choose the model and the scaling policy, and see what is dropped and what the GPUs cost.',
  note: 'Model: demand rises from 100 requests a second at 08:00 to 500 at 20:00 and back; the launch adds 600 a second from 12:00 to 14:00, reached in two minutes. One copy answers the number aiServe gives (8B on one H100 about 25 a second; 70B on four about 11). The autoscaler targets 70% busy using a metric one minute old, starts servers that arrive after the cold start, and removes servers after 10 minutes without scaling out. Cold start times are stated assumptions typical of cloud GPU instances. Warm pool instances are stopped, so they pay only for their disks (left out here). The scheduled action raises the minimum to the launch\'s need at 11:45. A request above ready capacity is dropped. Cost = GPU-hours × $6.88.',
  init: ()=>({p:'launch', model:'8b', policy:'peak'}),
  controls: S=> labSeg('p','Traffic',[['daily','An ordinary day'],['launch','Launch at noon']],S.p)
    + labSeg('model','Model',[['8b','8B on 1 H100'],['70b','70B on 4 H100s']],S.model)
    + labSeg('policy','Scaling',[['peak','Fixed, sized for the peak'],['target','Target tracking (70% busy)'],['warm','Target tracking + warm pool'],['sched','Warm pool + scheduled scale-up at 11:45']],S.policy),
  model: S=> gsRun(S),
  view(S, M){
    /* the launch window, 10:00 to 16:00, minute by minute: demand (solid) against ready capacity (dashed) */
    const a = 600, b = 960, W = 560, H = 130, mx = Math.max(...M.d.slice(a, b), ...M.cap.slice(a, b).map(c=> c*M.c))*1.08;
    const x = t=> (t - a)/(b - a)*W, y = v=> H - v/mx*H, line = arr=> arr.slice(a, b).map((v, i)=> `${i ? 'L' : 'M'}${x(a + i).toFixed(1)},${y(v).toFixed(1)}`).join('');
    const lost = M.d.slice(a, b).map((v, i)=> [v, M.cap[a + i]*M.c, a + i]).filter(([v, c])=> v > c).map(([v, c, t])=> `<rect class="lost" x="${x(t).toFixed(1)}" y="${y(v).toFixed(1)}" width="${(W/(b - a) + .4).toFixed(1)}" height="${Math.max(.5, y(c) - y(v)).toFixed(1)}"/>`).join('');
    const svg = `<svg class="lx-curve ai-day" viewBox="-6 -8 ${W + 12} ${H + 30}" role="img" aria-label="Demand and ready capacity from 10:00 to 16:00"><path class="ax" d="M0,${H}H${W}"/>${lost}<path class="dem" d="${line(M.d)}"/><path class="cap" d="${line(M.cap.map(c=> c*M.c))}"/><text x="0" y="${H + 16}">10:00</text><text x="${x(720) - 16}" y="${H + 16}">12:00</text><text x="${x(840) - 16}" y="${H + 16}">14:00</text><text x="${W - 34}" y="${H + 16}">16:00</text></svg>`;
    return `<div class="lx-h">Requests a second (solid) and what the ready servers can answer (dashed); red is dropped</div>` + svg
      + labBars(M.parts.map(([n, s])=> [n, s, 300, 'ref', aiFmt.ms(s)]), `A new server is ready after ${aiFmt.ms(M.delay*60)}`)
      + labBars([['Dropped during the launch', M.launchDrop, .05, M.launchDrop > .01 ? 'bad' : 'good', S.p==='launch' ? labPct(M.launchDrop*100) : 'no launch'],
        ['GPU cost for the day', M.usd, M.fixedUsd, 'ref', aiUsd(M.usd)], ['Fixed fleet sized for the peak', M.fixedUsd, M.fixedUsd, 'mute', aiUsd(M.fixedUsd)]], 'The day')
      + labNote(this.note);
  },
  nums: (S, M)=>[['Cold start', aiFmt.ms(M.delay*60)], ['Dropped (launch)', S.p==='launch' ? labPct(M.launchDrop*100) : '—', M.launchDrop > .01 ? 'bad' : 'good'], ['Most GPUs', labBig(M.most*M.sv.tp)], ['GPU cost', aiUsd(M.usd)]],
  say(S, M){
    if(S.policy==='peak') return `Nothing dropped, but the peak fleet runs all day: **${aiUsd(M.usd)}** of GPU time.`;
    if(S.p!=='launch') return `An ordinary day rises slowly enough for any policy: **${aiUsd(M.usd)}** instead of ${aiUsd(M.fixedUsd)} for a fixed fleet.`;
    if(M.launchDrop > .01) return `New servers take **${aiFmt.ms(M.delay*60)}** to arrive, so **${labPct(M.launchDrop*100)}** of launch traffic is dropped while they start${S.policy==='warm' ? '. The warm pool shortened the gap, but the launch still came first' : ''}.`;
    return `The fleet was ready before the launch: **${labPct(M.launchDrop*100)}** dropped for **${aiUsd(M.usd)}**, ${Math.round(M.usd/M.fixedUsd*100)}% of the fixed fleet's cost.`;
  },
  goals: [
    {text:'Meet the **launch** with plain target tracking and see what the cold start drops.', test:(S,M)=> S.p==='launch' && S.policy==='target' && M.launchDrop > .02},
    {text:'Get through the launch with under **1%** dropped, paying under **half** of the fixed fleet.', test:(S,M)=> S.p==='launch' && M.launchDrop < .01 && M.usd < M.fixedUsd/2, win:'Scheduled scaling for the known event, a warm pool for the unknown ones.'},
    {text:'Do the same with the **70B** model.', test:(S,M)=> S.p==='launch' && S.model==='70b' && M.launchDrop < .01 && M.usd < M.fixedUsd/2},
  ],
},
});
