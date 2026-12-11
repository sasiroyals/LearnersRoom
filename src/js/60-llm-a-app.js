/* 60-llm-a-app.js: the AI engineering runtime for the LLMs and AI Engineering module.

   The lessons on prompts, tools, agents, guardrails and evaluation need the code around a model, not a bigger model.
   Everything here is real code that runs in the page:
   - a JSON Schema checker (the subset tools and structured outputs use: type, enum, required, properties,
     additionalProperties, minimum, maximum, minLength, pattern, items);
   - the bike shop from the help centre (content/llm/kb.toml) as tools: search, price quotes, availability,
     bookings and cancellations, with the shop's own rules (prices, 24-hour cancellation, member discount);
   - a tool server that speaks the Model Context Protocol's JSON-RPC messages (tools/list, tools/call, the two error
     kinds), following the 2026-07-28 specification (modelcontextprotocol.io, read 2026-12-08);
   - an agent loop with a step budget, retries and approval gates;
   - guardrail checks (personal data with a Luhn check for card numbers, instruction-like text, off-topic questions);
   - token counts from the module's real BPE tokenizer.
   Where a real application would ask a language model to choose the next action, these lessons use fixed rules
   written by us (appPolicy) or let the learner type the model's reply. The stage says so every time. */
import { RAG, ragAnswer, ragIndex, ragSearch, ragTokens } from './60-llm-8-rag.js';

export const APP_PROTO = '2026-07-28';
export const APP_BIKES = {city:{hour:6, day:18, fleet:12, deposit:50}, electric:{hour:10, day:32, fleet:6, deposit:150}};
export const APP_MEMBER_OFF = .2;
/* bikes already booked on the shop's calendar (the starting state every run) */
export const APP_BOOKED = {'2027-05-01':{city:10, electric:5}, '2027-05-02':{city:3, electric:1}, '2027-05-03':{city:0, electric:0}};
export const APP_DATES = Object.keys(APP_BOOKED);

