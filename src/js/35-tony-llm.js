/* 35-tony-llm.js: the language model behind Tony's explanations.

   Tony's default model runs on the learner's own device, in the browser, with WebLLM (assets/vendor, Apache-2.0)
   on WebGPU. Nothing is sent to a server and there is no per-question cost to anyone. The weights are open-weight
   models with a commercial licence (Apache-2.0), downloaded once from Hugging Face into the browser's cache when
   the learner turns Tony's model on; the download size shown is read from the model's own manifest, not typed in.
   The model runs in a worker (assets/tony/llm-worker.mjs) so the page stays responsive.

   Two other ways to reach a model exist and are off by default:
     - a learner's own Anthropic API key (the old Coach path, kept as an option under Tony's settings), and
     - a hosted Learners Room endpoint, which does not exist: hosting costs money and needs the owner's approval.
   When no model is available Tony still answers from the knowledge base and says plainly that it did not write
   an explanation. It never pretends a model ran. */

const TL_VENDOR = 'assets/vendor/web-llm-0.2.89.mjs', TL_WORKER = 'assets/tony/llm-worker.mjs';
const TL_PREF = 'lr.tony.model', TL_ENGINE = 'lr.tony.engine', TL_STATS = 'lr.tony.stats';
/* the candidates. f16 builds need the GPU's shader-f16 feature; f32 builds work without it and need more memory.
   vram is WebLLM's own estimate (MB) for a 4,096-token context; the evaluation in docs/tony/ chose the default. */
const TL_MODELS = [
  {key:'qwen35-4b', name:'Qwen3.5 4B', f16:'Qwen3.5-4B-q4f16_1-MLC', f32:'Qwen3.5-4B-q4f32_1-MLC', vram:3868, vram32:4400, licence:'Apache-2.0', by:'Alibaba Qwen team',
    note:'The strongest explanations and interviews. Needs a recent laptop or desktop with about 4 GB of graphics memory free.'},
  {key:'qwen35-2b', name:'Qwen3.5 2B', f16:'Qwen3.5-2B-q4f16_1-MLC', f32:'Qwen3.5-2B-q4f32_1-MLC', vram:2245, vram32:2700, licence:'Apache-2.0', by:'Alibaba Qwen team',
    note:'Quicker and about half the download. Good for most laptops.'},
  {key:'qwen35-08b', name:'Qwen3.5 0.8B', f16:'Qwen3.5-0.8B-q4f16_1-MLC', f32:'Qwen3.5-0.8B-q4f32_1-MLC', vram:1629, vram32:1900, licence:'Apache-2.0', by:'Alibaba Qwen team',
    note:'The smallest. Fine for short explanations; weaker at code review and interviews.'},
];
const tlm = {cap:null, engine:null, loading:null, loaded:'', progress:null, sizes:{}, lastStats:null, busy:false};

/* what this browser can do. Never throws. */
async function tlCapability(){
  if(tlm.cap) return tlm.cap;
  const c = {gpu:false, f16:false, maxBuf:0, mem:navigator.deviceMemory || 0, reason:''};
  try{
    if(!window.isSecureContext) c.reason = 'This page is not on a secure (https) address, so the browser hides WebGPU.';
    else if(!('gpu' in navigator)) c.reason = 'This browser does not offer WebGPU. Chrome or Edge 113+, Safari 26+ or Firefox 141+ on Windows do.';
    else {
      const a = await navigator.gpu.requestAdapter();
      if(!a) c.reason = 'This browser has WebGPU but found no usable graphics adapter on this device.';
      else { c.gpu = true; c.f16 = a.features.has('shader-f16'); c.maxBuf = a.limits.maxBufferSize; c.vendor = a.info ? a.info.vendor : ''; }
    }
  }catch(e){ c.reason = 'WebGPU could not start: ' + (e && e.message || e); }
  return tlm.cap = c;
}
const tlModel = key=> TL_MODELS.find(m=> m.key===key) || null;
const tlId = (m, cap)=> cap && cap.gpu && !cap.f16 ? m.f32 : m.f16;
/* the model to suggest on this device: the eval's pick where it fits, else a smaller one */
function tlSuggest(cap){
  if(!cap || !cap.gpu) return null;
  const mem = cap.mem || 8;
  if(mem >= 16) return tlModel('qwen35-4b');
  if(mem >= 8) return tlModel('qwen35-2b');
  return tlModel('qwen35-08b');
}
const tlPref = ()=> tlModel(store.get(TL_PREF) || '') ;
/* which engine answers: 'local' (on-device model chosen), 'claude' (the learner's own key, only if they picked it) */
function tlEngine(){
  const e = store.get(TL_ENGINE) || '';
  if(e==='claude' && cxKey()) return 'claude';
  if(tlPref()) return 'local';
  return '';
}

