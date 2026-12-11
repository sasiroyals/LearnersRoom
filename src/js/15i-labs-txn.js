/* 15i-labs-txn.js: labs for distributed transactions, sagas, the outbox and delivery guarantees.
   Each model is spelled out in its `note`. Assumptions are stated, typical figures, never random. */
import { LABS, labMs, labSeg } from './15-labs.js';
import { labBars, labBig, labBytes, labMsF, labTiles } from './15a-labs-web.js';
import { labNote } from './15f-labs-found.js';

Object.assign(LABS, {
/* ---------- Two-phase commit ---------- */
twopc: {
  intro: 'A transfer must update several databases together, all or nothing. A coordinator runs **two-phase commit**: ask every participant to prepare, then tell them all to commit. Change how many take part and when something crashes.',
  note: 'Model: each participant and the coordinator are up 99.9% of the time, independently; a transaction needs all of them. Each phase is one round trip (1 ms) plus a forced write to disk (2 ms), so a two-phase commit costs about 6 ms against 2 ms for a local commit. A prepared participant holds its row locks until it hears the decision. Assumption, stated: 50 other transactions a second want the same rows, and wait while they are locked.',
  init: ()=>({parts:3, crash:'none', recover:30}),
  controls: S=> labSeg('parts','Databases in the transaction',[[2,'2'],[3,'3'],[5,'5']],S.parts)
    + labSeg('crash','What goes wrong',[['none','Nothing'],['participant','A participant is down before prepare'],['coord','The coordinator dies after everyone voted yes'],['decided','The coordinator dies after deciding commit']],S.crash)
    + (S.crash==='coord' || S.crash==='decided' ? labSeg('recover','Coordinator back after',[[30,'30 s'],[300,'5 min']],S.recover) : ''),
  model(S){
    const up = Math.pow(.999, S.parts + 1);
    let outcome = 'committed', locks = .006, why = '';
    if(S.crash==='participant'){ outcome = 'aborted'; locks = .003; why = 'one participant voted no (it was down), so everyone rolls back'; }
    if(S.crash==='coord'){ outcome = 'stuck'; locks = S.recover; why = 'prepared participants cannot commit or abort on their own'; }
    if(S.crash==='decided'){ outcome = 'committed late'; locks = S.recover; why = 'the decision is on the coordinator\'s disk; it resends it on recovery'; }
    const blocked = 50*locks;
    return {up, outcome, locks, blocked, why, latency: 6};
  },
  view(S, M){
    const tiles = Array.from({length:S.parts}, (_, i)=>{
      const down = S.crash==='participant' && i===S.parts - 1;
      const st = down ? 'down: no vote' : S.crash==='none' ? 'committed' : S.crash==='participant' ? 'rolled back' : 'prepared, locks held';
      return [`DB ${i+1}`, st, down ? 0 : 1, down || st.startsWith('prepared') ? 'hot' : 'good'];
    });
    return labTiles([['Coordinator', S.crash==='coord' || S.crash==='decided' ? 'crashed' : 'running', S.crash==='coord' || S.crash==='decided' ? 0 : 1, S.crash==='coord' || S.crash==='decided' ? 'hot' : 'good'], ...tiles], Math.min(S.parts + 1, 6))
      + labBars([['Row locks held', M.locks, Math.max(M.locks, 1), M.locks > 1 ? 'bad' : 'good', labMsF(M.locks*1000)], ['Other transactions kept waiting', M.blocked, Math.max(M.blocked, 1), M.blocked > 10 ? 'bad' : 'ref', labBig(M.blocked)], ['Chance every part is up', M.up, 1, M.up < .995 ? 'bad' : 'good', (M.up*100).toFixed(1)+'%']], 'What it costs')
      + labNote(this.note);
  },
  nums: (S, M)=>[['Outcome', M.outcome, M.outcome==='stuck' ? 'bad' : M.outcome==='aborted' ? '' : 'good'], ['Commit time (local: 2 ms)', labMs(M.latency)], ['Locks held for', labMsF(M.locks*1000), M.locks > 1 ? 'bad' : 'good'], ['Availability', (M.up*100).toFixed(1)+'%', M.up < .995 ? 'bad' : '']],
  say(S, M){
    if(S.crash==='coord') return `Every participant voted yes and is **prepared**: it promised to commit if told to, so it cannot abort alone, and cannot commit without the decision. Its locks stay held for **${labMs(M.locks*1000)}**, and ${labBig(M.blocked)} other transactions wait. This is two-phase commit's blocking problem.`;
    if(S.crash==='participant') return 'A participant could not prepare, so the coordinator tells everyone to roll back. All or nothing held, quickly.';
    if(S.crash==='decided') return `The coordinator wrote "commit" to its log before dying. On recovery it resends the decision, but until then the participants wait with locks held for ${labMs(M.locks*1000)}.`;
    return `All ${S.parts} databases committed together in about ${labMs(M.latency)}. But the transaction needs all ${S.parts + 1} machines up: **${(M.up*100).toFixed(1)}%** of the time.`;
  },
  goals: [
    {text:'Make the coordinator die after everyone voted yes, and see locks held for **minutes**.', test:(S,M)=> S.crash==='coord' && M.locks >= 300, win:'Prepared participants are stuck until the coordinator returns: 2PC blocks.'},
    {text:'See availability fall below **99.5%** as more databases join.', test:(S,M)=> M.up < .995, win:'Every participant must be up, so each one multiplies in its downtime.'},
    {text:'Make a participant fail **before** preparing, and see a clean abort.', test:(S,M)=> S.crash==='participant', win:'Before anyone has promised, aborting is cheap and safe.'},
  ],
},

/* ---------- Saga ---------- */
saga: {
  intro: 'An order touches four services, each with its own database. A **saga** runs each step as a local transaction, and if a later step fails, runs **compensations** for the earlier ones in reverse. Choose the order of steps and where it fails.',
  note: 'Model: each step is a local transaction in its own service. A compensation undoes a step\'s effect with a new action (release stock, refund a charge, cancel a booking). An email cannot be unsent: its only "compensation" is a second, apologetic email. The orchestrated version sends a command and gets a reply per step (2 messages); the choreographed version publishes one event per step.',
  steps: {order:['Create order (pending)', 'Cancel the order'], stock:['Reserve stock', 'Release the stock'], pay:['Charge the card', 'Refund the charge'], courier:['Book a courier', 'Cancel the booking'], email:['Email "order confirmed"', 'Email "sorry, cancelled"']},
  init: ()=>({seq:'naive', fail:'none', comp:true, style:'orch'}),
  controls: S=> labSeg('seq','Order of the steps',[['naive','Order, email, stock, card, courier'],['pivot','Order, stock, card, courier, email']],S.seq)
    + labSeg('fail','Which step fails',[['none','None'],['stock','Stock'],['pay','Card'],['courier','Courier']],S.fail)
    + labSeg('comp','Compensations',[[true,'Run them'],[false,'None written']],S.comp)
    + labSeg('style','Coordination',[['orch','Orchestrator'],['choreo','Choreography (events)']],S.style),
  model(S){
    const order = S.seq==='naive' ? ['order','email','stock','pay','courier'] : ['order','stock','pay','courier','email'];
    const at = S.fail==='none' ? order.length : order.indexOf(S.fail);
    const done = order.slice(0, at), comps = S.fail==='none' || !S.comp ? [] : done.slice().reverse();
    const apology = comps.includes('email');
    const stuck = S.fail!=='none' && !S.comp ? done.filter(k=>k!=='email') : [];
    const refund = comps.includes('pay');
    const msgs = (done.length + (S.fail==='none' ? 0 : 1) + comps.length) * (S.style==='orch' ? 2 : 1);
    return {order, at, done, comps, apology, stuck, refund, msgs, ok: S.fail==='none'};
  },
  view(S, M){
    const L = this.steps;
    const rows = M.order.map((k, i)=>{
      const st = i < M.at ? (M.comps.includes(k) ? 'done, then undone' : M.stuck.includes(k) ? 'done, never undone' : 'done') : i===M.at ? 'failed' : 'not run';
      return [L[k][0], i < M.at ? 1 : i===M.at ? .5 : 0, 1, st==='failed' || st.includes('never') ? 'bad' : st.includes('undone') ? 'wf-dev' : i < M.at ? 'good' : 'mute', st];
    });
    const comp = M.comps.map(k=>[L[k][1], 1, 1, k==='email' ? 'bad' : 'wf-dc', k==='email' ? 'the customer sees it' : 'compensation']);
    return labBars(rows, 'Forward steps') + (comp.length ? labBars(comp, 'Compensations, in reverse') : '') + labNote(this.note);
  },
  nums: (S, M)=>[['Outcome', M.ok ? 'order placed' : M.stuck.length ? 'left half-done' : 'cleanly cancelled', M.ok ? 'good' : M.stuck.length ? 'bad' : ''], ['Compensations run', String(M.comps.length)], ['Customer got a confusing email', M.apology ? 'yes' : 'no', M.apology ? 'bad' : 'good'], ['Messages sent', String(M.msgs)]],
  say(S, M){
    if(M.ok) return `All five local transactions succeeded. ${S.style==='orch' ? 'An orchestrator sent each command and waited for each reply, so the whole flow is readable in one place.' : 'Each service reacted to the previous one\'s event; no one service holds the whole flow.'}`;
    if(M.stuck.length) return `The ${S.fail==='pay' ? 'card' : S.fail} step failed and nothing undid the steps before it: **${M.stuck.map(k=>this.steps[k][0].toLowerCase()).join(', ')}** stay done. Without compensations a saga leaves the system half-changed.`;
    if(M.apology) return 'Compensations ran in reverse, but the confirmation email had already gone out, so the customer got "confirmed" and then "sorry". Put steps that cannot be undone **last**.';
    return `The ${S.fail==='pay' ? 'card' : S.fail} step failed; ${M.comps.length} compensations ran in reverse and the customer never saw a thing. Note the window where stock was reserved and then released: other orders could see it meanwhile.`;
  },
  goals: [
    {text:'Fail at the **card** step with no compensations, and see what stays half-done.', test:(S,M)=> S.fail==='pay' && M.stuck.length > 0, win:'A saga is only as good as its compensations.'},
    {text:'Fail at the **courier** step and see the customer get two contradicting emails.', test:(S,M)=> S.fail==='courier' && M.apology, win:'Some actions cannot be undone, only apologised for.'},
    {text:'Fail at the **courier** step with no customer-visible mess and everything undone.', test:(S,M)=> S.fail==='courier' && S.comp && !M.apology && !M.stuck.length, win:'Irreversible steps go last, after the steps that can still fail.'},
  ],
},

/* ---------- Transactional outbox and change data capture ---------- */
outbox: {
  intro: 'Orders are written with an outbox row in the same transaction. Something must move those rows to the message broker. Compare a relay that polls the table with change data capture (CDC) that reads the database\'s log.',
  note: 'Model: a polling relay runs one query per interval and finds new rows half an interval late on average, then marks each sent (one more write per event). CDC (Debezium, AWS DMS) reads the write-ahead log, taken as 50 ms behind. Assumption, stated: the database writes 5 MB of log a second; a CDC replication slot keeps every byte of log its reader has not confirmed, so the log grows while the reader is down. Relays publish up to 5,000 events a second. Several relays without per-order partitioning can publish two events of one order in the wrong order.',
  init: ()=>({how:'poll', every:1000, rate:1000, relays:1, down:0}),
  controls: S=> labSeg('how','Moving outbox rows',[['poll','A relay polls the table'],['cdc','CDC reads the database log']],S.how)
    + (S.how==='poll' ? labSeg('every','Poll every',[[100,'100 ms'],[1000,'1 s'],[5000,'5 s']],S.every) + labSeg('relays','Relays',[[1,'1'],[3,'3, unpartitioned']],S.relays) : '')
    + labSeg('rate','Orders a second',[[100,'100'],[1000,'1,000'],[4000,'4,000']],S.rate)
    + labSeg('down','Relay or CDC reader down for',[[0,'Never'],[600,'10 min'],[21600,'6 hours']],S.down),
  model(S){
    const poll = S.how==='poll';
    const lag = poll ? S.every/2 : 50;
    const queries = poll ? S.relays*1000/S.every : 0, marks = poll ? S.rate : 0;
    const backlog = S.rate*S.down, catchup = backlog ? backlog/Math.max(1, 5000 - S.rate) : 0;
    const wal = poll ? 0 : 5e6*S.down;
    const reorder = poll && S.relays > 1;
    return {lag, queries, marks, backlog, catchup, wal, reorder};
  },
  view(S, M){
    return labBars([['Event published after the commit', M.lag, 3000, M.lag > 200 ? 'bad' : 'good', labMs(M.lag), 'on average'], ['Relay queries on the database', M.queries, 20, M.queries > 5 ? 'bad' : 'ref', labBig(M.queries)+' /s'], ['Extra writes to mark rows sent', M.marks, 5000, M.marks > 1000 ? 'bad' : 'ref', labBig(M.marks)+' /s']], 'Normal running')
      + (S.down ? labBars([['Events waiting when it returns', M.backlog, Math.max(M.backlog, 1), 'ref', labBig(M.backlog)], ['Time to catch up', M.catchup, Math.max(M.catchup, 1), M.catchup > 600 ? 'bad' : 'ref', labMs(M.catchup*1000)], ['Database log kept on disk', M.wal, 2e11, M.wal > 5e10 ? 'bad' : 'ref', labBytes(M.wal), S.how==='cdc' ? 'held by the replication slot' : 'none: rows wait in the table']], `After ${labMs(S.down*1000)} down`) : '')
      + labNote(this.note);
  },
  nums: (S, M)=>[['Event lag', labMs(M.lag), M.lag > 200 ? 'bad' : 'good'], ['Load on the database', M.queries || M.marks ? `${labBig(M.queries + M.marks)} ops/s` : 'reads the log only'], ['Per-order order kept', M.reorder ? 'no' : 'yes', M.reorder ? 'bad' : 'good'], ['Log held after an outage', labBytes(M.wal), M.wal > 5e10 ? 'bad' : '']],
  say(S, M){
    if(M.wal > 5e10) return `The CDC reader was down for ${labMs(S.down*1000)}. The database must keep every byte of log it has not read: **${labBytes(M.wal)}**. Monitor replication-slot lag, or the database disk fills up.`;
    if(M.reorder) return 'Three relays grab rows independently, so "order paid" can be published before "order created" for the same order. Partition relays by order ID, or have one relay per partition.';
    if(S.how==='cdc') return `CDC reads the committed changes from the log about ${labMs(M.lag)} later, with no polling queries and no "mark sent" writes. The cost: another system to run, and log retention to watch.`;
    return `Polling every ${labMs(S.every)} delays events by ${labMs(M.lag)} on average and costs ${labBig(M.queries)} queries a second plus ${labBig(M.marks)} updates to mark rows sent. Simple, and good enough for many systems.`;
  },
  goals: [
    {text:'Publish events within **100 ms** without any polling queries.', test:(S,M)=> M.lag <= 100 && M.queries===0, win:'CDC reads the log, so it is fast and adds no queries.'},
    {text:'Leave the CDC reader down for **6 hours** and see how much log the database must keep.', test:(S,M)=> S.how==='cdc' && S.down===21600, win:'A stuck replication slot is a classic way to fill a database disk.'},
    {text:'Use several relays and break the order of events for one order.', test:(S,M)=> M.reorder, win:'Parallel relays need partitioning by key to keep per-key order.'},
  ],
},

/* ---------- Delivery guarantees ---------- */
delivery: {
  intro: 'A consumer processes order events from a log. Consumers crash now and then. Choose when it acknowledges, whether it deduplicates and how events are partitioned, and count what goes wrong in a day.',
  note: 'Model: 1,000,000 events a day. Assumption, stated: a consumer crashes once per 10,000 events, half the time before it finished processing and half after processing but before acknowledging. Acknowledging first loses the event in the first case; acknowledging after processing redelivers it in both cases, and in the second the effect happens twice. Deduplicating stores the event ID in the same transaction as the effect, so a redelivered event is skipped. With events spread at random over 3 partitions, two consecutive updates of the same order land on different partitions 2 times in 3; assumption: half of those are processed in the wrong order. A version check ignores an update older than the stored version.',
  init: ()=>({ack:'after', dedupe:false, part:'key', version:false}),
  controls: S=> labSeg('ack','Acknowledge the event',[['before','Before processing (at most once)'],['after','After processing (at least once)']],S.ack)
    + labSeg('dedupe','Remember processed event IDs',[[false,'No'],[true,'Yes, in the same transaction']],S.dedupe)
    + labSeg('part','Partition events by',[['key','Order ID'],['random','Nothing (round robin)']],S.part)
    + labSeg('version','Ignore updates older than the stored version',[[false,'No'],[true,'Yes']],S.version),
  model(S){
    const n = 1e6, crashes = n/1e4, half = crashes/2;
    const lost = S.ack==='before' ? half : 0;
    const dup = S.ack==='after' && !S.dedupe ? half : 0;
    const pairs = n/2;                                      /* consecutive updates to the same order */
    const swapped = S.part==='random' ? pairs*(2/3)*.5 : 0, wrong = S.version ? 0 : swapped;
    const name = lost ? 'at most once' : dup ? 'at least once' : 'effectively once';
    return {crashes, lost, dup, swapped, wrong, name};
  },
  view(S, M){
    return labBars([['Events lost', M.lost, 100, M.lost ? 'bad' : 'good', labBig(M.lost)], ['Events applied twice', M.dup, 100, M.dup ? 'bad' : 'good', labBig(M.dup)], ['Updates applied in the wrong order', M.wrong, Math.max(M.swapped, 1), M.wrong ? 'bad' : 'good', labBig(M.wrong), M.swapped && !M.wrong ? `${labBig(M.swapped)} arrived late and were ignored` : '']], 'One day: 1,000,000 events, ' + labBig(M.crashes) + ' consumer crashes')
      + labNote(this.note);
  },
  nums: (S, M)=>[['Guarantee', M.name, M.name==='effectively once' ? 'good' : 'bad'], ['Lost a day', labBig(M.lost), M.lost ? 'bad' : 'good'], ['Duplicates a day', labBig(M.dup), M.dup ? 'bad' : 'good'], ['Out of order a day', labBig(M.wrong), M.wrong ? 'bad' : 'good']],
  say(S, M){
    if(M.lost) return `Acknowledging first means a crash mid-processing loses the event: **${labBig(M.lost)}** a day vanish without a trace. Only acceptable for data you can afford to lose, like some metrics.`;
    if(M.dup) return `Acknowledging after processing never loses an event, but a crash between the effect and the acknowledgement repeats it: **${labBig(M.dup)}** duplicates a day. Every at-least-once consumer must be idempotent.`;
    if(M.wrong) return `Events of the same order go to different partitions and are processed in parallel, so about **${labBig(M.wrong)}** updates a day land in the wrong order (a "paid" overwritten by an older "created"). Partition by order ID, or check versions.`;
    return 'No loss, no visible duplicates, no stale overwrites: at-least-once delivery plus an idempotent, version-checking consumer. This is what "exactly once" means in practice.';
  },
  goals: [
    {text:'Lose events by acknowledging too early.', test:(S,M)=> M.lost > 0, win:'At most once: fast and simple, and it drops data on crashes.'},
    {text:'Lose nothing **and** apply nothing twice.', test:(S,M)=> !M.lost && !M.dup, win:'At-least-once delivery plus deduplication in the same transaction: effectively once.'},
    {text:'Spread events at random and fix the ordering **without** partitioning by order ID.', test:(S,M)=> S.part==='random' && M.swapped > 0 && M.wrong===0, win:'Versions let a consumer ignore updates that arrive after newer ones.'},
  ],
},
});
