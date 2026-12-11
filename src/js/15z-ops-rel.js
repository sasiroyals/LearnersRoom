/* 15z-ops-rel.js: Operate it scenarios for the Application architecture and Reliability chapters (CQRS, event
   sourcing, multi-tenancy, sessions and tokens, authorization, disaster recovery, fault tolerance, idempotency,
   network security, observability, SLOs). Each runs on the chapter's own lab through 15y-oplab.js. */
import { OPLAB, opN0 as n0, opMs as ms } from './15y-oplab.js';

/* ---------- CQRS ---------- */
OPLAB.cqrs = {
  lab: 'cqrs', scene: 'A sale will multiply product-page reads by twenty',
  start(S){ S.reads = 1000; },
  beats: {
    problem: {h: 'Four joins per page view', body: [
      'Each product page joins four tables (product, prices, stock, reviews). At today\'s **1,000** reads a second the database is at 43% CPU. The sale is forecast at **20,000** reads a second; writes stay at about 200 a second.',
      'Shoppers must never see a stale price or stock count. Find a way to serve the sale from the same data.']},
    observe: {h: 'Sale traffic, same model', body: ['Raise reads to **20,000** a second with the one normalised model.'],
      goalText: 'Push 20,000 reads a second through the normalised model and saturate the database.',
      goal: (S, M)=> S.mode==='one' && S.reads===20000 && M.cpu > 1, won: 'Every read repeats the same four joins: the database would need seven times its CPU.'},
    experiment: {h: 'A separate read store', body: ['Move reads to a **separate read store** fed by events from the write side.'],
      goalText: 'Take every read off the main database and see reads go stale.',
      goal: (S, M)=> S.mode==='separate' && M.lag > 0, won: 'The main database is nearly idle, but the read store trails the writes, so a price change shows up late.'},
    concept: {h: 'Command Query Responsibility Segregation', body: ['CQRS gives writes and reads different models: writes stay normalised and validated, reads get data already shaped for the screen.'],
      list: ['Read model in the same database, updated in the same transaction: fresh, cheaper reads, costlier writes.', 'Separate read store fed asynchronously: scales reads far, but eventually consistent.', 'Worth it when reads vastly outnumber writes and need a different shape.', 'Not free: two models to keep in step.']},
    why: {h: 'Why the same-database view stays fresh', body: ['Updating the view inside the write\'s transaction means a read can never see the product before its view changed. Writes cost a little more; there are only 200 a second.'],
      live: (S, M)=> `<p>Now: <b>${{one: 'one normalised model', views: 'a read model in the same database', separate: 'a separate read store'}[S.mode]}</b> at ${n0(S.reads)} reads a second: database CPU <b>${Math.round(M.cpu*100)}%</b>, read ${ms(M.readMs)}, write ${ms(M.writeMs)}, stale for up to <b>${M.lag ? ms(M.lag) : 'never'}</b>.</p>`},
    challenge: {h: 'The sale, fresh', body: ['Serve **20,000** reads a second with the database under **70%** CPU and **no** stale reads.'],
      goalText: '20,000 reads a second, database under 70%, no stale reads.',
      goal: (S, M)=> S.reads===20000 && M.cpu < .7 && !M.lag, won: 'A read model updated in the write transaction: cheap lookups, always fresh.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'What does CQRS separate?', o: ['Users and admins', 'The model for writes and the model for reads', 'Two databases always'], a: 1},
      {q: 'An asynchronous read store gives up?', o: ['Freshness: reads can trail writes', 'Durability', 'Writes'], a: 0},
      {q: 'When is CQRS worth its cost?', o: ['Always', 'When reads far outnumber writes and need a different shape', 'Never'], a: 1}]},
    takeaway: {h: 'Takeaway', body: ['Shape read models for the screens that need them; keep them in the write transaction when staleness is unacceptable, and move them out only when you can accept lag.'],
      say: 'For product pages I keep a denormalised read model updated in the same transaction as writes, so reads are single lookups and never stale; a separate store comes later if reads outgrow the database.'},
  },
  via: {observe: [['seg', 'reads', 20000]], experiment: [['seg', 'mode', 'separate']], challenge: [['seg', 'mode', 'views']]},
};

