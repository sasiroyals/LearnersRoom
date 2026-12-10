/* 07c-practice-hub.js: Practice (#/practice) lists every subject's exercises with the learner's progress, and each card
   opens that subject's own practice. Before this page, the Practice tab opened the Python problem list with tiles that
   sent learners off to Drills, DSA and mock interviews (owner: "everything is rerouting there, it's confusing").
   Drills and mock interviews now live under Interview; lessons keep "try it" in a side editor (10c-tryit.js).

   A subject is {id, title, blurb, kinds, hue, icon, href, ids(), and solved(id) or map}: ids() lists its problems and
   solved(id) (or `map`, a saved {id: {solved}} record) reads the learner's progress from the same keys the subject
   writes, so the counts match the subject's own page. */
import { LR_META } from './gen/meta.js';
import { $, esc, store } from './00-core.js';
import { routeApply } from './16-router.js';
export const prJSON = k => { try{ return JSON.parse(store.get(k) || 'null') || {}; }catch(e){ return {}; } };
/* the problem ids come from LR_META (build.py), so every count is right before that subject's own code has loaded */
export function prHubCount(S){
  const ids = S.ids();
  if(S.map){ const m = prJSON(S.map); return {n: ids.length, d: ids.filter(id=> m[id] && m[id].solved).length}; }
  return {n: ids.length, d: ids.filter(id=> S.solved(id)).length};
}
export const PR_HUB = [
  { id:'py', title:'Python', blurb:'One problem for every lesson of the Python course, checked by tests in your browser.',
    kinds:'Write code · hints · step through the solution', hue:'#3D6BE0', href:'#/practice/py',
    icon:'<path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>',
    ids:()=> LR_META.practice.py, solved:id=> store.get('cs.solved.py.' + id)==='1' },
  { id:'i150', title:'Important 150', blurb:'The interview classics, Easy to Hard, in Python or Java, with a picture of your own code running.',
    kinds:'Solve · watch the best solution · visualize my code', hue:'#7C3AED', href:'#/dsa/150',
    icon:'<rect x="3.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="14" y="13.5" width="6.5" height="6.5" rx="1.5"/><path d="M10 7.2h4.5a2.5 2.5 0 0 1 2.5 2.5v3.8"/>',
    ids:()=> LR_META.practice.i150, solved:id=> prJSON('lr.i150.' + id).solved },
  { id:'sql', title:'SQL', blurb:'Write queries against real PostgreSQL running in your browser. Checked on the data and on a changed copy of it.',
    kinds:'Queries · joins · windows · plans', hue:'#0B87C9', href:'#/sql/practice',
    icon:'<ellipse cx="12" cy="5.5" rx="7.5" ry="2.8"/><path d="M4.5 5.5v13c0 1.55 3.36 2.8 7.5 2.8s7.5-1.25 7.5-2.8v-13M4.5 12c0 1.55 3.36 2.8 7.5 2.8s7.5-1.25 7.5-2.8"/>',
    ids:()=> LR_META.practice.sql, map:'lr.sql.prob' },
  { id:'nosql', title:'NoSQL', blurb:'Commands for MongoDB, Redis and DynamoDB, run on working models of each and checked twice.',
    kinds:'Documents · keys · access patterns', hue:'#15803D', href:'#/nosql/practice',
    icon:'<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><path d="M16.5 13v7M13 16.5h7"/>',
    ids:()=> LR_META.practice.nosql, map:'lr.nosql.prob' },
  { id:'ml', title:'Machine Learning', blurb:'Tune a model in the Playground until it meets the goal on fresh data, or write one ML function in Python.',
    kinds:'Playground challenges · code exercises', hue:'#C98A0B', href:'#/learnml/practice',
    icon:'<circle cx="5" cy="7" r="2"/><circle cx="5" cy="17" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="7" r="2"/><circle cx="19" cy="17" r="2"/><path d="M7 7.8l3.2 3M7 16.2l3.2-3M13.8 11l3.4-3M13.8 13l3.4 3"/>',
    ids:()=> LR_META.practice.mlch.map(id=> 'ch.' + id).concat(LR_META.practice.mlcode.map(id=> 'code.' + id)), solved:id=> prJSON('lr.ml.' + id).solved },
  { id:'llm', title:'LLMs and AI Engineering', blurb:'Prompts, sampling, tokenizers, retrieval, tool calls and guardrails, judged by the course’s own small models.',
    kinds:'Prompts · RAG · agents · schemas', hue:'#DB2777', href:'#/llms/practice',
    icon:'<path d="M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5h-7l-4.5 3.5v-3.5H5A1.5 1.5 0 0 1 3.5 15V7A1.5 1.5 0 0 1 5 5.5z"/><path d="M8 10.2h8M8 12.8h5"/>',
    ids:()=> LR_META.practice.llm, map:'lr.llm.prob' },
  { id:'sd', title:'System Design', blurb:'Build a system in the Architecture Playground and send it traffic until every check in the brief passes.',
    kinds:'Design challenges · traffic tests · cost', hue:'#C2410C', href:'#/build/challenges',
    icon:'<rect x="3" y="4" width="7" height="6" rx="1.5"/><rect x="14" y="4" width="7" height="6" rx="1.5"/><rect x="8.5" y="14" width="7" height="6" rx="1.5"/><path d="M6.5 10v2h11v-2M12 12v2"/>',
    ids:()=> LR_META.practice.sd, solved:id=> prJSON('lr.build.ch.' + id + '.p').solved },
];
export function prHubCard(S){
  const {n, d} = prHubCount(S), pct = n ? d / n : 0;
  const cta = !d ? 'Start' : d===n ? 'Review' : 'Continue';
  return `<li><a class="ph-card" href="${S.href}" data-ph="${S.id}" style="--k:${S.hue}">
    <span class="ph-ico" aria-hidden="true"><svg class="ico" viewBox="0 0 24 24">${S.icon}</svg></span>
    <span class="ph-b"><b class="ph-t">${esc(S.title)}</b><span class="ph-s">${esc(S.blurb)}</span><span class="ph-k">${esc(S.kinds)}</span></span>
    <span class="ph-m"><span class="ph-n"><b class="tnum">${d}</b> of <span class="tnum">${n}</span> solved</span>
      <span class="ph-bar" aria-hidden="true"><i style="width:${(100*pct).toFixed(1)}%"></i></span>
      <span class="ph-go">${cta}<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span></span>
  </a></li>`;
}
export function renderPracticeHub(){
  const box = $('#pr-list');
  const counts = PR_HUB.map(prHubCount), rows = PR_HUB.filter((S, i)=> counts[i].n > 0), all = counts.reduce((a, c)=> a + c.n, 0), done = counts.reduce((a, c)=> a + c.d, 0);
  box.innerHTML = `<div class="pset-in ph"><div class="ph-top"><div><h1>Practice</h1>
      <p class="pset-sub">Every subject’s exercises in one place. Pick a subject: its problems open in its own workspace, checked the same way as in the lessons.</p></div>
      <div class="ph-all"><span><b class="tnum">${done}</b> of <span class="tnum">${all}</span> exercises solved</span><span class="bar"><i style="width:${all ? (100*done/all).toFixed(1) : 0}%"></i></span></div></div>
    <ul class="ph-grid" role="list">${rows.map(prHubCard).join('')}</ul>
    <p class="ph-foot">Timed drills and mock interviews are under <a href="#/interview" data-ph-iv>Interview</a>.</p></div>`;
}
/* The cards and back links are real links (open in a new tab, copy the address); a plain click routes in place. */
document.addEventListener('click', e=>{
  const a = e.target.closest && e.target.closest('a[data-ph], a[data-ph-hub], a[data-ph-iv]');
  if(!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  const h = a.getAttribute('href');
  if(location.hash!==h) history.pushState(null, '', h);
  routeApply(h); window.scrollTo(0, 0);
});