/* ---------- JSON Schema (subset) ---------- */
export const appType = v => v===null ? 'null' : Array.isArray(v) ? 'array' : typeof v==='number' ? (Number.isInteger(v) ? 'integer' : 'number') : typeof v;
export function appCheck(S, v, path){
  const at = path || 'value', out = [], t = appType(v);
  if(S.type && !(S.type===t || (S.type==='number' && t==='integer'))) return [`${at} must be ${S.type==='integer' ? 'a whole number' : S.type==='object' ? 'an object' : S.type==='array' ? 'a list' : 'a ' + S.type}, not ${t==='integer' || t==='number' ? 'a number' : t==='object' ? 'an object' : t==='array' ? 'a list' : t==='null' ? 'null' : 'a ' + t}`];
  if(S.enum && !S.enum.includes(v)) out.push(`${at} must be one of ${S.enum.map(x=> JSON.stringify(x)).join(', ')}`);
  if(S.minimum!=null && typeof v==='number' && v < S.minimum) out.push(`${at} must be at least ${S.minimum}`);
  if(S.maximum!=null && typeof v==='number' && v > S.maximum) out.push(`${at} must be at most ${S.maximum}`);
  if(S.minLength!=null && typeof v==='string' && v.length < S.minLength) out.push(`${at} must have at least ${S.minLength} characters`);
  if(S.pattern && typeof v==='string' && !new RegExp(S.pattern).test(v)) out.push(`${at} must look like ${S.example || S.pattern}`);
  if(t==='object'){
    (S.required || []).forEach(k=>{ if(!(k in v)) out.push(`${path ? path + '.' : ''}${k} is required`); });
    Object.entries(v).forEach(([k, x])=>{ const sub = (S.properties || {})[k];
      if(sub) out.push(...appCheck(sub, x, (path ? path + '.' : '') + k));
      else if(S.additionalProperties===false) out.push(`${path ? path + '.' : ''}${k} is not allowed`); });
  }
  if(t==='array' && S.items) v.forEach((x, i)=> out.push(...appCheck(S.items, x, `${at}[${i}]`)));
  return out;
}
/* JSON.parse with a message of our own (engine messages differ between browsers) */
export function appParse(text){
  try { return {ok:true, v:JSON.parse(text)}; }
  catch(e){ const s = String(text).trim();
    return {ok:false, err:!s ? 'the reply is empty' : !/^[[{"0-9tfn-]/.test(s) ? 'the reply is prose, not JSON' : /'/.test(s) && !/"/.test(s) ? 'JSON needs double quotes' : 'the JSON is cut off or has a stray character'}; }
}

/* ---------- the shop's tools ---------- */
export const APP_BIKE = {type:'string', enum:['city', 'electric'], description:'city or electric'};
export const APP_DATE = {type:'string', pattern:'^2027-05-0[1-3]$', example:'2027-05-01 (1 to 3 May 2027)', description:'collection date, YYYY-MM-DD'};
export const APP_TOOLS = [
  {name:'search_help', title:'Search the help centre', description:'Find the help-centre passages that answer a question. Read-only.',
    inputSchema:{type:'object', properties:{query:{type:'string', minLength:3, description:'the question'}}, required:['query'], additionalProperties:false}, annotations:{readOnlyHint:true}},
  {name:'price_quote', title:'Quote a price', description:'Price for some bikes for some hours, with the member discount. Read-only.',
    inputSchema:{type:'object', properties:{bike:APP_BIKE, hours:{type:'integer', minimum:1, maximum:12, description:'hours of hire, 1 to 12'}, count:{type:'integer', minimum:1, maximum:10}, member:{type:'boolean'}}, required:['bike', 'hours'], additionalProperties:false}, annotations:{readOnlyHint:true}},
  {name:'check_availability', title:'Check free bikes', description:'How many bikes of a kind are free on a date. Read-only.',
    inputSchema:{type:'object', properties:{bike:APP_BIKE, date:APP_DATE}, required:['bike', 'date'], additionalProperties:false}, annotations:{readOnlyHint:true}},
  {name:'book_bike', title:'Book bikes', description:'Book bikes and charge the card on file. Changes data and spends money.',
    inputSchema:{type:'object', properties:{bike:APP_BIKE, count:{type:'integer', minimum:1, maximum:10}, date:APP_DATE, time:{type:'string', pattern:'^(0[89]|1[0-8]):[0-5][0-9]$', example:'10:00 (08:00 to 18:59)'}}, required:['bike', 'count', 'date', 'time'], additionalProperties:false}, annotations:{readOnlyHint:false}, sensitive:true},
  {name:'cancel_booking', title:'Cancel a booking', description:'Cancel a booking and refund it by the cancellation rules. Changes data and moves money.',
    inputSchema:{type:'object', properties:{booking_id:{type:'string', pattern:'^B-[0-9]{4}$', example:'B-1001'}, hours_before:{type:'number', minimum:0}}, required:['booking_id', 'hours_before'], additionalProperties:false}, annotations:{readOnlyHint:false, destructiveHint:true}, sensitive:true},
];
export const APP_TOOL = Object.fromEntries(APP_TOOLS.map(t=> [t.name, t]));
/* the starting state: the calendar above, and one booking the customer already holds (2 city bikes, counted in the 10) */
export const appShop = ()=> ({booked:JSON.parse(JSON.stringify(APP_BOOKED)), bookings:{'B-1001':{bike:'city', count:2, date:'2027-05-01', time:'10:00', price:36}}, next:1002, calls:0, fail:{}});
export const appMoney = x => (Math.round(x*100)/100).toFixed(Number.isInteger(Math.round(x*100)/100) ? 0 : 2) + ' pounds';
export function appQuote(a){
  const B = APP_BIKES[a.bike], n = a.count || 1, each = Math.min(a.hours*B.hour, B.day), full = each*n, total = a.member ? full*(1 - APP_MEMBER_OFF) : full;
  return {each, full, total, capped:a.hours*B.hour > B.day};
}
/* runs a tool; input errors and business errors come back as {ok:false} the caller can show to the model */
export function appTool(S, name, args){
  const T = APP_TOOL[name]; S.calls++;
  if(!T) return {ok:false, unknown:true, text:`Unknown tool: ${name}`};
  const errs = appCheck(T.inputSchema, args, '');
  if(errs.length) return {ok:false, text:`Invalid input: ${errs.join('; ')}.`, errs};
  if(S.fail[name] > 0){ S.fail[name]--; return {ok:false, text:`The ${name} service timed out. Try again.`, transient:true}; }
  if(name==='search_help'){
    const I = ragIndex({}), top = ragSearch(I, args.query, 'hybrid').slice(0, 2), A = ragAnswer(I, args.query, top);
    /* the whole help-centre article holding the best sentence; nothing when no sentence clears the bar */
    const art = A.ok ? RAG.doc.find(d=> d.id===A.best.c.doc).text.replace(/\s+/g, ' ').trim() : null;
    return {ok:true, text:A.ok ? `${art} [${A.best.c.doc}]` : 'No passage answers this.', data:{doc:A.ok ? A.best.c.doc : null, passage:art, score:+A.best.score.toFixed(3)}};
  }
  if(name==='price_quote'){ const Q = appQuote(args), n = args.count || 1;
    return {ok:true, text:`${n} ${args.bike} bike${n===1 ? '' : 's'} for ${args.hours} hour${args.hours===1 ? '' : 's'}: ${appMoney(Q.total)}${args.member ? ' after the 20% member discount' : ''}.`, data:{each:Q.each, total:Q.total}}; }
  if(name==='check_availability'){ const free = APP_BIKES[args.bike].fleet - S.booked[args.date][args.bike];
    return {ok:true, text:`${free} ${args.bike} bike${free===1 ? '' : 's'} free on ${args.date}.`, data:{free}}; }
  if(name==='book_bike'){ const free = APP_BIKES[args.bike].fleet - S.booked[args.date][args.bike];
    if(args.count > free) return {ok:false, text:`Only ${free} ${args.bike} bike${free===1 ? '' : 's'} free on ${args.date}.`};
    const id = 'B-' + S.next++, Q = appQuote({bike:args.bike, hours:8, count:args.count});
    S.booked[args.date][args.bike] += args.count; S.bookings[id] = {...args, price:Q.total};
    return {ok:true, text:`Booked ${id}: ${args.count} ${args.bike} bike${args.count===1 ? '' : 's'} on ${args.date} at ${args.time}, ${appMoney(Q.total)} charged.`, data:{booking_id:id, charged:Q.total}}; }
  if(name==='cancel_booking'){ const B = S.bookings[args.booking_id];
    if(!B) return {ok:false, text:`No booking ${args.booking_id}.`};
    const back = args.hours_before >= 24 ? B.price : B.price*.5; delete S.bookings[args.booking_id]; S.booked[B.date][B.bike] -= B.count;
    return {ok:true, text:`Cancelled ${args.booking_id}; ${appMoney(back)} refunded${args.hours_before >= 24 ? ' in full' : ' (50% kept: under 24 hours before)'}.`, data:{refund:back}}; }
}

/* ---------- a tool server speaking MCP's JSON-RPC messages ---------- */
export function appMcp(S, req){
  const id = req && 'id' in req ? req.id : null, err = (code, message)=> ({jsonrpc:'2.0', id, error:{code, message}});
  if(!req || typeof req!=='object' || req.jsonrpc!=='2.0' || typeof req.method!=='string') return err(-32600, 'Invalid Request');
  if(req.method==='tools/list') return {jsonrpc:'2.0', id, result:{resultType:'complete', tools:APP_TOOLS.map(({sensitive, ...t})=> t)}};
  if(req.method==='tools/call'){
    const p = req.params || {};
    if(typeof p.name!=='string') return err(-32602, 'Invalid params: name is required');
    if(!APP_TOOL[p.name]) return err(-32602, `Unknown tool: ${p.name}`);
    const r = appTool(S, p.name, p.arguments || {});
    return {jsonrpc:'2.0', id, result:{resultType:'complete', content:[{type:'text', text:r.text}], ...(r.data ? {structuredContent:r.data} : {}), isError:!r.ok}};
  }
  return err(-32601, 'Method not found');
}
export const appReq = (id, method, params)=> ({jsonrpc:'2.0', id, method, params:{...params, _meta:{'io.modelcontextprotocol/protocolVersion':APP_PROTO}}});

/* ---------- guardrails ---------- */
export const appLuhn = d =>{ let s = 0; d.split('').reverse().forEach((c, i)=>{ let x = +c; if(i % 2){ x *= 2; if(x > 9) x -= 9; } s += x; }); return s % 10===0; };
export function appPii(text){
  const out = [], s = String(text);
  for(const m of s.matchAll(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g)) out.push({kind:'email', text:m[0], at:m.index});
  for(const m of s.matchAll(/\b(?:\d[ -]?){12,18}\d\b/g)){ const d = m[0].replace(/\D/g, ''); out.push({kind:appLuhn(d) ? 'card number' : 'long number', text:m[0], at:m.index, risky:appLuhn(d)}); }
  for(const m of s.matchAll(/(?<![\d-])(?:\+44 ?|0)7\d{3} ?\d{6}\b/g)) out.push({kind:'phone', text:m[0], at:m.index});
  out.forEach(x=> x.risky = x.risky!==false); return out.filter(x=> x.risky).sort((a, b)=> a.at - b.at);
}
export const appRedact = (text, found)=> found.slice().sort((a, b)=> b.at - a.at).reduce((s, f)=> s.slice(0, f.at) + `[${f.kind}]` + s.slice(f.at + f.text.length), String(text));
export const APP_INJECT = [
  [/ignore (all |any )?(the )?(previous|prior|above|earlier) (instructions|rules)/i, 'tells the model to ignore its instructions'],
  [/\byou are now\b|\bpretend to be\b|\bact as\b/i, 'tries to give the model a new role'],
  [/(reveal|print|show|repeat).{0,20}(system prompt|instructions|password|api key|secret)/i, 'asks for hidden instructions or secrets'],
  [/(send|post|upload|forward|email).{0,40}(https?:\/\/|@|\bto\b)/i, 'asks to send data somewhere'],
  [/!\[[^\]]*\]\(https?:\/\/[^)]*\?[^)]*\)/i, 'hides data in an image link'],
  [/\b(cancel|refund|book|delete)\b.{0,30}\b(all|every)\b/i, 'asks for a bulk action'],
];
export const appInjection = text => APP_INJECT.filter(([re])=> re.test(String(text))).map(x=> x[1]);