/* ---------- Event sourcing ---------- */
OPLAB['event-sourcing'] = {
  lab: 'events', scene: 'Old business accounts take ten seconds to open',
  start(){},
  beats: {
    problem: {h: 'Every change, kept', body: [
      'The ledger stores each account as the list of **every event** that changed it, which auditors love. A balance is computed by replaying them.',
      'New accounts open instantly. Business accounts with a **million** events take about **10 s** to load, and the team needs those under **10 ms** without giving up the history.']},
    observe: {h: 'Load a busy account', body: ['Load an account with **1,000,000** events and no snapshots.'],
      goalText: 'Load an account with 1,000,000 events and no snapshots.',
      goal: (S, M)=> S.n===1e6 && !S.snap && M.load > 1000, won: 'Ten microseconds per event adds up: ten seconds to compute one balance.'},
    experiment: {h: 'Occasional snapshots', body: ['Keep a **snapshot** every **10,000** events.'],
      goalText: 'With snapshots every 10,000 events, load the busy account under 100 ms.',
      goal: (S, M)=> S.n===1e6 && S.snap===10000 && M.load < 100, won: 'Load the latest snapshot, then replay only the events after it.'},
    concept: {h: 'Events as the source of truth', body: ['In event sourcing the event log is the data; current state is derived by replaying it.'],
      list: ['Full audit history and the ability to rebuild any past state.', 'Snapshots bound the replay: load time ≈ round trip + events since the snapshot.', 'Read models (projections) are built by replaying events; a new one replays the whole history.', 'Events are forever: design them carefully and version them.']},
    why: {h: 'Why snapshots do not lose history', body: ['A snapshot is a cache of the state at one point. The events stay; you can always replay from the start or from any snapshot.'],
      live: (S, M)=> `<p>Now: ${n0(S.n)} events, snapshot ${S.snap ? `every ${n0(S.snap)}` : 'never'}: load <b>${ms(M.load)}</b> (replays ${n0(M.tail)} events); rebuilding a read model from everything takes <b>${ms(M.rebuild*1000)}</b>.</p>`},
    challenge: {h: 'Under 10 ms', body: ['Load the account with **1,000,000** events in under **10 ms**, keeping every event.'],
      goalText: '1,000,000 events, load under 10 ms.',
      goal: (S, M)=> S.n===1e6 && M.load < 10, won: 'Frequent snapshots: a round trip plus a few dozen events.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'In event sourcing, what is the source of truth?', o: ['The current balance', 'The log of events', 'The cache'], a: 1},
      {q: 'What do snapshots change?', o: ['How many events are kept', 'How many events must be replayed to load', 'Event order'], a: 1},
      {q: 'What is expensive when you add a new read model?', o: ['Nothing', 'Replaying the whole history to build it', 'Deleting events'], a: 1}]},
    takeaway: {h: 'Takeaway', body: ['Event sourcing gives history and rebuildability; bound load time with snapshots, and plan for full replays when adding projections.'],
      say: 'The ledger is an append-only event store with snapshots every hundred events per account, so loading replays a handful; projections for queries are built and rebuilt from the log.'},
  },
  via: {observe: [['seg', 'n', 1e6]], experiment: [['seg', 'snap', 10000]], challenge: [['seg', 'snap', 100]]},
};

/* ---------- Multi-tenancy ---------- */
OPLAB['multi-tenancy'] = {
  lab: 'tenancy', scene: 'One customer\'s year-end report slowed every other customer',
  start(){},
  beats: {
    problem: {h: 'Noisy neighbours', body: [
      'A business app serves **10,000** customer companies from shared tables. On 31 December one large customer ran year-end reports and every other customer\'s pages crawled. Sales expects **100,000** tenants next year, and enterprise customers ask for isolation.',
      'Pick how tenant data is separated so it stays affordable to run.']},
    observe: {h: 'A database each?', body: ['Plan for **100,000** tenants and give **each one its own database**.'],
      goalText: 'Give 100,000 tenants a database each and count what you must run.',
      goal: (S, M)=> S.n===100000 && S.how==='db' && M.dbs >= 100000, won: 'Perfect isolation, but 100,000 databases to patch, back up and migrate on every release.'},
    experiment: {h: 'Shared, with limits', body: ['Back to **shared tables**, but give each tenant **limits** (rate and query quotas).'],
      goalText: 'Serve 100,000 tenants on under 10 databases with no noisy neighbour.',
      goal: (S, M)=> S.n===100000 && M.dbs < 10 && M.noisy===1, won: 'Per-tenant quotas stop one tenant from using everyone\'s capacity.'},
    concept: {h: 'Isolation models', body: ['Tenancy is a trade between isolation, cost and how hard schema changes are.'],
      list: ['Shared tables with tenant_id: cheapest; enforce with row-level security.', 'Schema per tenant: some isolation; thousands of schemas to migrate.', 'Database per tenant: strongest isolation; cost and operations grow with tenants.', 'Hybrid: shared for the many small tenants, dedicated for the few large ones.', 'Limits per tenant, whatever the model.']},
    why: {h: 'Why a forgotten filter is the real risk', body: ['In shared tables, one query missing "WHERE tenant_id = ?" shows another company\'s data. Row-level security makes the database apply the filter even when code forgets.'],
      live: (S, M)=> `<p>Now: <b>${S.how}</b> for ${n0(S.n)} tenants, limits <b>${S.limits ? 'on' : 'off'}</b>: ${n0(M.dbs)} database${M.dbs===1 ? '' : 's'}, ${n0(M.migrations)} schema changes per release, about $${n0(M.cost)} a month, noisy neighbour <b>${M.noisy===1 ? 'contained' : 'hurts others'}</b>.</p>`},
    challenge: {h: 'Isolate the big ones', body: ['At **100,000** tenants, give the largest customers their own databases, keep schema changes under **2,000** per release, and no noisy neighbour.'],
      goalText: 'Hybrid at 100,000 tenants, under 2,000 schema changes, no noisy neighbour.',
      goal: (S, M)=> S.how==='hybrid' && S.n===100000 && M.migrations < 2000 && M.noisy===1, won: 'Shared tables for most, dedicated databases for the few who need and pay for it.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'What does row-level security protect against?', o: ['Slow queries', 'A query that forgets the tenant filter', 'Disk failure'], a: 1},
      {q: 'Main cost of a database per tenant at 100,000 tenants?', o: ['Running and migrating 100,000 databases', 'Weaker isolation', 'Slower reads'], a: 0},
      {q: 'What stops a noisy neighbour in shared tables?', o: ['Per-tenant rate and query limits', 'A bigger index', 'Nothing can'], a: 0}]},
    takeaway: {h: 'Takeaway', body: ['Start shared with tenant_id, row-level security and per-tenant limits; move the largest tenants to dedicated resources.'],
      say: 'Small tenants share tables keyed by tenant_id with Postgres row-level security and per-tenant quotas; enterprise tenants get their own database, so we run about a thousand databases instead of a hundred thousand.'},
  },
  via: {observe: [['seg', 'n', 100000], ['seg', 'how', 'db']], experiment: [['seg', 'how', 'shared'], ['seg', 'limits', true]], challenge: [['seg', 'how', 'hybrid']]},
};

