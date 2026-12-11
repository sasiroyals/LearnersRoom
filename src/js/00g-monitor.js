/* 00g-monitor.js: real-visitor timings and errors (Phase 2 B5, finding LR2-OPS-001). PREPARED, SWITCHED OFF.

   Off unless config/monitor.json exists in the repository (build.py copies it into LR_META.monitor); nothing writes it.
   Off means off: no observer, no listener, no request. The owner chose our own endpoint (/api/v1/rum,
   infra/cdk/lambda/rum, also off); switching on still needs a privacy notice and the owner's go
   (docs/phase2/monitoring.md).

   When on, one small report per page view is sent when the page is hidden, to the configured address:
     {v, r, d, b, m: {lcp, cls, inp, ttfb}, e: [{k, s, l, x}]}
     r  the route TEMPLATE (#/dsa/learn/:id, never the lesson or question id, never a query string)
     d  'phone' | 'tablet' | 'desktop' (from the window width only)
     b  the shell's build hash (which deploy)
     m  LCP, CLS, INP (the slowest interaction) and TTFB, rounded
     e  up to 5 errors: kind ('error' | 'rejection' | 'bundle'), source file name, line, and the error's name or the
        bundle's name. Never the message text (it can quote the learner's code), never a stack.
   No identifiers, no cookies (credentials:'omit'), no code, notes, chats or answers. A visitor is counted at the
   sampling rate in the config (default 10%). Country is not sent: the receiving end may derive a coarse country from
   the connection, which the privacy notice must say. */
import { LR_META } from './gen/meta.js';
import { lrOn } from './00-core.js';
export const LR_MON_WORDS = new Set(['learn', 'practice', 'play', 'editor', 'py', 'java', '150', 'solve', 'visualize', 'optimal', 'mock',
  'concepts', 'problems', 'evolution', 'challenges', 'daily', 'c', 'week', 'month', 'road', 'setup', 'interview', 'try',
  'sql', 'nosql', 'ml', 'llm', 'dsa', 'sd', 'aisd']);
/* '#/dsa/learn/binary-search?x=1' -> '#/dsa/learn/:id': the first part names the section, later parts are kept only
   when they are fixed words of the site's addresses */
export function lrMonRoute(h){
  const parts = String(h || '').replace(/^#\/?/, '').split(/[?&]/)[0].split('/').filter(Boolean);
  return '#/' + parts.map((p, i)=> i===0 || LR_MON_WORDS.has(p) ? p.replace(/[^\w-]/g, '').slice(0, 24) : ':id').join('/');
}
export const LR_MON = (function(){
  const cfg = typeof LR_META!=='undefined' && LR_META.monitor;
  if(!cfg || !cfg.endpoint || !/^(\/api\/|https:\/\/)/.test(cfg.endpoint)) return {on:false};
  if(typeof cfg.sample==='number' && Math.random() >= cfg.sample) return {on:false, sampled:false};
  const m = {}, e = [], seen = new Set();
  const err = (k, s, l, x)=>{ const key = k + s + l + x; if(e.length >= 5 || seen.has(key)) return; seen.add(key); e.push({k, s:String(s || '').split('/').pop().slice(0, 60), l:+l || 0, x:String(x || '').slice(0, 40)}); };
  addEventListener('error', ev=> err('error', ev.filename, ev.lineno, ev.error && ev.error.name || 'Error'));
  addEventListener('unhandledrejection', ev=> err('rejection', '', 0, ev.reason && ev.reason.name || 'Rejection'));
  lrOn('bundle:fail', b=> err('bundle', '', 0, b));
  const obs = (type, fn, o)=>{ try{ new PerformanceObserver(l=> l.getEntries().forEach(fn)).observe(Object.assign({type, buffered:true}, o || {})); }catch(x){} };
  obs('largest-contentful-paint', x=>{ m.lcp = Math.round(x.startTime); });
  obs('layout-shift', x=>{ if(!x.hadRecentInput) m.cls = Math.round(((m.cls || 0) + x.value) * 1000) / 1000; });
  obs('event', x=>{ if(x.interactionId) m.inp = Math.max(m.inp || 0, Math.round(x.duration)); }, {durationThreshold:40});
  try{ const n = performance.getEntriesByType('navigation')[0]; if(n) m.ttfb = Math.round(n.responseStart); }catch(x){}
  let sent = false;
  const send = ()=>{
    if(sent) return; sent = true;
    const w = innerWidth, src = (document.querySelector('script[src*="b/shell."]') || {}).src || '';
    const body = JSON.stringify({v:1, r:lrMonRoute(location.hash), d: w < 640 ? 'phone' : w < 1024 ? 'tablet' : 'desktop',
      b:(src.match(/shell\.(\w+)\.js/) || [])[1] || '', m, e});
    try{ fetch(cfg.endpoint, {method:'POST', body, keepalive:true, credentials:'omit', headers:{'content-type':'application/json'}}); }catch(x){}
  };
  addEventListener('visibilitychange', ()=>{ if(document.visibilityState==='hidden') send(); });
  addEventListener('pagehide', send);
  return {on:true, metrics:m, errors:e, send};
})();
