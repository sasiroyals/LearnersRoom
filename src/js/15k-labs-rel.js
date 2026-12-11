/* 15k-labs-rel.js: labs for SLOs, disaster recovery, network security, authorization and multi-tenancy.
   Every model is written out in its `note`; assumptions are stated, typical figures, never random. */
import { LABS, labMs, labSeg } from './15-labs.js';
import { labBars, labBig, labBytes, labTiles } from './15a-labs-web.js';
import { labNote, labPct } from './15f-labs-found.js';

export const MONTH_MIN = 30*24*60;    /* a 30-day month, in minutes */
export const labMin = m => m >= 120 ? labMs(m*60000) : (m >= 10 ? Math.round(m) : Math.round(m*10)/10) + ' min';

Object.assign(LABS, {
/* ---------- SLIs, SLOs and error budgets ---------- */
budget: {
  intro: 'An SLO is a promise about reliability, such as "99.9% of requests succeed this month". Choose the target, how long this month\'s outage was, and how many services every request depends on.',
  note: 'Model: a 30-day month (43,200 minutes). Error budget = (1 − SLO) × 43,200 minutes of full outage. Budget used = this month\'s outage ÷ budget. A request that needs several services in a row succeeds only if all do, so the best availability you can promise is the product of theirs; each dependency is taken, as stated, to be 99.95% available.',
  init: ()=>({slo:.999, out:20, deps:1}),
  controls: S=> labSeg('slo','SLO (share of requests that succeed)',[[.99,'99%'],[.995,'99.5%'],[.999,'99.9%'],[.9995,'99.95%'],[.9999,'99.99%']],S.slo)
    + labSeg('out','Outage this month',[[0,'None'],[20,'20 minutes'],[60,'1 hour']],S.out)
    + labSeg('deps','Services each request needs, in a row (99.95% each)',[[1,'1'],[2,'2'],[3,'3'],[5,'5']],S.deps),
  model(S){
    const budget = (1 - S.slo)*MONTH_MIN, used = S.out/budget;
    const ceiling = Math.pow(.9995, S.deps), depDown = (1 - ceiling)*MONTH_MIN;
    return {budget, used, ceiling, depDown, ok: ceiling >= S.slo - 1e-9};
  },
  view(S, M){
    return labBars([['Error budget this month', M.budget, 450, 'ref', labMin(M.budget)], ['Spent by this outage', Math.min(M.used, 1.5), 1.5, M.used > 1 ? 'bad' : M.used > .5 ? 'wf-dc' : 'good', labPct(M.used*100), M.used > 1 ? 'SLO missed: freeze risky releases' : '']], `An SLO of ${labPct(S.slo*100)}`)
      + labBars([['Best you can promise', M.ceiling, 1, M.ok ? 'good' : 'bad', (M.ceiling*100).toFixed(2) + '%'], ['Expected downtime from dependencies alone', M.depDown, 450, M.ok ? 'ref' : 'bad', labMin(M.depDown)]], `${S.deps} service${S.deps > 1 ? 's' : ''} in a row at 99.95% each`)
      + labNote(this.note);
  },
  nums: (S, M)=>[['Error budget', labMin(M.budget)], ['Budget used', labPct(M.used*100), M.used > 1 ? 'bad' : 'good'], ['Promise possible?', M.ok ? 'yes' : 'no', M.ok ? 'good' : 'bad'], ['Dependency ceiling', (M.ceiling*100).toFixed(2) + '%']],
  say(S, M){
    if(!M.ok) return `Each of ${S.deps} services in a row is 99.95% available, so together they manage only **${(M.ceiling*100).toFixed(2)}%**. A ${labPct(S.slo*100)} promise is broken before anything else goes wrong.`;
    if(M.used > 1) return `A ${labPct(S.slo*100)} SLO allows **${labMin(M.budget)}** of outage a month. This month's ${labMin(S.out)} spent ${labPct(M.used*100)} of it: the SLO is missed, so the team pauses risky releases and works on reliability.`;
    return `${labPct(S.slo*100)} allows ${labMin(M.budget)} of outage a month; this month used ${labPct(M.used*100)}. The rest of the budget is room to ship changes, run experiments and do maintenance.`;
  },
  goals: [
    {text:'Set a **99.99%** SLO and see how little outage that allows.', test:(S,M)=> S.slo===.9999, win:'Four nines is about 4 minutes a month: no time for a human to even notice.'},
    {text:'After a **1-hour** outage, choose the strictest SLO the month still meets.', test:(S,M)=> S.out===60 && M.used <= 1 && S.slo===.995, win:'The SLO should match what users need and what you can deliver, not the biggest number.'},
    {text:'Find the most services in a row that still allow a **99.9%** SLO.', test:(S,M)=> S.slo===.999 && M.ok && S.deps===2, win:'Every dependency in the path multiplies in: availability only goes down.'},
  ],
},

/* ---------- Disaster recovery ---------- */
dr: {
  intro: 'The primary region is lost. Choose the recovery strategy and the size of the database, and see how much data is lost (RPO), how long recovery takes (RTO) and what it costs to be ready.',
  note: 'Model, with typical figures stated as assumptions. Backup and restore: a nightly snapshot plus database logs shipped every 5 minutes (point-in-time recovery), so up to 5 minutes of data is lost; recovery = 1 hour to provision and deploy + restoring the data at 200 MB/s. Pilot light: the database is replicated to the second region continuously (seconds of loss), servers are off; recovery = 30 minutes to start and scale them. Warm standby: a small, running copy of everything; recovery = 10 minutes to scale up and switch DNS. Active-active: both regions serve traffic; recovery = about 1 minute for health checks and DNS to move users. Standing cost relative to running one region: 1.05×, 1.15×, 1.5×, 2×.',
  init: ()=>({how:'backup', size:2000}),
  controls: S=> labSeg('how','Recovery strategy',[['backup','Backup and restore'],['pilot','Pilot light'],['warm','Warm standby'],['active','Active-active (multi-site)']],S.how)
    + labSeg('size','Database size',[[500,'500 GB'],[2000,'2 TB'],[10000,'10 TB']],S.size),
  model(S){
    const restore = S.size*1000/200/60;            /* minutes */
    const rto = {backup: 60 + restore, pilot: 30, warm: 10, active: 1}[S.how];
    const rpo = {backup: 5, pilot: .1, warm: .1, active: .1}[S.how];   /* minutes; replication lag taken as seconds */
    const cost = {backup: 1.05, pilot: 1.15, warm: 1.5, active: 2}[S.how];
    return {rto, rpo, cost, restore};
  },
  view(S, M){
    const steps = {backup:['Provision servers in region B', 'Restore the snapshot', 'Replay logs to the last 5 minutes', 'Switch DNS'], pilot:['Data already in region B', 'Start and scale servers', 'Switch DNS'], warm:['Everything already running small', 'Scale up', 'Switch DNS'], active:['Region B already serving', 'Health checks move users']}[S.how];
    return labTiles(steps.map((t, i)=>[`${i+1}. ${t}`, '', 1, 'good']), steps.length)
      + labBars([['Data lost (RPO)', M.rpo, 10, M.rpo > 1 ? 'wf-dc' : 'good', M.rpo < 1 ? 'seconds' : labMin(M.rpo)], ['Time to recover (RTO)', M.rto, 900, M.rto > 60 ? 'bad' : 'good', labMin(M.rto)], ['Standing cost', M.cost, 2, 'ref', M.cost + '× one region']], 'If region A is lost')
      + labNote(this.note);
  },
  nums: (S, M)=>[['RPO (data lost)', M.rpo < 1 ? 'seconds' : labMin(M.rpo)], ['RTO (downtime)', labMin(M.rto), M.rto > 60 ? 'bad' : 'good'], ['Cost to be ready', M.cost + '×'], ['Restore time alone', S.how==='backup' ? labMin(M.restore) : 'none']],
  say(S, M){
    if(S.how==='backup') return `Cheapest to keep ready, slowest to recover: restoring ${labBytes(S.size*1e9)} takes ${labMin(M.restore)} on top of an hour to rebuild servers. Only a restore you have actually tested counts.`;
    if(S.how==='active') return 'Both regions serve users, so losing one only moves traffic: about a minute. It costs double and every write path must handle two regions.';
    return `The data is already replicated, so almost nothing is lost, and recovery is ${labMin(M.rto)} of starting and scaling servers, for ${M.cost}× the cost.`;
  },
  goals: [
    {text:'Recover **10 TB** from backups and see the RTO.', test:(S,M)=> S.size===10000 && S.how==='backup', win:'Restore time grows with data: at 200 MB/s, 10 TB is about 14 hours.'},
    {text:'Lose under **1 minute** of data and recover within **1 hour**, at the **lowest** standing cost.', test:(S,M)=> M.rpo < 1 && M.rto <= 60 && S.how==='pilot', win:'Pilot light: replicate the data continuously, keep servers off until needed.'},
    {text:'Recover in under **5 minutes**.', test:(S,M)=> M.rto < 5, win:'Only a region that is already serving can take over that fast, at twice the cost.'},
  ],
},

/* ---------- Network security ---------- */
netsec: {
  intro: 'Four ways in that attackers try every day. Choose the defences, and see which attack paths are still open.',
  note: 'Model: each attack path is blocked by specific controls. A database in a private subnet has no route from the internet; least-privilege security groups only allow each tier to reach the next on its port, and admin access goes through a bastion or session manager instead of SSH open to the world. A web application firewall (WAF) with rate rules at the edge absorbs request floods and catches common injection patterns, but not all of them: only parameterised queries stop SQL injection in the code itself.',
  init: ()=>({subnet:'public', sg:'open', waf:false, sql:'string'}),
  controls: S=> labSeg('subnet','Database network',[['public','Public subnet, public IP'],['private','Private subnet, no internet route']],S.subnet)
    + labSeg('sg','Security groups (firewall rules)',[['open','Open: 0.0.0.0/0 on all ports'],['least','Least privilege: each tier to the next only']],S.sg)
    + labSeg('waf','Edge',[[false,'Nothing in front'],[true,'CDN + WAF with rate rules']],S.waf)
    + labSeg('sql','Queries in the code',[['string','Built by joining strings'],['params','Parameterised']],S.sql),
  model(S){
    const P = [
      ['Internet scan finds the database port', S.subnet==='private' || S.sg==='least' ? 'blocked' : 'open'],
      ['SSH brute force on a server', S.sg==='least' ? 'blocked' : 'open'],
      ['SQL injection through the search box', S.sql==='params' ? 'blocked' : S.waf ? 'reduced' : 'open'],
      ['Request flood (layer 7 DDoS)', S.waf ? 'blocked' : 'open'],
      ['A hacked web server reaches the payments DB', S.sg==='least' ? 'blocked' : 'open'],
    ];
    return {P, open: P.filter(p=> p[1]!=='blocked').length};
  },
  view(S, M){
    return labTiles(M.P.map(([t, s])=>[t, s==='blocked' ? 'blocked' : s==='reduced' ? 'reduced, not stopped' : 'OPEN', s==='blocked' ? 1 : s==='reduced' ? .5 : 0, s==='blocked' ? 'good' : 'hot']), 5).replace('>OPEN<', '>open<')
      + labNote(this.note);
  },
  nums: (S, M)=>[['Attack paths open', String(M.open), M.open ? 'bad' : 'good'], ['Database reachable from internet', S.subnet==='public' && S.sg==='open' ? 'yes' : 'no', S.subnet==='public' && S.sg==='open' ? 'bad' : 'good'], ['Injection', S.sql==='params' ? 'prevented in code' : S.waf ? 'partly filtered' : 'open', S.sql==='params' ? 'good' : 'bad']],
  say(S, M){
    if(!M.open) return 'Defence in depth: the network hides what should be private, firewalls allow only what each tier needs, the edge absorbs floods, and the code itself refuses injection. Each layer covers gaps in the others.';
    if(S.waf && S.sql==='string') return 'The WAF catches well-known injection strings, but attackers rephrase. Only parameterised queries make injection impossible, so the WAF is a second layer, not the fix.';
    return `**${M.open}** of 5 attack paths are still open. No single control covers them all.`;
  },
  goals: [
    {text:'Hide the database from the internet by changing **only** its network.', test:(S,M)=> S.subnet==='private' && S.sg==='open', win:'A private subnet means there is simply no route in.'},
    {text:'Turn on the WAF but keep string-built SQL: see what the WAF cannot promise.', test:(S,M)=> S.waf && S.sql==='string', win:'A WAF filters patterns; the bug is still in the code.'},
    {text:'Close **every** attack path.', test:(S,M)=> M.open===0, win:'Layers: network, firewall, edge, code.'},
  ],
},

/* ---------- Authorization ---------- */
authz: {
  intro: 'Six real requests reach the invoices API. Each user is logged in; the question is what they may do. Choose how the API decides, and how much the email service\'s token may do.',
  note: 'Model: six requests with the decision the business wants. "Logged in" allows anything to any authenticated caller. Roles (RBAC) allow by role: customers may read invoices, support may read invoices, admins may do everything. Ownership adds: a customer may only read their own invoices. A policy (attribute-based) adds: support may only read invoices of customers in their own region. Service tokens: a broad token lets a service do anything the API allows; a scoped token (OAuth scope invoices:read) only reads.',
  init: ()=>({how:'login', scope:'broad'}),
  controls: S=> labSeg('how','How the API decides',[['login','Logged in = allowed'],['role','Roles (RBAC)'],['owner','Roles + ownership'],['policy','Roles + ownership + region policy (ABAC)']],S.how)
    + labSeg('scope','Email service\'s token',[['broad','Broad: full API access'],['scoped','Scoped: invoices:read']],S.scope),
  model(S){
    const lvl = {login:0, role:1, owner:2, policy:3}[S.how];
    const R = [
      ['Asha reads her own invoice', true, true],
      ['Asha changes the ID in the URL to read Ben\'s invoice', false, lvl < 2],
      ['Asha (a customer) deletes an invoice', false, lvl < 1],
      ['Support agent in Europe reads a European invoice', true, true],
      ['Support agent in Europe reads a US invoice', false, lvl < 3],
      ['Email service deletes an invoice (bug or stolen token)', false, S.scope==='broad'],
    ];
    const wrong = R.filter(r=> r[1]!==r[2]).length;
    return {R, wrong, idor: lvl < 2};
  },
  view(S, M){
    return labTiles(M.R.map(([t, want, got])=>[t, (got ? 'allowed' : 'denied') + (want===got ? '' : ' (wrong)'), got ? 1 : .15, want===got ? 'good' : 'hot', want ? 'should be allowed' : 'should be denied']), 3)
      + labNote(this.note);
  },
  nums: (S, M)=>[['Wrong decisions', String(M.wrong), M.wrong ? 'bad' : 'good'], ['Can read others\' invoices by changing the ID', M.idor ? 'yes' : 'no', M.idor ? 'bad' : 'good'], ['Email service can delete', S.scope==='broad' ? 'yes' : 'no', S.scope==='broad' ? 'bad' : 'good']],
  say(S, M){
    if(S.how==='login') return 'Being logged in only says who you are, not what you may touch. Here a customer can delete invoices and read anyone\'s by changing a number in the URL.';
    if(M.idor) return 'Roles stop customers deleting, but a customer may read any invoice by changing the ID: an insecure direct object reference (IDOR). Every request must check that this caller may touch **this** record.';
    if(M.wrong) return `**${M.wrong}** decision${M.wrong > 1 ? 's are' : ' is'} still wrong. Rules that depend on attributes (region, tenant) and least-privilege tokens for services close the rest.`;
    return 'Every decision matches what the business intended: roles for what kind of thing you may do, ownership and attributes for which records, and services limited to the scope they need.';
  },
  goals: [
    {text:'Find the setting where a customer reads someone else\'s invoice by changing the ID.', test:(S,M)=> S.how==='role', win:'Roles alone do not check which record: the most common authorization bug.'},
    {text:'Make **every** decision right.', test:(S,M)=> M.wrong===0, win:'Who you are, what role, which record, which attributes, and least privilege for services.'},
  ],
},

/* ---------- Multi-tenancy ---------- */
tenancy: {
  intro: 'A business app serves many customer companies (tenants). Choose how their data is separated, how many tenants there are, and whether each tenant has limits, and see the running cost and the risks.',
  note: 'Model, with stated assumptions. Shared tables: every row has a tenant_id; one database holds about 20,000 small tenants. Schema per tenant: about 2,000 schemas per database before catalog size and migrations become painful. Database per tenant: one database each. Hybrid: shared tables for the smallest 99% of tenants, a dedicated database for the largest 1%. A small managed database is taken as $200 a month. A schema change must run once per schema or database. Without per-tenant limits, one tenant running a heavy report on a shared database slows everyone on it (taken as 3× p95 latency); in the hybrid model the heavy tenants are the ones on dedicated databases.',
  init: ()=>({how:'shared', n:10000, limits:false}),
  controls: S=> labSeg('how','Separation',[['shared','Shared tables + tenant_id'],['schema','Schema per tenant'],['db','Database per tenant'],['hybrid','Hybrid: shared, big tenants dedicated']],S.how)
    + labSeg('n','Tenants',[[100,'100'],[10000,'10,000'],[100000,'100,000']],S.n)
    + labSeg('limits','Per-tenant limits (rate, query time, connections)',[[false,'None'],[true,'Enforced']],S.limits),
  model(S){
    const big = Math.ceil(S.n*.01);
    const dbs = {shared: Math.ceil(S.n/20000), schema: Math.ceil(S.n/2000), db: S.n, hybrid: Math.ceil((S.n - big)/20000) + big}[S.how];
    const migrations = {shared: dbs, schema: S.n, db: S.n, hybrid: dbs}[S.how];
    const cost = dbs*200, per = cost/S.n;
    const sharedWithBig = S.how==='shared' || S.how==='schema';
    const noisy = sharedWithBig && !S.limits ? 3 : 1;
    const leak = S.how==='shared' || S.how==='hybrid';
    return {dbs, migrations, cost, per, noisy, leak};
  },
  view(S, M){
    return labBars([['Databases to run', M.dbs, S.n, M.dbs > 1000 ? 'bad' : 'good', labBig(M.dbs)], ['Schema change runs per release', M.migrations, S.n, M.migrations > 1000 ? 'bad' : 'good', labBig(M.migrations)], ['Database cost a month', M.cost, S.n*200, 'ref', '$' + labBig(M.cost) + ` ($${M.per < 1 ? M.per.toFixed(2) : labBig(M.per)} a tenant)`], ['Others\' p95 when one tenant runs a heavy report', M.noisy, 3, M.noisy > 1 ? 'bad' : 'good', M.noisy + '×']], `${labBig(S.n)} tenants`)
      + labNote(this.note);
  },
  nums: (S, M)=>[['Databases', labBig(M.dbs), M.dbs > 1000 ? 'bad' : 'good'], ['Cost per tenant', '$' + (M.per < 1 ? M.per.toFixed(2) : labBig(M.per)) + '/month'], ['Noisy neighbour', M.noisy > 1 ? 'hurts everyone' : 'contained', M.noisy > 1 ? 'bad' : 'good'], ['Cross-tenant leak risk', M.leak ? 'a missed tenant_id filter: use row-level security' : 'separate stores', M.leak ? '' : 'good']],
  say(S, M){
    if(S.how==='db' && S.n >= 10000) return `A database per tenant isolates perfectly but means **${labBig(M.dbs)}** databases to patch, back up and migrate: every release runs ${labBig(M.migrations)} schema changes.`;
    if(M.noisy > 1) return 'Tenants share a database with no limits, so one tenant\'s heavy report slows everyone: the noisy neighbour. Per-tenant rate, query-time and connection limits contain it.';
    if(M.leak) return 'Shared tables are cheapest per tenant and easy to migrate. The risk is one query that forgets the tenant_id filter; database row-level security makes the filter automatic.';
    return 'Each tenant\'s data sits apart, which is simple to reason about, at a higher cost per tenant.';
  },
  goals: [
    {text:'Give **100,000** tenants a database each and count what you must run.', test:(S,M)=> S.n===100000 && S.how==='db', win:'Perfect isolation, and 100,000 databases to operate.'},
    {text:'Serve **100,000** tenants with under **10** databases where one heavy tenant cannot slow the others.', test:(S,M)=> S.n===100000 && M.dbs < 10 && M.noisy===1, win:'Shared tables with per-tenant limits: cheap, and contained.'},
    {text:'Isolate the biggest tenants while keeping schema changes under **2,000** per release.', test:(S,M)=> S.how==='hybrid' && M.migrations < 2000 && S.n===100000, win:'Most SaaS products end up hybrid: pooled for the many, dedicated for the few who pay for it.'},
  ],
},
});