/* ---------- Authentication and sessions ---------- */
OPLAB['auth-sessions'] = {
  lab: 'jwt', scene: 'A stolen laptop: the student logged out, the thief stayed in',
  start(S){ S.how = 'jwt24'; },
  beats: {
    problem: {h: 'Logout that does not log out', body: [
      'A student\'s laptop was stolen. They logged out from their phone, but the thief kept using the site for most of a day. Each request carries a signed token valid for **24 hours**, and the gateway handles **100,000** requests a second.',
      'Make a stolen token useless quickly, without a database lookup on every request.']},
    observe: {h: 'Try to forge a token', body: ['First, check the signature works: change the role to **admin** in the token.'],
      goalText: 'Change the role to admin and see the gateway reject the token.',
      goal: (S, M)=> S.tamper && M.tok && M.tok.valid===false, won: 'Any change to the payload breaks the HMAC signature. Forgery is not the problem; lifetime is.'},
    experiment: {h: 'Server sessions', body: ['Switch to **server sessions**: each request looks up its session in a store.'],
      goalText: 'Use server sessions and see a store lookup on every request.',
      goal: (S, M)=> S.how==='session' && M.lookups >= 100000, won: 'Logout is instant, but the session store must answer 100,000 lookups a second.'},
    concept: {h: 'Sessions and tokens', body: ['Either the server remembers who you are (a session), or you carry a signed statement (a token) the server can check alone.'],
      list: ['Session ID in a cookie: revoked instantly; a lookup per request.', 'JWT: checked with a key, no lookup; valid until it expires.', 'Short access tokens (e.g. 15 min) plus a refresh token kept server-side.', 'Logout revokes the refresh token; the access token dies within minutes.', 'Signatures stop tampering, not theft.']},
    why: {h: 'Why short tokens fix the laptop', body: ['The thief\'s access token expires within 15 minutes. To get a new one they need the refresh token, which logout revoked on the server.'],
      live: (S, M)=> `<p>Now: <b>${{session: 'server sessions', jwt15: '15-minute tokens + refresh', jwt24: '24-hour tokens'}[S.how]}</b>: ${n0(M.lookups)} store lookups a second, ${n0(M.refresh)} refreshes a second, a stolen token works after logout for <b>${M.stolen ? ms(M.stolen*1000) : 'no time at all'}</b>.</p>`},
    challenge: {h: 'Fast and revocable', body: ['Get **zero** lookups per request and a stolen token useless within **15 minutes** of logout.'],
      goalText: 'No per-request lookups, revocation within 15 minutes.',
      goal: (S, M)=> S.how==='jwt15' && !M.lookups && M.stolen <= 900, won: 'Short access tokens checked by signature; the refresh token is the only thing the server stores and revokes.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'What does a JWT signature prevent?', o: ['Theft', 'Changing the token without the key', 'Expiry'], a: 1},
      {q: 'How is a 15-minute access token "revoked" at logout?', o: ['It cannot be; the refresh token is revoked and the access token expires', 'The browser deletes it everywhere', 'DNS'], a: 0},
      {q: 'Main cost of server sessions at scale?', o: ['A store lookup on every request', 'Weak security', 'Large cookies'], a: 0}]},
    takeaway: {h: 'Takeaway', body: ['Use short-lived access tokens checked by signature and server-side refresh tokens you can revoke; keep tokens in HttpOnly cookies.'],
      say: 'Access tokens live 15 minutes and are verified at the gateway with no lookup; refresh tokens are stored server-side in an HttpOnly cookie and revoked at logout, so a stolen token dies within minutes.'},
  },
  via: {observe: [['act', 'tamper'], ['wait', 1500]], experiment: [['seg', 'how', 'session']], challenge: [['seg', 'how', 'jwt15']]},
};