let tlMod = null;
function tlLib(){
  if(!tlMod) tlMod = import(new URL(TL_VENDOR, location.href).href).catch(e=>{ tlMod = null; throw new Error('Tony could not load its model runtime (' + (e && e.message || e) + '). Check your connection and reload.'); });
  return tlMod;
}
/* the real download size, from the model's manifest on Hugging Face (records list every weight shard's bytes) */
async function tlSize(m){
  const cap = await tlCapability(), id = tlId(m, cap);
  if(tlm.sizes[id]) return tlm.sizes[id];
  const W = await tlLib(), rec = W.prebuiltAppConfig.model_list.find(x=> x.model_id===id);
  if(!rec) throw new Error('WebLLM does not list ' + id);
  const base = rec.model.replace(/\/$/, '') + '/resolve/main/';
  for(const f of ['tensor-cache.json', 'ndarray-cache.json']){
    try{
      const r = await fetch(base + f); if(!r.ok) continue;
      const j = await r.json(), n = (j.records || []).reduce((a, s)=> a + (s.nbytes || 0), 0);
      if(n) return tlm.sizes[id] = n;
    }catch(e){}
  }
  throw new Error('Could not read the size of ' + m.name + ' from Hugging Face.');
}
const tlGB = n=> n >= 1e9 ? (n/1e9).toFixed(1) + ' GB' : Math.round(n/1e6) + ' MB';
async function tlCached(m){
  try{ const cap = await tlCapability(), W = await tlLib(); return await W.hasModelInCache(tlId(m, cap)); }catch(e){ return false; }
}
async function tlDelete(m){
  const cap = await tlCapability(), W = await tlLib(), id = tlId(m, cap);
  if(tlm.loaded===id){ try{ await tlm.engine.unload(); }catch(e){} tlm.engine = null; tlm.loaded = ''; }
  await W.deleteModelAllInfoInCache(id);
}
/* load (downloading the first time). onProgress({text, progress 0..1}) */
async function tlLoad(m, onProgress){
  const cap = await tlCapability();
  if(!cap.gpu) throw new Error(cap.reason || 'WebGPU is not available here.');
  const id = tlId(m, cap);
  if(tlm.loaded===id && tlm.engine) return tlm.engine;
  if(tlm.loading && tlm.loading.id===id) return tlm.loading.p;
  const p = (async()=>{
    const W = await tlLib();
    if(tlm.engine){ try{ await tlm.engine.unload(); }catch(e){} }
    const worker = new Worker(new URL(TL_WORKER, location.href), {type:'module'});
    const t0 = performance.now();
    const eng = await W.CreateWebWorkerMLCEngine(worker, id, {initProgressCallback: r=>{ tlm.progress = r; if(onProgress) onProgress(r); }});
    tlm.engine = eng; tlm.loaded = id; tlm.loadMs = Math.round(performance.now() - t0);
    return eng;
  })();
  tlm.loading = {id, p};
  try{ return await p; }
  catch(e){ tlm.engine = null; tlm.loaded = ''; throw tlNiceErr(e); }
  finally{ if(tlm.loading && tlm.loading.p===p) tlm.loading = null; }
}
function tlNiceErr(e){
  const m = String(e && e.message || e);
  if(/QuotaExceeded|quota/i.test(m)) return new Error('The browser ran out of storage space for the model. Free some space or pick a smaller model in Tony\'s settings.');
  if(/device.*lost|OutOfMemory|out of memory|allocate/i.test(m)) return new Error('The graphics card ran out of memory for this model. Close other heavy tabs or pick a smaller model in Tony\'s settings.');
  if(/Failed to fetch|NetworkError|network/i.test(m)) return new Error('The model download was interrupted. Check your connection; Tony continues from the parts already saved.');
  return new Error(m);
}

/* one reply from the on-device model. messages: [{role, content}] (system first). Streams through onText(delta).
   json: a JSON schema the reply must follow (WebLLM constrains the output to it). Resolves {text, usage}. */
async function tlChat({messages, maxTokens = 700, temperature = 0.4, json, onText, signal}){
  const m = tlPref(); if(!m) throw Object.assign(new Error('Tony\'s on-device model is off.'), {tlOff:true});
  const eng = await tlLoad(m);
  const req = {messages, stream:true, stream_options:{include_usage:true}, max_tokens:maxTokens, temperature, top_p:0.9, extra_body:{enable_thinking:false}};
  if(json) req.response_format = {type:'json_object', schema:JSON.stringify(json)};
  let text = '', usage = null, stopped = false;
  const onAbort = ()=>{ stopped = true; try{ eng.interruptGenerate(); }catch(e){} };
  if(signal){ if(signal.aborted) onAbort(); else signal.addEventListener('abort', onAbort, {once:true}); }
  tlm.busy = true;
  try{
    const chunks = await eng.chat.completions.create(req);
    for await (const ch of chunks){
      const d = ch.choices && ch.choices[0] && ch.choices[0].delta && ch.choices[0].delta.content || '';
      if(d){ text += d; if(onText) onText(d); }
      if(ch.usage) usage = ch.usage;
    }
  }finally{ tlm.busy = false; if(signal) signal.removeEventListener('abort', onAbort); }
  text = text.replace(/<think>[\s\S]*?<\/think>\s*/g, '');
  if(usage){ tlm.lastStats = {model:m.name, prompt:usage.prompt_tokens, out:usage.completion_tokens, prefill:usage.extra && usage.extra.prefill_tokens_per_s, decode:usage.extra && usage.extra.decode_tokens_per_s};
    store.set(TL_STATS, JSON.stringify(tlm.lastStats)); }
  return {text, usage, stopped, model:m.name};
}