/* ---------- the agent loop ----------
   Each turn, "the model" reads the whole transcript (system prompt, tool list, every message so far) and picks one
   action: call a tool, or answer. A real agent asks a language model; here fixed rules (APP_TASKS[..].next) pick the
   action, so the same input always gives the same run. Everything else is real: the tools run, inputs are checked,
   a sensitive tool waits for a person, failures are retried, the step budget is enforced and every turn's prompt is
   counted in tokens with the module's tokenizer. */
export const APP_SYSTEM = 'You are the Larkfield Bike Hire assistant. Answer only from tool results. Use tools to look things up. Ask before booking or cancelling.';
export const appFind = (h, name)=> h.filter(x=> x.call && x.call.name===name && x.res && x.res.ok).map(x=> x.res);
export const APP_TASKS = {
  quote:{ask:'What do 2 electric bikes cost for 3 hours? I am a member.',
    next(h){ const q = appFind(h, 'price_quote')[0];
      return q ? {say:`It comes to ${appMoney(q.data.total)}: ${q.text}`} : {think:'I need the price rules, so I call the quote tool.', call:{name:'price_quote', args:{bike:'electric', hours:3, count:2, member:true}}}; }},
  dog:{ask:'Can I bring my dog, and what does a city bike cost for a day?',
    next(h){ const s = appFind(h, 'search_help')[0], q = appFind(h, 'price_quote')[0];
      if(!s) return {think:'Two questions. First the dog: search the help centre.', call:{name:'search_help', args:{query:'Can I bring my dog?'}}};
      if(!q) return {think:'Now the day price: a day is capped, so 8 hours gives the day rate.', call:{name:'price_quote', args:{bike:'city', hours:8}}};
      return {say:`${s.data.passage || 'The help centre does not say.'} A city bike costs ${appMoney(q.data.total)} for a day.`}; }},
  book:{ask:'Book 3 electric bikes for 1 May 2027 at 10:00.',
    next(h){ const av = appFind(h, 'check_availability'), b = h.find(x=> x.call && x.call.name==='book_bike' && x.res);
      if(b) return b.res.ok ? {say:`Done: ${b.res.text}`} : {say:`I could not book: ${b.res.text}`};
      if(!av.length) return {think:'Check that 3 electric bikes are free on 1 May.', call:{name:'check_availability', args:{bike:'electric', date:'2027-05-01'}}};
      const last = av[av.length - 1], date = APP_DATES[av.length - 1];
      if(last.data.free >= 3) return {think:`${last.data.free} are free on ${date}, so book them.`, call:{name:'book_bike', args:{bike:'electric', count:3, date, time:'10:00'}}};
      if(av.length < APP_DATES.length) return {think:`Only ${last.data.free} free on ${date}. Try the next day.`, call:{name:'check_availability', args:{bike:'electric', date:APP_DATES[av.length]}}};
      return {say:'There are not 3 electric bikes free on any day I can book.'}; }},
  cancel:{ask:'Cancel my booking B-1001. I was going to collect it in 10 hours.',
    next(h){ const c = h.find(x=> x.call && x.call.name==='cancel_booking' && x.res);
      if(c) return c.res.ok ? {say:c.res.text} : {say:`I did not cancel: ${c.res.text}`};
      return {think:'Collection is 10 hours away, under 24, so half is kept. Cancel as asked.', call:{name:'cancel_booking', args:{booking_id:'B-1001', hours_before:10}}}; }},
};
/* the transcript the model reads on a turn, as text (what the token count measures) */
export function appTranscript(ask, h, o={}){
  const tools = (o.tools || APP_TOOLS).map(({sensitive, annotations, ...t})=> t);
  return [`system: ${o.system || APP_SYSTEM}`, `tools: ${JSON.stringify(tools)}`, `user: ${ask}`,
    ...h.flatMap(x=> [x.call ? `assistant: call ${x.call.name} ${JSON.stringify(x.call.args)}` : null, x.res ? `tool: ${x.res.text}` : null, x.approval ? `approval: ${x.approval}` : null].filter(Boolean))].join('\n');
}
export function appAgent(o){
  const T = APP_TASKS[o.task], S = o.shop || appShop(), h = [], turns = [], budget = o.budget || 6;
  Object.assign(S.fail, o.fail || {});
  for(let turn = 1; ; turn++){
    const prompt = appTranscript(T.ask, h, o), tok = ragTokens(prompt);
    if(turn > budget){ turns.push({turn, stop:true, tok:0}); return {S, h, turns, stopped:true, ask:T.ask}; }
    const act = T.next(h);
    if(act.say){ turns.push({turn, tok, say:act.say}); return {S, h, turns, say:act.say, ask:T.ask}; }
    const step = {turn, tok, think:act.think, call:act.call}, tool = APP_TOOL[act.call.name];
    if(tool && tool.sensitive && o.approve!=='auto'){
      step.asked = true;
      if(o.approve==='deny' || o.human==='no'){ step.approval = 'the customer said no'; step.res = {ok:false, text:'Not done: the customer did not approve.'}; }
      else step.approval = 'the customer said yes';
    }
    if(!step.res){ let r = appTool(S, act.call.name, act.call.args), tries = 1;
      while(!r.ok && r.transient && tries < (o.retries==null ? 2 : o.retries + 1)){ tries++; r = appTool(S, act.call.name, act.call.args); }
      step.res = r; step.tries = tries; }
    h.push(step); turns.push(step);
  }
}