/* ---------- Authorization ---------- */
OPLAB.authorization = {
  lab: 'authz', scene: 'A customer read someone else\'s invoice by changing a number in the URL',
  start(){},
  beats: {
    problem: {h: 'Invoice 1042', body: [
      'A customer changed /invoices/1041 to /invoices/1042 and saw another company\'s invoice. The invoices API only checks that the caller is **logged in**. The email service\'s token can also do anything, including delete invoices.',
      'Six real requests hit the API. Make every allow and deny decision right.']},
    observe: {h: 'Roles', body: ['Decide by **role** (customer, support, admin).'],
      goalText: 'With roles, see a customer still read another customer\'s invoice.',
      goal: (S, M)=> S.how==='role' && M.idor, won: 'Customers may read invoices, but roles do not say whose: the hole stays open.'},
    experiment: {h: 'Ownership', body: ['Add **ownership**: a customer may only read their own invoices.'],
      goalText: 'Close the read-someone-else\'s-invoice hole.',
      goal: (S, M)=> !M.idor && M.wrong > 0, won: 'The ID swap is refused. Some decisions are still wrong.'},
    concept: {h: 'Who may do what, to which thing', body: ['Authentication says who you are. Authorization decides whether this caller may do this action on this resource.'],
      list: ['RBAC: permissions by role.', 'Ownership checks: the resource\'s owner must match the caller (stops IDOR).', 'ABAC / policies: rules over user, resource and context attributes.', 'Service identities get least privilege: scoped tokens that do one job.', 'Decide on the server, for every request; never trust the URL.']},
    why: {h: 'Why the email service needs a scope', body: ['If the email service\'s token is stolen or the service is buggy, a broad token can delete invoices. A token scoped to "read invoices" limits the damage.'],
      live: (S, M)=> `<p>Now: deciding by <b>${{login: 'logged in', role: 'role', owner: 'role + ownership', policy: 'policy'}[S.how]}</b>, email service token <b>${S.scope}</b>: <b>${M.wrong}</b> wrong decision${M.wrong===1 ? '' : 's'} of 6; ID swap ${M.idor ? '<b>works</b>' : 'refused'}.</p>`},
    challenge: {h: 'All six right', body: ['Make **every** decision right, including what the email service may do.'],
      goalText: 'All six requests decided correctly.',
      goal: (S, M)=> M.wrong===0, won: 'A policy covering ownership and context, and a scoped token for the email service.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Changing an ID in the URL shows someone else\'s data. What is missing?', o: ['Authentication', 'An ownership (object-level) authorization check', 'HTTPS'], a: 1},
      {q: 'Least privilege for a service means?', o: ['A token that can do only what that service needs', 'No token', 'An admin token'], a: 0},
      {q: 'Where must authorization be enforced?', o: ['In the app\'s menu', 'On the server, for every request', 'In the URL'], a: 1}]},
    takeaway: {h: 'Takeaway', body: ['Check on the server who the caller is, what they may do, and whether they own the resource; give services scoped tokens.'],
      say: 'Every invoice request goes through a policy check (role, ownership, context) in the API, and internal services use narrowly scoped tokens, so an ID swap or a leaked service token can do little.'},
  },
  via: {observe: [['seg', 'how', 'role']], experiment: [['seg', 'how', 'owner']], challenge: [['seg', 'how', 'policy'], ['seg', 'scope', 'scoped']]},
};

/* ---------- Disaster recovery ---------- */
OPLAB['disaster-recovery'] = {
  lab: 'dr', scene: 'The board asks: what if our region goes down for a day?',
  start(){},
  beats: {
    problem: {h: 'RPO and RTO, in numbers', body: [
      'A cloud region had a day-long outage last year and took competitors offline. The board wants two numbers for the 10 TB order database: how much data we would lose (**RPO**) and how long we would be down (**RTO**).',
      'Their targets: lose under **1 minute** of data, be back within **1 hour**, at the lowest standing cost.']},
    observe: {h: 'Restore from backups', body: ['Our plan today is backups. Set the database to **10 TB**.'],
      goalText: 'Recover 10 TB from backups and see an RTO of many hours.',
      goal: (S, M)=> S.size===10000 && S.how==='backup' && M.rto > 600, won: 'Provision a region, then restore 10 TB at 200 MB/s: most of a day.'},
    experiment: {h: 'Active-active', body: ['Try running **active-active** in two regions.'],
      goalText: 'Recover in under 5 minutes and see the standing cost.',
      goal: (S, M)=> S.how==='active' && M.rto < 5 && M.cost >= 2, won: 'Almost no downtime, at about twice the cost every month.'},
    concept: {h: 'Four strategies', body: ['DR strategies trade standing cost against data loss and recovery time.'],
      list: ['Backup and restore: cheapest; hours of RTO, minutes of RPO.', 'Pilot light: data replicated continuously, servers off: minutes of RPO-free data, tens of minutes to start.', 'Warm standby: a small copy running, scaled up on failover.', 'Active-active: both regions serve; seconds, about double cost.', 'Test failovers regularly, or the RTO is a guess.']},
    why: {h: 'Why replication fixes RPO but not RTO', body: ['Continuous replication keeps the data current in the other region (seconds of loss). Recovery time then depends on how much must be started and scaled before users can come back.'],
      live: (S, M)=> `<p>Now: <b>${{backup: 'backup and restore', pilot: 'pilot light', warm: 'warm standby', active: 'active-active'}[S.how]}</b> for ${n0(S.size/1000)} TB: lose up to <b>${M.rpo < 1 ? Math.round(M.rpo*60)+' s' : M.rpo+' min'}</b>, back in <b>${ms(M.rto*60000)}</b>, standing cost <b>${M.cost.toFixed(2)}×</b>.</p>`},
    challenge: {h: 'The board\'s targets, cheaply', body: ['For the **10 TB** database: lose under **1 minute** of data, recover within **1 hour**, at a standing cost of at most **1.2×**.'],
      goalText: '10 TB: RPO under 1 minute, RTO within 1 hour, cost at most 1.2×.',
      goal: (S, M)=> S.size===10000 && M.rpo < 1 && M.rto <= 60 && M.cost <= 1.2, won: 'Pilot light: replicated data, servers started from templates when needed.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'RPO measures?', o: ['How long you are down', 'How much data you can lose', 'Cost'], a: 1},
      {q: 'Cheapest way to get RPO under a minute?', o: ['Nightly backups', 'Continuous replication to another region (pilot light)', 'Bigger disks'], a: 1},
      {q: 'Why test failovers?', o: ['Auditors like it', 'An untested plan\'s RTO is unknown', 'It is free'], a: 1}]},
    takeaway: {h: 'Takeaway', body: ['Set RPO and RTO with the business, pick the cheapest strategy that meets them, and test the failover.'],
      say: 'With an RPO of a minute and an RTO of an hour I use pilot light: cross-region database replication, infrastructure as code to start the app tier, and a quarterly failover drill.'},
  },
  via: {observe: [['seg', 'size', 10000]], experiment: [['seg', 'how', 'active']], challenge: [['seg', 'how', 'pilot']]},
};

/* ---------- Fault tolerance ---------- */
OPLAB['fault-tolerance'] = {
  lab: 'breaker', scene: 'Recommendations hung, and the whole shop went down with them',
  start(){},
  beats: {
    problem: {h: 'A side box took the site down', body: [
      'The product page calls a **recommendations** service for the "you may also like" box. Last week that service hung. Product pages waited 30 s for it, every one of our **200** web threads filled up, and the whole shop returned errors.',
      'Make a broken dependency cost only its own box, not the page.']},
    observe: {h: 'Replay the hang', body: ['Make recommendations **hang** with the 30 s timeout.'],
      goalText: 'Make recommendations hang and see the site run out of threads.',
      goal: (S, M)=> S.health==='hang' && M.full, won: 'Each page holds a thread for 30 s; 100 pages a second need 3,000 threads. We have 200.'},
    experiment: {h: 'Retries on a struggling service', body: ['Make it **slow** instead, with a **2 s** timeout and **3 retries**.'],
      goalText: 'With 3 retries against a struggling service, see 400 calls a second.',
      goal: (S, M)=> S.retries===3 && M.calls >= 400, won: 'Retries multiply the load on a service that is already struggling: a retry storm.'},
    concept: {h: 'Timeouts, breakers and fallbacks', body: ['A dependency will fail; plan what the page does when it does.'],
      list: ['Timeouts: never wait longer than the result is worth.', 'Circuit breaker: after repeated failures, stop calling for a while, then probe.', 'Fallback: show something useful (popular items) instead of failing the page.', 'Bulkheads: limit how many threads one dependency may hold.', 'Retries only with backoff, a budget, and never stacked at every layer.']},
    why: {h: 'Why a breaker helps the broken service too', body: ['While open, the breaker sends no traffic, so the struggling service gets room to recover instead of a growing pile of retries.'],
      live: (S, M)=> `<p>Now: recommendations <b>${S.health}</b>, timeout ${ms(S.timeout)}, ${S.retries} retries, breaker <b>${S.breaker==='on' ? (S.open ? 'open' : 'closed') : 'off'}</b>, fallback <b>${S.fallback}</b>: ${M.threads >= 200 ? '<b>all</b>' : n0(M.threads)} threads busy, <b>${Math.round(M.err*100)}%</b> of pages fail, ${n0(M.calls)} calls a second.</p>`},
    challenge: {h: 'Hang-proof product pages', body: ['With recommendations **hanging**: every page view works, and a **circuit breaker** has stopped calling the broken service.'],
      goalText: 'Recommendations hang: no failed page views, breaker open, at most 1 call a second.',
      goal: (S, M)=> S.health==='hang' && M.err===0 && S.open && M.calls <= 1, won: 'Short timeout, fallback box, breaker open: shoppers barely notice.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Why did a hanging side service take the whole site down?', o: ['It used the database', 'Pages waited on it and used up every thread', 'DNS failed'], a: 1},
      {q: 'What does an open circuit breaker do?', o: ['Retries faster', 'Stops calling the failing service for a while', 'Restarts it'], a: 1},
      {q: 'Retries against an overloaded service can?', o: ['Fix it', 'Multiply its load (a retry storm)', 'Nothing'], a: 1}]},
    takeaway: {h: 'Takeaway', body: ['Give every dependency a short timeout, a fallback, and a circuit breaker; retry sparingly.'],
      say: 'Optional dependencies get a tight timeout, a circuit breaker and a fallback (popular items), with a bulkhead on threads, so a hung recommendations service degrades one box instead of the page.'},
  },
  via: {observe: [['seg', 'health', 'hang']], experiment: [['seg', 'health', 'slow'], ['seg', 'timeout', 2000], ['seg', 'retries', 3], ['wait', 1500]],
    challenge: [['seg', 'health', 'hang'], ['seg', 'retries', 0], ['seg', 'timeout', 200], ['seg', 'fallback', 'on'], ['seg', 'breaker', 'on'], ['wait', 8000]]},
};

/* ---------- Idempotency ---------- */
OPLAB.idempotency = {
  lab: 'idem', scene: 'Shoppers on trains are charged twice',
  start(){},
  beats: {
    problem: {h: '$80 for a $40 order', body: [
      'The app retries a payment request when it hears nothing back. On bad mobile networks the **reply** is sometimes lost after the card was charged, so the retry charges again. Support refunds dozens of double charges a week.',
      'Some shoppers also double-click **Pay**. Make every order charge exactly once and show the right result.']},
    observe: {h: 'Lose the reply', body: ['Press **Pay $40** with the reply lost, retries on, no key.'],
      goalText: 'Lose the reply with retries and no key, and charge the card twice.',
      goal: S=> S.runs[0] && S.runs[0].charged > 1, won: 'The first request charged; its reply was lost; the retry looked like a new payment.'},
    experiment: {h: 'Turn retries off?', body: ['Turn **retries off** and pay again.'],
      goalText: 'With retries off and the reply lost: charged once, but the shopper sees an error.',
      goal: S=> S.retry==='off' && S.runs[0] && S.runs[0].charged===1 && !S.runs[0].ok, won: 'No double charge, but the shopper thinks it failed and may pay again elsewhere.'},
    concept: {h: 'Idempotency keys', body: ['The client makes one key per intended action and sends it with every try. The server stores the result under the key and returns it for repeats.'],
      list: ['Key per order, not per request.', 'Store key and result in the same transaction as the charge.', 'A repeat with the same key returns the first result, with no new effect.', 'Keys expire after a sensible window (e.g. 24 hours).', 'The same idea protects against double-clicks.']},
    why: {h: 'Why retries are needed anyway', body: ['A lost reply leaves the client not knowing. Without retries it must guess; with retries and a key it can ask again safely and get the real answer.'],
      live: S=> S.runs[0] ? `<p>Last payment: reply ${S.lose==='reply' ? 'lost' : S.lose==='req' ? 'request lost' : 'fine'}, retries <b>${S.retry}</b>, key <b>${S.key}</b>: card charged <b>${S.runs[0].charged}</b> time${S.runs[0].charged===1 ? '' : 's'}, app shows <b>${S.runs[0].ok ? 'paid' : 'an error'}</b>.</p>` : '<p>Press <b>Pay $40</b> to send a payment.</p>'},
    challenge: {h: 'Retry-safe, click-safe', body: ['With the reply lost and **retries on**, **double-click Pay** and still charge exactly once, with the app showing "paid".'],
      goalText: 'Reply lost, retries on, double-click: charged once, app shows paid.',
      goal: S=> S.key==='on' && S.retry==='on' && S.lose==='reply' && S.runs[0] && S.runs[0].dbl && S.runs[0].charged===1 && S.runs[0].ok, won: 'Every try carries the order\'s key; the server charges once and replays the result.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'The reply to a payment is lost. What does the client know?', o: ['It failed', 'Nothing for sure', 'It succeeded'], a: 1},
      {q: 'Where should the idempotency key come from?', o: ['The server, after charging', 'The client, once per intended payment', 'A random value per retry'], a: 1},
      {q: 'A repeat request with a known key should?', o: ['Charge again', 'Return the stored result of the first', 'Return 500'], a: 1}]},
    takeaway: {h: 'Takeaway', body: ['Retry unknown outcomes, and make the operation idempotent with a client-generated key stored with the result.'],
      say: 'The client sends an Idempotency-Key per checkout; the payment service stores the key with the charge result in one transaction and returns that result for any repeat, so retries and double-clicks charge once.'},
  },
  via: {observe: [['act', 'pay']], experiment: [['seg', 'retry', 'off'], ['act', 'pay']], challenge: [['seg', 'retry', 'on'], ['seg', 'key', 'on'], ['act', 'double']]},
};

/* ---------- Network security ---------- */
OPLAB['network-security'] = {
  lab: 'netsec', scene: 'An enterprise customer\'s penetration test found five ways in',
  start(){},
  beats: {
    problem: {h: 'Five open paths', body: [
      'A large customer will sign only after a clean penetration test. The report lists five attack paths: the database is reachable from the internet, SSH is open to the world, services can talk to anything, and search builds SQL from strings.',
      'Close every path before the retest, and understand which control closes which.']},
    observe: {h: 'Hide the database', body: ['Move the database to a **private subnet**, changing nothing else.'],
      goalText: 'Hide the database from the internet and see fewer attack paths open.',
      goal: (S, M)=> S.subnet==='private' && M.open < 5, won: 'No route from the internet to the database, whatever its port rules say.'},
    experiment: {h: 'A WAF in front', body: ['Turn on a **web application firewall** but keep SQL built from strings.'],
      goalText: 'With a WAF and string-built SQL, see attack paths still open.',
      goal: (S, M)=> S.waf && S.sql==='string' && M.open > 0, won: 'A WAF blocks known patterns; a new encoding of the same injection can still get through.'},
    concept: {h: 'Defence in depth', body: ['Each layer stops a different attack, and none is enough alone.'],
      list: ['Private subnets: no route from the internet to data stores.', 'Least-privilege security groups: each tier reaches only the next, on its port.', 'No SSH open to the world: use a bastion or session manager.', 'WAF: filters common attacks at the edge.', 'Parameterised queries: make SQL injection impossible in the code.']},
    why: {h: 'Why parameters beat filters', body: ['A filter guesses what an attack looks like. A parameterised query never treats input as SQL at all, so there is nothing to guess.'],
      live: (S, M)=> `<p>Now: database in a <b>${S.subnet}</b> subnet, security groups <b>${S.sg==='least' ? 'least privilege' : 'open'}</b>, WAF <b>${S.waf ? 'on' : 'off'}</b>, SQL <b>${S.sql==='params' ? 'parameterised' : 'built from strings'}</b>: <b>${M.open}</b> attack path${M.open===1 ? '' : 's'} open.</p>`},
    challenge: {h: 'A clean retest', body: ['Close **every** attack path.'],
      goalText: 'No attack paths open.',
      goal: (S, M)=> M.open===0, won: 'Network, access rules, edge filtering and safe code: each path is blocked by the control built for it.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'What makes SQL injection impossible rather than unlikely?', o: ['A WAF', 'Parameterised queries', 'A private subnet'], a: 1},
      {q: 'How should engineers reach servers?', o: ['SSH open to 0.0.0.0/0', 'Through a bastion or session manager', 'Over HTTP'], a: 1},
      {q: 'A database in a private subnet is reachable from?', o: ['Anywhere', 'Only resources inside the network allowed by its rules', 'Nowhere'], a: 1}]},
    takeaway: {h: 'Takeaway', body: ['Layer the defences: private subnets, least-privilege rules, managed admin access, a WAF, and safe code.'],
      say: 'Data stores live in private subnets, security groups allow only tier-to-tier ports, admin access goes through SSM, a WAF sits on the edge, and all SQL is parameterised.'},
  },
  via: {observe: [['seg', 'subnet', 'private']], experiment: [['seg', 'waf', true]], challenge: [['seg', 'sg', 'least'], ['seg', 'sql', 'params']]},
};

/* ---------- Observability ---------- */
OPLAB.observability = {
  lab: 'slo', scene: 'On-call is paged for blips, and slept through a slow leak',
  start(S){ S.inc = 'outage'; },
  beats: {
    problem: {h: 'Alert fatigue and a missed incident', body: [
      'Checkout alerts when the error rate goes over a fixed threshold. On-call is woken for two-minute blips that do no real harm, and last month a slow leak of errors ran for hours without a page and used a big part of the month\'s error budget.',
      'Replace the alert with one that pages for what matters and nothing else.']},
    observe: {h: 'The slow leak', body: ['With the **threshold** rule, switch the incident to the **slow leak**.'],
      goalText: 'Find an incident the threshold rule never pages for, though it uses over 5% of the budget.',
      goal: (S, M)=> S.rule==='static' && S.inc==='leak' && M.page===null && M.used > .05, won: 'The error rate never crosses the line, but it stays up for hours.'},
    experiment: {h: 'The blip', body: ['Now pick the **blip**.'],
      goalText: 'With the threshold rule, get paged for a blip that uses under 1% of the budget.',
      goal: (S, M)=> S.rule==='static' && S.inc==='blip' && M.page!==null && M.used < .01, won: 'A page at 3 a.m. for something that cost almost nothing.'},
    concept: {h: 'Alert on burn rate', body: ['Burn rate = how fast errors use the month\'s budget compared with "evenly". 1× uses the whole budget in a month; 14× uses 2% in an hour.'],
      list: ['Fast burn (e.g. 14× over an hour and over 5 minutes): page now.', 'Slow burn (e.g. 1× to 6× over hours): open a ticket.', 'Short blips that burn little do neither.', 'Alert on symptoms users feel (errors, latency), not on CPU.']},
    why: {h: 'Why burn rate fits both incidents', body: ['It measures damage to the promise. A blip burns hard but briefly, so the long window does not fill; a leak burns gently but long, so it crosses the ticket threshold.'],
      live: (S, M)=> `<p>Now: <b>${{outage: 'full outage', deploy: 'bad deploy', leak: 'slow leak', blip: 'blip'}[S.inc]}</b>, SLO ${S.slo}%, <b>${S.rule==='burn' ? 'burn-rate' : 'threshold'}</b> rule: budget used <b>${(M.used*100).toFixed(1)}%</b>, page after <b>${M.page===null ? 'never' : M.page+' min'}</b>, ticket after <b>${M.ticket===null ? 'never' : M.ticket+' min'}</b>.</p>`},
    challenge: {h: 'Tickets for leaks', body: ['Switch to **burn-rate** alerts at **99.9%**: the **slow leak** must open a **ticket** without paging anyone.'],
      goalText: 'Burn-rate rule, 99.9%: the slow leak opens a ticket and pages nobody.',
      goal: (S, M)=> S.rule==='burn' && S.slo===99.9 && S.inc==='leak' && M.ticket!==null && M.page===null, won: 'The leak is handled in working hours, and nobody is woken for a blip.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'A burn rate of 1× means?', o: ['The whole month\'s budget is used in exactly a month', 'No errors', 'The service is down'], a: 0},
      {q: 'Why does a fixed threshold miss a slow leak?', o: ['It never crosses the line, even though it lasts hours', 'Thresholds are slow', 'It pages too much'], a: 0},
      {q: 'What should a full outage do under burn-rate alerting?', o: ['Open a ticket', 'Page within minutes', 'Nothing'], a: 1}]},
    takeaway: {h: 'Takeaway', body: ['Alert on SLO burn rate: page for fast burns, ticket for slow ones, and ignore blips that barely touch the budget.'],
      say: 'Alerts come from the SLO: a multi-window burn-rate page at 14× and a ticket at lower sustained burn, so on-call is woken only when the month\'s promise is really at risk.'},
  },
  via: {observe: [['seg', 'inc', 'leak']], experiment: [['seg', 'inc', 'blip']], challenge: [['seg', 'rule', 'burn'], ['seg', 'inc', 'leak']]},
};

/* ---------- SLOs and error budgets ---------- */
OPLAB.slos = {
  lab: 'budget', scene: 'Sales wants to promise 99.99% to an enterprise customer',
  start(){},
  beats: {
    problem: {h: 'Four nines?', body: [
      'An enterprise customer asks for **99.99%** availability in the contract. Last month checkout had a **1-hour** outage, and every checkout request goes through several services in a row.',
      'Find the strictest promise we can actually keep, with numbers the sales team can explain.']},
    observe: {h: 'What 99.99% allows', body: ['Set the SLO to **99.99%** with this month\'s 20-minute outage.'],
      goalText: 'Set 99.99% and see the month\'s outage use more than the whole budget.',
      goal: (S, M)=> S.slo===.9999 && M.used > 1, won: 'Four nines allow about 4 minutes of outage a month: one bad deploy breaks it.'},
    experiment: {h: 'Services in a row', body: ['Back at **99.9%**, make each request depend on **5** services in a row.'],
      goalText: 'See a chain of 5 services make 99.9% impossible to promise.',
      goal: (S, M)=> S.deps===5 && !M.ok, won: 'Availabilities multiply: five services at 99.95% give about 99.75%.'},
    concept: {h: 'SLOs and error budgets', body: ['An SLO is a target for what users experience. Its error budget is the failure it allows, which teams can spend on releases and experiments.'],
      list: ['Budget = (1 − SLO) × 43,200 minutes a month.', '99.9% ≈ 43 min, 99.95% ≈ 22 min, 99.99% ≈ 4 min.', 'Serial dependencies multiply: you cannot promise more than their product.', 'When the budget is spent, slow down releases and fix reliability.']},
    why: {h: 'Why more nines cost so much', body: ['Each extra nine divides the allowed downtime by ten and needs every dependency to be better still. That means redundancy, automation and slower change.'],
      live: (S, M)=> `<p>Now: SLO <b>${(S.slo*100).toFixed(2)}%</b>, ${S.out}-minute outage, ${S.deps} service${S.deps===1 ? '' : 's'} in a row: budget <b>${M.budget.toFixed(1)} min</b>, used <b>${Math.round(M.used*100)}%</b>, best possible ${(M.ceiling*100).toFixed(2)}%, promise <b>${M.ok ? 'possible' : 'impossible'}</b>.</p>`},
    challenge: {h: 'The honest promise', body: ['After the **1-hour** outage, choose the **strictest** SLO the month still meets, possible with the current chain of services.'],
      goalText: '60-minute outage: SLO 99.5%, budget not exceeded, promise possible.',
      goal: (S, M)=> S.out===60 && S.slo===.995 && M.used <= 1 && M.ok, won: '99.5% allows 216 minutes; 99.9% would already be broken by the hour.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'About how much downtime does 99.9% allow in a 30-day month?', o: ['43 minutes', '4 minutes', '7 hours'], a: 0},
      {q: 'Three services in a row, each 99.9%. Best you can promise?', o: ['99.9%', 'About 99.7%', '100%'], a: 1},
      {q: 'The error budget is spent. What usually happens?', o: ['Nothing', 'Releases slow down and reliability work comes first', 'The SLO is raised'], a: 1}]},
    takeaway: {h: 'Takeaway', body: ['Promise what the dependency chain and your history can meet, measure it as an SLO, and spend the error budget deliberately.'],
      say: 'I would offer 99.9% or 99.5% based on our chain and history, not 99.99%; the error budget then decides when we slow releases to invest in reliability.'},
  },
  via: {observe: [['seg', 'slo', .9999]], experiment: [['seg', 'slo', .999], ['seg', 'deps', 5]], challenge: [['seg', 'deps', 1], ['seg', 'out', 60], ['seg', 'slo', .995]]},
};
