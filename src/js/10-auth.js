/* 10-auth.js: Log in and sign up pages, the account menu, and progress sync.
   Accounts are Google accounts through Amazon Cognito when the site serves /config/accounts.json (written by the
   AWS deploy from the learnersroom-accounts stack, see infra/aws/README.md). Progress then lives in the learner's
   account and follows them to every device. Without that file (GitHub Pages, a copy opened from disk) accounts
   fall back to profiles on this device: a name only, no password, and progress kept in this browser only.
   Which keys are a learner's, and how switching learner keeps them apart, is in 00b-learner.js. */
import { $, esc, store } from './00-core.js';
import { LR_BOX, LR_KEYS, LR_SESSION, LR_SYNC, lrClearMine, lrDrop, lrMine, lrMineKeys, lrPark, lrRaw, lrRestore, lrSetSession, lrSwitch } from './00b-learner.js';
import { mode, setMode } from './00d-modes.js';
import { toast } from './00e-ui.js';
import { lrSetPremiumRenew } from './00c-loader.js';
import { lrPrice, lrSetAccess } from './07b-access.js';
import { goHome } from './11-boot.js';
import { routeNow } from './16-router.js';
import { renderHome } from './18-home.js';

export const Auth = (()=>{
  let user = null, cfg = null, elsewhere = null, ready = null, sync = {state:'idle', at:0}, access = null;
  const subs = [];
  const emit = ()=>{ lrSetAccess({cloud: !!(user && !user.local)}); subs.forEach(f=>f(user)); };
  /* what follows a learner between devices (LR_KEYS.sync in 00b-learner.js) */
  const SYNC = LR_SYNC;
  const progressKeys = ()=> Object.fromEntries(Object.entries(lrMineKeys()).filter(([k])=> SYNC.test(k)));
  const drop = lrDrop;
  const localErr = m => { const e = new Error(m); e.friendly = m; return e; };

  /* ---- Google accounts through Amazon Cognito (authorization code flow with PKCE; the site holds no secret) ----
     The refresh token never reaches this page (LR-SEC-003): the site's own /api/v1/session (infra/cdk/lambda/session,
     through CloudFront) trades the one-time code for tokens and keeps the refresh token in an HttpOnly cookie.
     The page holds the 1-hour access and id tokens in memory only, and asks the session for fresh ones when they run
     out or the page loads. lr.cloud.who keeps who is signed in (name, email, picture; no token) for the header. */
  const WHO = 'lr.cloud.who', META = 'lr.cloud.sync', FLOW = 'lr.cloud.flow', ASK = 'lr.cloud.ask';
  let tok = null;   /* {access, exp}: memory only */
  /* before LR-SEC-003 the tokens, refresh token included, sat in localStorage under lr.cloud.auth: remove them
     (the learner signs in again once; their progress is in the account and in this browser) */
  try{ localStorage.removeItem('lr.cloud.auth'); }catch(e){}
  const readJSON = k => { try{ return JSON.parse(store.get(k) || 'null'); }catch(e){ return null; } };
  const b64url = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  const randomText = n => b64url(crypto.getRandomValues(new Uint8Array(n)));
  const claimsOf = jwt => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(jwt.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')), c=>c.charCodeAt(0))));
  const userOf = idToken => { const c = claimsOf(idToken); return {uid:c.sub, name:c.name || (c.email||'').split('@')[0], email:c.email, photo:c.picture || null}; };
  const redirectUri = ()=> cfg.site + '/';
  /* meta = {sub, seen, dirty}: the newest server time pulled, and the keys changed here that the account does not have yet */
  const meta = ()=> readJSON(META) || {sub:null, seen:0, dirty:{}};
  const setMeta = m => store.set(META, JSON.stringify(m));
  let applying = false, pushT = null, pushing = null, again = false, pulledAt = 0;
  const setSync = st => { sync = {state:st, at:Date.now()}; document.dispatchEvent(new CustomEvent('lr-sync')); };

  async function loadConfig(){
    try{
      const r = await fetch('config/accounts.json', {cache:'no-cache'});
      if(!r.ok || !/json/.test(r.headers.get('content-type') || '')) return;   /* no accounts stack yet: browser-only */
      const c = await r.json();
      if(!c || !/^https:\/\//.test(c.site || '') || !c.clientId || !c.authDomain || !/^https:\/\//.test(c.api || '') || !/^\/api\//.test(c.session || '')) throw new Error('config/accounts.json is missing site, clientId, authDomain, api or session');
      if(c.site.replace(/\/$/,'') !== location.origin){ elsewhere = c.site.replace(/\/$/,''); return; }
      cfg = Object.assign({}, c, {site: c.site.replace(/\/$/,''), api: c.api.replace(/\/$/,'')});
    }catch(e){ console.warn('Google accounts are off: the account settings could not be read', e); }
  }
  /* the sign-in session on the site's own address: start (code -> tokens + cookie), refresh (cookie -> tokens), end */
  async function session(op, body){
    let r;
    try{ r = await fetch(cfg.session + '/' + op, {method:'POST', credentials:'same-origin', cache:'no-store', headers:{'content-type':'application/json'}, body:JSON.stringify(body || {})}); }
    catch(e){ const x = localErr('Could not reach the sign-in service. Check your connection.'); x.offline = true; throw x; }
    const j = await r.json().catch(()=>({}));
    if(!r.ok){ const x = localErr(j.error==='invalid_grant' ? 'Your sign-in has ended. Please continue with Google again.' : 'Signing in did not work. Please try again.'); x.code = j.error; throw x; }
    return j;
  }
  const keepTokens = j => { tok = {access:j.access_token, exp:Date.now() + (j.expires_in - 120)*1000}; user = userOf(j.id_token); store.set(WHO, JSON.stringify(user)); };
  async function accessToken(){
    if(!readJSON(WHO)) throw localErr('You are not signed in.');
    if(tok && Date.now() < tok.exp) return tok.access;
    try{ keepTokens(await session('refresh')); return tok.access; }
    catch(e){ if(e.code==='invalid_grant') ended(); throw e; }
  }
  /* the refresh token expired or was revoked: this browser's progress stays as a guest's, to join whoever signs in next */
  function ended(){
    drop(WHO); drop(META); tok = null; user = null; access = null; clearTimeout(passT); lrSetAccess({full:false}); emit();
    toast('Your sign-in has ended, so progress is only saved in this browser for now. Log in with Google to keep saving it to your account.');
  }
  async function api(method, path, body){
    let r;
    for(let i = 0; i < 2; i++){
      const a = await accessToken();
      try{ r = await fetch(cfg.api + path, {method, headers:Object.assign({authorization:'Bearer ' + a}, body ? {'content-type':'application/json'} : {}), body: body ? JSON.stringify(body) : undefined}); }
      catch(e){ const x = localErr('offline'); x.offline = true; throw x; }
      if(r.status!==401) break;
      if(tok) tok.exp = 0;   /* refresh once and try again */
    }
    const j = await r.json().catch(()=>({}));
    if(!r.ok){ const x = localErr(`The ${/^\/v1\/java\//.test(path) ? 'Java runner' : 'progress service'} answered ${r.status}${j.error ? ': ' + j.error : ''}`); x.status = r.status; x.limit = j.limit; x.cap = j.cap; x.wait = j.retry_after; throw x; }
    return j;
  }

  /* Free Member or Full Access Member: only the server knows (the payment webhook writes it). With the locks on
     (cfg.premium), a Full Access account also needs the premium pass: a CloudFront signed cookie for p/, which the API
     sets on this site's own address (POST /api/v1/premium/pass, through CloudFront) after checking the purchase record
     again. It lasts an hour; it is renewed ten minutes before it ends. */
  let passT = null;
  async function premiumPass(){
    clearTimeout(passT);
    const a = await accessToken();
    const r = await fetch('/api/v1/premium/pass', {method:'POST', credentials:'same-origin', cache:'no-store', headers:{authorization:'Bearer ' + a, 'content-type':'application/json'}, body:'{}'});
    const j = await r.json().catch(()=>({}));
    if(r.status===403){ access = 'free'; lrSetAccess({full:false}); emit(); return false; }   /* refunded, or never bought */
    if(!r.ok) throw localErr('The premium pass could not be renewed (' + r.status + ')');
    passT = setTimeout(()=> premiumPass().catch(e=> console.warn(e)), Math.max(60000, (j.expires_in || 3600) * 1000 - 600000));
    return true;
  }
  lrSetPremiumRenew(()=> cfg && user && access==='full' ? premiumPass() : Promise.resolve(false));

  /* Buying Full Access (cfg.checkout === 'paddle'). The server makes the transaction (POST /v1/checkout: the one price,
     for this account), Paddle's own checkout takes the payment, and Full Access opens only when the server's purchase
     record says so: Paddle's signed webhook writes it. The page waits for that record; reaching Paddle's "thank you"
     never opens anything by itself. Paddle's script is fetched only when the learner presses Buy. */
  let paddleP = null, paddleOn = null;
  function paddleJs(){
    return paddleP || (paddleP = new Promise((ok, no)=>{
      const s = document.createElement('script');
      s.src = 'https://cdn.paddle.com/paddle/v2/paddle.js';
      s.onload = ()=> window.Paddle ? ok(window.Paddle) : no(localErr('The checkout could not be loaded.'));
      s.onerror = ()=>{ paddleP = null; s.remove(); no(localErr('The checkout could not be loaded. Check your connection and try again.')); };
      document.head.appendChild(s);
    }));
  }
  async function waitForFull(ms){
    for(const end = Date.now() + ms; Date.now() < end;){
      await new Promise(r=> setTimeout(r, 2500));
      await loadAccess();
      if(access==='full') return true;
    }
    return false;
  }
  async function buy(){
    if(!cfg || !user || user.local) throw localErr('Sign in with Google first: Full Access belongs to your account.');
    let t;
    try{ t = await api('POST', '/v1/checkout'); }
    catch(e){ if(e.status===409){ await loadAccess(); return access==='full'; } throw e; }
    const P = await paddleJs();
    return new Promise(done=>{
      paddleOn = async ev=>{
        if(ev && ev.name==='checkout.completed'){
          paddleOn = null;
          toast('Payment received. Opening Full Access…');
          const ok = await waitForFull(90000);
          try{ P.Checkout.close(); }catch(e){}
          toast(ok ? 'Full Access is open. Thank you!' : 'Your payment went through. Full Access can take a few minutes; reload the page soon. Nothing more to pay.');
          done(ok);
        } else if(ev && ev.name==='checkout.closed'){ paddleOn = null; done(false); }
      };
      if(!P.lrReady){
        if(t.environment==='sandbox') P.Environment.set('sandbox');
        P.Initialize({token:t.client_token, eventCallback: ev=>{ if(paddleOn) paddleOn(ev); }});
        P.lrReady = true;
      }
      P.Checkout.open({transactionId:t.transaction_id});
    });
  }
  async function loadAccess(){
    try{
      const r = await api('GET', '/v1/me');
      access = r.access==='full' ? 'full' : 'free';
      if(access==='full' && cfg.premium==='on') await premiumPass().then(ok=> lrSetAccess({full:ok}));
      else lrSetAccess({full: access==='full'});
      emit();
    }
    catch(e){ console.warn('Could not read the account’s access level', e); }
  }
  /* every change to a synced key while signed in is marked, then saved to the account two seconds later */
  const plainSet = store.set;
  store.set = (k, v)=>{
    plainSet.call(store, k, v);
    if(cfg && user && !applying && SYNC.test(k)){ const m = meta(); m.dirty[k] = 1; setMeta(m); clearTimeout(pushT); pushT = setTimeout(push, 2000); }
  };
  async function push(){
    if(!cfg || !user) return;
    if(pushing){ again = true; return pushing; }
    clearTimeout(pushT);
    pushing = (async()=>{
      try{
        const keys = Object.keys(meta().dirty);
        if(!keys.length){ setSync('saved'); return; }
        setSync('saving');
        let skipped = [];
        for(let i = 0; i < keys.length; ){
          /* batches stay well under the service's limits: 300 items and about 3 MB a request */
          const set = {}; let n = 0, size = 0;
          for(; i < keys.length && n < 300 && size < 3e6; i++){ const v = store.get(keys[i]); if(v!==null){ set[keys[i]] = v; n++; size += v.length; } }
          const r = await api('PUT', '/v1/progress', {set});
          skipped = skipped.concat(r.skipped || []);
          const m = meta();
          Object.keys(set).forEach(k=>{ if(store.get(k)===set[k] && !(r.skipped || []).includes(k)) delete m.dirty[k]; });
          keys.slice(0, i).forEach(k=>{ if(store.get(k)===null) delete m.dirty[k]; });
          setMeta(m);
        }
        if(skipped.length){ console.warn('Too large to save to the account', skipped); toast(`${skipped.length} saved item${skipped.length===1 ? ' is' : 's are'} too large for your account, so ${skipped.length===1 ? 'it stays' : 'they stay'} in this browser only.`); }
        setSync(skipped.length ? 'partial' : 'saved');
      }catch(e){
        console.warn('Saving progress to the account failed', e);
        setSync(e.offline ? 'offline' : 'error');
        if(user){ clearTimeout(pushT); pushT = setTimeout(push, 30000); }
      }finally{
        pushing = null;
        if(again){ again = false; push(); }
      }
    })();
    return pushing;
  }
  /* brings in what other devices saved since the last pull; a key changed here and not yet saved keeps this device's value */
  async function pull(){
    const m = meta(), r = await api('GET', '/v1/progress?since=' + m.seen);
    const m2 = meta(); let seen = m2.seen, changed = 0;
    applying = true;
    try{ Object.entries(r.items || {}).forEach(([k, it])=>{ seen = Math.max(seen, it.t); if(!m2.dirty[k] && SYNC.test(k) && store.get(k)!==it.v){ store.set(k, it.v); changed++; } }); }
    finally{ applying = false; }
    m2.seen = seen; setMeta(m2); pulledAt = Date.now();
    return changed;
  }
  /* The first sign-in on a device joins this browser's progress with the account's:
     items only here go up, items only in the account come down, and an item in both is combined
     (lists joined, records merged, the larger number kept); a plain text such as a code draft keeps the account's copy. */
  function combine(remote, local){
    let a, b; try{ a = JSON.parse(remote); b = JSON.parse(local); }catch(e){ return remote; }
    const join = (x, y)=>{
      if(Array.isArray(x) && Array.isArray(y)) return x.concat(y.filter(v=> typeof v==='object' ? !x.some(w=> JSON.stringify(w)===JSON.stringify(v)) : !x.includes(v)));
      if(x && y && typeof x==='object' && typeof y==='object' && !Array.isArray(x) && !Array.isArray(y)){ const o = Object.assign({}, y, x); Object.keys(y).forEach(k=>{ if(k in x) o[k] = join(x[k], y[k]); }); return o; }
      if(typeof x==='number' && typeof y==='number') return Math.max(x, y);
      if(typeof x==='boolean' && typeof y==='boolean') return x || y;
      return x;
    };
    return JSON.stringify(join(a, b));
  }
  async function finishSignIn(q){
    let flow = null; try{ flow = JSON.parse(sessionStorage.getItem(FLOW) || 'null'); sessionStorage.removeItem(FLOW); }catch(e){}
    history.replaceState(null, '', location.pathname + (flow && /^#\//.test(flow.back || '') ? flow.back : ''));
    if(q.get('error')){
      throw localErr(q.get('error')==='access_denied' ? 'Signing in with Google was cancelled.' : `Google sign-in did not finish (${q.get('error_description') || q.get('error')}).`);
    }
    if(!flow || flow.state!==q.get('state')) throw localErr('That sign-in link is out of date. Please press Continue with Google again.');
    keepTokens(await session('start', {code:q.get('code'), verifier:flow.verifier, redirect_uri:redirectUri()}));
    setMeta({sub:user.uid, seen:0, dirty:{}});
    let remote;
    try{ remote = (await api('GET', '/v1/progress?since=0')).items || {}; }
    catch(e){ await session('end').catch(()=>{}); drop(WHO); drop(META); tok = null; user = null; throw localErr('Signed in, but your saved progress could not be read, so nothing was changed. Please try again in a minute.'); }
    /* a profile of this device being moved to Google sign-in (moveOld) is in the plain keys: its work joins the account,
       and the profile, now empty, leaves the list. Otherwise this account's own box on this browser comes back: what
       stayed here at its last sign-out (Tony's conversations). An old browser-only account made with the same email
       is NOT joined here: a matching email does not show it is this learner's, so the page asks first (askSameEmail). */
    const s = lrRaw(LR_SESSION);
    if(s){ const all = users(); delete all[s]; store.set(LS_USERS, JSON.stringify(all)); lrSetSession(''); }
    else {
      lrRestore('g.' + user.uid, (box, here)=> combine(here, box));
      if(user.email && users()[user.email]) try{ sessionStorage.setItem(ASK, user.email); }catch(e){}
    }
    const local = progressKeys(), dirty = {};
    let seen = 0;
    applying = true;
    try{
      Object.entries(remote).forEach(([k, it])=>{
        seen = Math.max(seen, it.t);
        if(!SYNC.test(k)) return;
        if(k in local && local[k]!==it.v){ const v = combine(it.v, local[k]); store.set(k, v); if(v!==it.v) dirty[k] = 1; }
        else store.set(k, it.v);
      });
      Object.keys(local).forEach(k=>{ if(!(k in remote)) dirty[k] = 1; });
    }finally{ applying = false; }
    setMeta({sub:user.uid, seen, dirty});
    await push();
    return {came: Object.keys(remote).length, went: Object.keys(dirty).length};
  }

  /* ---- profiles on this device (no Google sign-in here) ----
     lr.users = {<id>: {name, created}}; lr.session = the id signed in now ('' for the guest). A profile has no password:
     it keeps learners apart on a shared browser, it does not protect anything from someone using the same browser,
     and the page says so. Profiles made before had a password (one SHA-256 hash): migrate() drops the hash and the
     salt and keeps the profile, its id (the email it was made with) and its saved work.
     Before it changes anything it writes a versioned backup, lr.bak.profiles.1 = {v:1, at, from, users:{id:{name,
     created}}, session}, with no hash or salt in it, and marks the browser lr.schema = '2'. If lr.users is later lost
     or unreadable, the list comes back from that backup. Going back to the older release is covered by
     tools/rollback/ (its reader accepts a profile with no password); the saved work itself is never touched here. */
  const LS_USERS = 'lr.users', LS_SESSION = LR_SESSION, LS_BAK = 'lr.bak.profiles.1', LS_SCHEMA = 'lr.schema';
  const users = ()=>{ try{ const u = JSON.parse(store.get(LS_USERS) || '{}'); return u && typeof u==='object' && !Array.isArray(u) ? u : {}; }catch(e){ return {}; } };
  const nameOf = id => (users()[id] || {}).name || 'Learner';
  (function migrate(){
    const plain = u => ({name: (u && u.name) || 'Learner', created: (u && +u.created) || 0});
    let bak = null;
    try{ bak = JSON.parse(store.get(LS_BAK) || 'null'); }catch(e){}
    const okBak = bak && bak.v===1 && bak.users && typeof bak.users==='object';
    let raw = store.get(LS_USERS), broken = false;
    if(raw){ try{ const u = JSON.parse(raw); broken = !u || typeof u!=='object' || Array.isArray(u); }catch(e){ broken = true; } }
    if((!raw || broken) && okBak && Object.keys(bak.users).length){
      const back = {};
      Object.entries(bak.users).forEach(([id, u])=>{ back[id] = plain(u); });
      store.set(LS_USERS, JSON.stringify(back));
      store.set(LS_SCHEMA, '2');
      return;
    }
    const all = users();
    const old = Object.values(all).some(u=> u && typeof u==='object' && ('hash' in u || 'salt' in u));
    if(!old){ if(Object.keys(all).length && store.get(LS_SCHEMA)!=='2') store.set(LS_SCHEMA, '2'); return; }
    const clean = {};
    Object.entries(all).forEach(([id, u])=>{ clean[id] = plain(u); });
    if(!okBak) store.set(LS_BAK, JSON.stringify({v:1, at: Date.now(), from: 'password profiles (SHA-256), release d0f4f8b', users: clean, session: store.get(LS_SESSION) || ''}));
    store.set(LS_USERS, JSON.stringify(clean));
    store.set(LS_SCHEMA, '2');
    try{ if(!sessionStorage.getItem('lr.flash')) sessionStorage.setItem('lr.flash', 'Profiles on this browser no longer use passwords. Each profile’s progress stays separate, but anyone using this browser can open any profile.'); }catch(e){}
  })();
  const profileList = ()=> Object.entries(users()).map(([id, u])=> ({id, name: u.name || 'Learner', created: u.created || 0})).sort((a, b)=> a.created - b.created);
  return {
    get user(){ return user; },
    get cloud(){ return !!cfg; },
    get elsewhere(){ return elsewhere; },
    get sync(){ return sync; },
    get access(){ return cfg && user ? access : null; },
    /* the Java runner (infra/java-runner) sits behind the same API when the accounts stack switched it on */
    get java(){ return !!(cfg && cfg.java==='on'); },
    get ready(){ return ready; },
    async javaRun(op, body){ await ready; if(!cfg || cfg.java!=='on') throw localErr('The Java runner is not switched on.'); return api('POST', '/v1/java/' + op, body); },
    /* profiles kept on this browser; with Google sign-in on, these are the ones that can still be moved to it */
    get profiles(){ return profileList(); },
    get oldAccounts(){ return profileList(); },
    /* the guest's own work in the plain keys, offered to a profile the guest adds */
    get guestWork(){ return !lrRaw(LR_SESSION) ? Object.keys(lrMineKeys()).filter(k=> k!=='lr.last' && k!=='cs.lang').length : 0; },
    onChange(f){ subs.push(f); },
    init(){
      ready = (async()=>{
        await loadConfig();
        lrSetAccess({locks: !!(cfg && cfg.premium==='on'), buy: cfg && cfg.checkout==='paddle' ? ()=> buy() : null});
        if(!cfg){
          const s = lrRaw(LS_SESSION), u = s && users()[s];
          user = u ? {uid:s, name:u.name || 'Learner', email:'', local:true} : null; emit(); return;
        }
        const q = new URLSearchParams(location.search);
        if(q.has('code') || q.has('error')){
          emit(); toast('Signing you in…');
          try{ const r = await finishSignIn(q); authReload(`Signed in as ${user.name}. ` + (r.went ? 'This browser’s progress is now saved to your account.' : r.came ? 'Your progress is back.' : 'Your progress will be saved to your account as you learn.')); }
          catch(e){ console.warn('Google sign-in failed', e); emit(); openAuth('login'); authError(e.friendly || 'Signing in did not work. Please try again.'); }
          return;
        }
        const w = readJSON(WHO);
        if(w && w.uid) user = {uid:w.uid, name:w.name, email:w.email, photo:w.photo || null};
        emit();
        if(!user) return;
        loadAccess();
        try{ if(await pull()) authReload('Brought in the progress you saved on another device.'); else push(); }
        catch(e){ console.warn('Could not read progress from the account', e); setSync(e.offline ? 'offline' : 'error'); }
      })();
      document.addEventListener('visibilitychange', ()=>{
        if(!cfg || !user) return;
        if(document.visibilityState==='hidden') push();
        else if(Date.now() - pulledAt > 60000) pull().then(n=>{ if(n) authReload('Brought in the progress you saved on another device.'); }, e=> console.warn('Could not read progress from the account', e));
      });
      return ready;
    },
    /* Continue with Google: off to Google's sign-in page, then back to /?code=... (finishSignIn) */
    async google(){
      await ready;
      if(!cfg) throw localErr('Google sign-in is not available on this address.');
      const verifier = randomText(48), state = randomText(18);
      const challenge = b64url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))));
      const back = /^#\/(login|signup)$/.test(location.hash) ? authBack : location.hash;
      sessionStorage.setItem(FLOW, JSON.stringify({state, verifier, back}));
      location.assign(`https://${cfg.authDomain}/oauth2/authorize?` + new URLSearchParams({
        response_type:'code', client_id:cfg.clientId, redirect_uri:redirectUri(), identity_provider:'Google',
        scope:'openid email profile', state, code_challenge:challenge, code_challenge_method:'S256'}));
    },
    /* a profile made on this browser before Google sign-in: its work goes into the Google account the learner picks */
    async moveOld(id){
      if(!users()[id]) throw localErr('That profile is no longer on this browser.');
      if(lrRaw(LS_SESSION)!==id) lrSwitch(id);
      return this.google();
    },
    /* an old browser-only account on this browser made with the signed-in account's email. Its work joins the account
       only when the learner says so (owner's choice, 2026-12-10: before, it joined silently at sign-in). */
    get sameEmail(){ return cfg && user && user.email && users()[user.email] ? {id:user.email, name:nameOf(user.email)} : null; },
    /* asked once, after the sign-in that found it; the Log in page keeps offering it (Move to Google) until then */
    takeAsk(){ let a = null; try{ a = sessionStorage.getItem(ASK); sessionStorage.removeItem(ASK); }catch(e){} return a && this.sameEmail && this.sameEmail.id===a ? this.sameEmail : null; },
    async joinSameEmail(){
      const p = this.sameEmail; if(!p) throw localErr('That profile is no longer on this browser.');
      const before = progressKeys();
      lrRestore(p.id, (box, here)=> combine(here, box));
      const all = users(); delete all[p.id]; store.set(LS_USERS, JSON.stringify(all));
      const after = progressKeys(), m = meta(); let n = 0;
      Object.keys(after).forEach(k=>{ if(after[k]!==before[k]){ m.dirty[k] = 1; n++; } });
      setMeta(m);
      await push();
      return n;
    },
    /* a new profile; a guest adding one keeps the work done as a guest (keep), anyone else's work is parked first */
    addProfile(name, keep){
      name = String(name || '').trim().slice(0, 40);
      if(!name) throw localErr('Please type a name for the profile.');
      const all = users();
      if(Object.values(all).some(u=> (u.name || '').toLowerCase()===name.toLowerCase())) throw localErr(`A profile named ${name} is already on this browser. Open it from the list, or pick another name.`);
      let id; do{ id = 'p.' + randomText(6); }while(all[id]);
      all[id] = {name, created: Date.now()};
      store.set(LS_USERS, JSON.stringify(all));
      lrSwitch(id, keep && !lrRaw(LS_SESSION));
      return 'reload';
    },
    /* open a profile: the work on screen is parked with whoever had it, and this profile's own work comes back */
    openProfile(id){
      if(!users()[id]) throw localErr('That profile is no longer on this browser.');
      if(lrRaw(LS_SESSION)===id) return 'same';
      lrSwitch(id);
      return 'reload';
    },
    profileName: nameOf,
    async logOut(){
      if(cfg && user){
        await push();
        if(Object.keys(meta().dirty).length) throw localErr('Your latest progress is not in your account yet (you may be offline). Log out again once you are back online, so nothing is lost.');
        await session('end').catch(e=> console.warn('Could not end the sign-in session', e));
        /* synced work is in the account; what stays in this browser only (Tony's conversations) waits here, in this
           account's own box, for its next sign-in on this browser. Then the guest's work comes back. */
        lrPark('g.' + user.uid, k=> !SYNC.test(k)); lrClearMine(); lrRestore('');
        drop(WHO); drop(META); tok = null; user = null;
        try{ sessionStorage.setItem('lr.flash', 'You are logged out. Your progress is saved in your account. Tony conversations stay on this browser, put away until you sign in here again.'); }catch(e){}
        location.assign(`https://${cfg.authDomain}/logout?` + new URLSearchParams({client_id:cfg.clientId, logout_uri:redirectUri()}));
        return 'away';
      }
      if(user) lrSwitch('');
      user = null;
      return 'reload';
    },
    /* the learner's own copy of everything the account holds on the server (GET /v1/export), as a file */
    async exportAccount(){
      const j = await api('GET', '/v1/export');
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(j, null, 1)], {type:'application/json'}));
      a.download = 'learners-room-data.json'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(()=> URL.revokeObjectURL(a.href), 10000);
      return Object.keys(j.progress || {}).length;
    },
    /* DELETE /v1/me: the account's progress and its sign-in go; then this browser forgets the account too (its box,
       its tokens) and the guest's own work comes back. The purchase record stays on the server (see the API). */
    async deleteAccount(){
      if(!cfg || !user || user.local) throw localErr('Only a Google account can be deleted here.');
      await api('DELETE', '/v1/me', {confirm:'delete'});
      const uid = user.uid;
      await session('end').catch(e=> console.warn('Could not end the sign-in session', e));
      lrClearMine(); lrDrop(LR_BOX('g.' + uid)); lrRestore('');
      drop(WHO); drop(META); tok = null; user = null; access = null; clearTimeout(passT); lrSetAccess({full:false});
      try{ sessionStorage.setItem('lr.flash', 'Your account is deleted: its progress and its sign-in are gone from Learners Room.'); }catch(e){}
      location.assign(`https://${cfg.authDomain}/logout?` + new URLSearchParams({client_id:cfg.clientId, logout_uri:redirectUri()}));
      return 'away';
    },
    get canBuy(){ return !!(cfg && cfg.checkout==='paddle' && user && !user.local && access==='free'); },
    buy,
    save: push,
    progress: progressKeys,
    syncs: k=> SYNC.test(k)
  };
})();

/* ---------------- account pages ----------------
   With Google sign-in on (Auth.cloud): Log in / Sign up continue with Google, and the Log in page lists profiles
   made on this browser before, which can be moved into a Google account.
   Without it: #/login lists the profiles on this browser and #/signup adds one (a name only). */
export let authView = 'login', prevMode = 'home';
export const AUTH_TEXT = {
  login: {title:'Log in', tab:'Log in', side:'Pick up right where you stopped', sub:'Continue with Google to pick up where you left off, on any device.'},
  signup:{title:'Create your account', tab:'Sign up', side:'Learn to see what your code does', sub:'Use your Google account. Your progress, notes and plan are saved to it, so they follow you to any device.'}
};
export const PROFILE_TEXT = {
  login: {title:'Choose your profile', none:'No profiles on this browser yet', tab:'Profiles', side:'One browser, several learners',
          sub:'Each learner on this browser has a profile, so their lessons, notes, practice, interviews and Tony conversations stay apart.',
          sw:'Someone new? <button type="button" data-auth="signup">Add a profile</button>'},
  signup:{title:'Add a profile', tab:'Add a profile', side:'One browser, several learners',
          sub:'Just a name. Your lessons, notes and practice are kept under it on this browser.',
          sw:'Already have a profile here? <button type="button" data-auth="login">Choose it</button>'}
};
export const PROFILE_NOTE = 'A profile is not a secure account: it has no password, and anyone using this browser can open it. Progress stays in this browser only; nothing is sent to a server.';
export const profIni = n => (n || '?').trim().split(/\s+/).map(w=> w[0]).slice(0, 2).join('').toUpperCase();
export function profileRows(list, move){
  const cur = Auth.user && Auth.user.local ? Auth.user.uid : null;
  return list.map(p=> `<li><button type="button" class="au-prof" data-${move ? 'move' : 'prof'}="${esc(p.id)}"${p.id===cur ? ' aria-current="true"' : ''}><span class="au-ini" aria-hidden="true">${esc(profIni(p.name))}</span><span class="au-pn"><b>${esc(p.name)}</b><small>${move ? 'Move its progress into your Google account' : p.id===cur ? 'Open now' : p.created ? 'Added ' + new Date(p.created).toLocaleDateString(undefined, {day:'numeric', month:'short', year:'numeric'}) : 'Made on this browser'}</small></span></button></li>`).join('');
}
export function setAuthView(v){
  authView = v; const su = v==='signup', cloud = Auth.cloud, profs = Auth.profiles;
  const T = cloud ? AUTH_TEXT[v] : PROFILE_TEXT[v];
  /* with Google sign-in, profiles made on this browser before can be moved into a Google account from the Log in page */
  const move = cloud && v==='login' && profs.length > 0, list = move || (!cloud && !su);
  $('#auth-title').textContent = !cloud && !su && !profs.length ? T.none : T.title;
  $('#auth-sub').textContent = T.sub;
  $('#auth-side-h').textContent = T.side;
  $('#seg-login').textContent = (cloud ? AUTH_TEXT : PROFILE_TEXT).login.tab; $('#seg-signup').textContent = (cloud ? AUTH_TEXT : PROFILE_TEXT).signup.tab;
  ['login','signup'].forEach(k=> $('#seg-'+k).setAttribute('aria-selected', k===v));
  $('#auth-switch').innerHTML = cloud ? '' : T.sw;
  const ul = $('#au-profiles'); ul.hidden = !list || !profs.length; ul.innerHTML = list ? profileRows(profs, move) : '';
  const adding = !cloud && su, gw = adding ? Auth.guestWork : 0;
  $('#fld-name').hidden = $('#au-submit').hidden = !adding;
  $('#au-submit').textContent = 'Add profile';
  $('#fld-keep').hidden = !gw; $('#au-keep').checked = true;
  $('#au-keep-t').textContent = `Keep what you did before adding a profile (${gw} saved item${gw===1 ? '' : 's'}: lessons, notes, practice)`;
  $('#au-err').hidden = true; $('#au-ok').hidden = true;
  const note = $('#auth-note');
  if(cloud) note.textContent = 'Google shares only your name, email address and profile picture with Learners Room. Your progress is stored with your account.';
  else note.innerHTML = esc(PROFILE_NOTE) + ` To continue on another device, <button type="button" class="link-btn inline" data-prog="export">save your progress to a file</button> and <button type="button" class="link-btn inline" data-prog="import">load it</button> there.`
    + (Auth.elsewhere ? ` Sign in with Google works on <a href="${esc(Auth.elsewhere)}/#/${v}">${esc(Auth.elsewhere.replace('https://', ''))}</a>.` : '');
  bindProg(note);
  $('#au-google').hidden = !cloud; $('#au-or').hidden = !move;
  $('#auth-form').querySelectorAll('[data-auth]').forEach(b=> b.onclick = ()=>{ setAuthView(b.dataset.auth); history.replaceState(null,'','#/'+b.dataset.auth); });
  ul.querySelectorAll('[data-prof]').forEach(b=> b.onclick = ()=> authRun(b, ()=> afterAuth(Auth.openProfile(b.dataset.prof), b.dataset.prof)));
  ul.querySelectorAll('[data-move]').forEach(b=> b.onclick = ()=> authRun(b, ()=> Auth.moveOld(b.dataset.move)));   /* the page leaves for Google */
}
/* the page the learner was on before the log in page, so Google sign-in can bring them back to it */
export let authBack = '';
export function openAuth(v){
  if(mode!=='auth'){ prevMode = mode; const h = typeof routeNow==='function' ? routeNow() : null; authBack = h && h!=='#/' ? h : ''; }
  setMode('auth'); setAuthView(v);
  if(location.hash !== '#/'+v) history.pushState(null,'','#/'+v);
  /* focus the first control, unless the learner (or a test) has already moved into the form: a late focus would
     send the rest of their typing into the wrong field */
  setTimeout(()=>{ if($('#auth-form').contains(document.activeElement)) return; const f = [$('#au-name'), $('#au-profiles .au-prof'), $('#au-google')].find(e=> e && e.offsetParent); if(f) f.focus({preventScroll:true}); }, 30);
}
export function authError(m){ const e = $('#au-err'); e.textContent = m; e.hidden = false; }
$('#au-name').addEventListener('input', ()=>{ $('#au-err').hidden = true; });
export async function authRun(btn, f){
  $('#au-err').hidden = true; btn.disabled = true; btn.classList.add('busy');
  try{ await f(); }
  catch(err){ console.warn('Account step failed', err); authError(err.friendly || 'Something went wrong. Please try again.'); }
  finally{ btn.disabled = false; btn.classList.remove('busy'); }
}
$('#auth-form').addEventListener('submit', e=>{
  e.preventDefault();
  if(Auth.cloud || authView!=='signup') return;
  const name = $('#au-name').value.trim();
  if(!name) return authError('Please type a name for the profile.');
  authRun($('#au-submit'), ()=>{ const keep = !$('#fld-keep').hidden && $('#au-keep').checked; afterAuth(Auth.addProfile(name, keep), null, keep); });
});
$('#au-google').onclick = async ()=>{
  const b = $('#au-google'); b.disabled = true; b.classList.add('busy');
  try{ await Auth.google(); }   /* the page leaves for Google's sign-in */
  catch(err){ authError(err.friendly || 'Could not start Google sign-in. Please try again.'); b.disabled = false; b.classList.remove('busy'); }
};
export function afterAuth(r, id, kept){
  if(r==='same'){ setMode(prevMode==='auth' ? 'home' : prevMode); history.replaceState(null,'',location.pathname + location.search); return; }
  /* the page starts again, so nothing of the previous learner stays on screen or in memory */
  history.replaceState(null,'',location.pathname + location.search + (authBack || ''));
  const name = Auth.profileName(id || lrRaw(LR_SESSION));
  authReload(id ? `Opened ${name}’s profile. Their progress is back.` : `Added ${name}’s profile.` + (kept ? ' What you did before is kept in it.' : ''));
}

/* start the page again after the learner changes, so nothing from the previous learner stays on screen; the message waits in sessionStorage */
export let authLeaving = false;   /* the page is starting again: a question asked now would vanish with it */
export function authReload(msg){ authLeaving = true; try{ sessionStorage.setItem('lr.flash', msg); }catch(e){} location.reload(); }
export function authFlash(){ let m = null; try{ m = sessionStorage.getItem('lr.flash'); sessionStorage.removeItem('lr.flash'); }catch(e){} if(m) toast(m); if(Auth.ready) Auth.ready.then(askSameEmail, ()=>{}); }
/* after Google sign-in: a profile on this browser was made with the same email. Ask before its work joins the account. */
export function askSameEmail(){
  if(authLeaving) return;
  const p = Auth.takeAsk(); if(!p) return;
  const d = document.createElement('div');
  d.id = 'lr-ask'; d.className = 'lr-retry lr-ask'; d.setAttribute('role', 'alertdialog'); d.setAttribute('aria-labelledby', 'lr-ask-h'); d.setAttribute('aria-describedby', 'lr-ask-t');
  d.innerHTML = `<b id="lr-ask-h">Move ${esc(p.name)}’s profile into your account?</b><span id="lr-ask-t">A profile on this browser was made with ${esc(Auth.user.email)}. Move its progress into your Google account only if it is yours. Otherwise it stays here as a separate profile.</span>`
    + '<button type="button" class="btn primary" data-a="join">Move it into my account</button><button type="button" class="btn" data-a="keep">Keep it separate</button>';
  const close = ()=> d.remove();
  d.querySelector('[data-a="keep"]').onclick = ()=>{ close(); toast('The profile stays on this browser. You can move it later from the Log in page.'); };
  d.querySelector('[data-a="join"]').onclick = async e=>{
    const b = e.currentTarget; b.disabled = true;
    try{ const n = await Auth.joinSameEmail(); close(); authReload(n ? `${p.name}’s progress is now in your account.` : `${p.name}’s profile had no progress to move; it has been removed from this browser.`); }
    catch(err){ b.disabled = false; toast(err.friendly || 'Could not move the profile. Please try again.'); }
  };
  document.body.appendChild(d);
  d.querySelector('[data-a="join"]').focus({preventScroll:true});
}

/* Delete my account: the same ask box as above. A typed word, not one click, so it cannot happen by accident; nothing
   changes in this browser before the server has deleted the account. */
export function askDelete(){
  const old = document.getElementById('lr-ask'); if(old) old.remove();
  const d = document.createElement('div');
  d.id = 'lr-ask'; d.className = 'lr-retry lr-ask'; d.setAttribute('role', 'alertdialog'); d.setAttribute('aria-labelledby', 'lr-ask-h'); d.setAttribute('aria-describedby', 'lr-ask-t');
  d.innerHTML = '<b id="lr-ask-h">Delete your Learners Room account?</b><span id="lr-ask-t">All progress saved to your account and your sign-in are deleted, and this cannot be undone. A Full Access purchase stays on record for its receipt. Download your data first if you want a copy. Type DELETE to confirm.</span>'
    + '<input type="text" class="lr-ask-in" aria-label="Type DELETE to confirm" autocomplete="off" spellcheck="false"><button type="button" class="btn primary" data-a="del" disabled>Delete my account</button><button type="button" class="btn" data-a="keep">Keep it</button>';
  const close = ()=> d.remove(), inp = d.querySelector('input'), go = d.querySelector('[data-a="del"]');
  inp.oninput = ()=>{ go.disabled = inp.value.trim()!=='DELETE'; };
  d.querySelector('[data-a="keep"]').onclick = close;
  go.onclick = async ()=>{
    go.disabled = true;
    try{ await Auth.deleteAccount(); }
    catch(err){ go.disabled = false; toast(err.friendly || 'Your account was not deleted. Please try again.'); }
  };
  document.body.appendChild(d);
  inp.focus({preventScroll:true});
}

/* ---------------- account menu in the header ---------------- */
export function renderAcct(){
  const u = Auth.user, el = $('#acct');
  if(!u){
    el.innerHTML = Auth.cloud ? '<span class="acct-tier" title="You are learning as a guest">Guest</span><button class="link-btn" data-go="login">Log in</button><button class="btn-primary sm" data-go="signup">Sign up</button>'
      : (Auth.profiles.length ? '<button class="link-btn" data-go="login">Profiles</button>' : '') + '<button class="btn-primary sm" data-go="signup" aria-label="Add profile"><span class="acct-long">Add profile</span><span class="acct-short" aria-hidden="true">Profile</span></button>';
  } else {
    const ini = profIni(u.name || u.email);
    el.innerHTML = `<button class="avatar" id="acct-btn" aria-haspopup="menu" aria-expanded="false" title="${esc(u.name)}">${u.photo ? `<img src="${esc(u.photo)}" alt="">` : esc(ini)}</button>
      <div class="menu" id="acct-menu" role="menu" hidden><div class="menu-who"><b>${esc(u.name)}</b><span>${u.local ? 'Profile on this browser, no password' : esc(u.email||'')}</span>${Auth.access ? `<span class="tier-pill" data-tier="${Auth.access}">${Auth.access==='full' ? 'Full Access Member' : 'Free Member'}</span>` : ''}${Auth.cloud ? '<em class="menu-sync" id="acct-sync"></em>' : ''}</div><button role="menuitem" id="acct-home">Home</button>${u.local ? '<button role="menuitem" id="acct-switch">Switch profile</button>' : ''}<button role="menuitem" data-prog="export">Save progress to a file</button><button role="menuitem" data-prog="import">Load progress from a file</button>${Auth.canBuy ? '<button role="menuitem" id="acct-buy">Get Full Access (' + lrPrice() + ', one time)</button>' : ''}${u.local ? '' : '<button role="menuitem" id="acct-export">Download my account data</button><button role="menuitem" id="acct-delete">Delete my account…</button>'}<button role="menuitem" id="acct-out">${u.local ? 'Sign out' : 'Log out'}</button></div>`;
    bindProg($('#acct-menu'));
    const btn = $('#acct-btn'), menu = $('#acct-menu');
    btn.onclick = ev=>{ ev.stopPropagation(); menu.hidden = !menu.hidden; btn.setAttribute('aria-expanded', !menu.hidden); };
    $('#acct-home').onclick = ()=> goHome();
    if(u.local) $('#acct-switch').onclick = ()=>{ menu.hidden = true; openAuth('login'); };
    const by = $('#acct-buy'); if(by) by.onclick = ()=>{ menu.hidden = true; Auth.buy().catch(err=> toast(err.friendly || 'The checkout did not open. Please try again.')); };
    const ex = $('#acct-export'); if(ex) ex.onclick = async ()=>{ menu.hidden = true;
      try{ const n = await Auth.exportAccount(); toast(`Downloaded learners-room-data.json: your account and ${n} saved progress item${n===1 ? '' : 's'}.`); }
      catch(err){ toast(err.friendly || 'The download did not work. Please try again.'); } };
    const del = $('#acct-delete'); if(del) del.onclick = ()=>{ menu.hidden = true; askDelete(); };
    $('#acct-out').onclick = async ()=>{
      try{ const r = await Auth.logOut(); if(r==='reload') authReload(`Signed out of ${u.name}’s profile. Its progress is kept on this browser, apart from other learners.`); }
      catch(err){ menu.hidden = true; toast(err.friendly || 'Logging out did not work. Please try again.'); }
    };
    renderSync();
  }
  bindGo(el);
  const band = $('.cta-band'); if(band) band.hidden = !!u;
}
/* where the learner's progress stands with their account, shown under their email in the menu */
export function renderSync(){
  const el = $('#acct-sync'); if(!el) return;
  const s = Auth.sync;
  el.dataset.s = s.state;
  el.textContent = {idle:'Progress saves to your account', saving:'Saving progress to your account…', saved:'All progress saved to your account',
    partial:'Saved, except items too large for your account', offline:'Offline: progress will save when you are back online', error:'Could not save to your account: will try again'}[s.state] || '';
}
document.addEventListener('lr-sync', renderSync);
document.addEventListener('click', e=>{ const m = $('#acct-menu'); if(m && !m.hidden && !e.target.closest('#acct')){ m.hidden = true; $('#acct-btn').setAttribute('aria-expanded', false); } });
document.addEventListener('keydown', e=>{ const m = $('#acct-menu'); if(e.key==='Escape' && m && !m.hidden){ m.hidden = true; $('#acct-btn').setAttribute('aria-expanded', false); $('#acct-btn').focus(); } });
export function bindGo(root){ root.querySelectorAll('[data-go]').forEach(b=> b.onclick = ()=> openAuth(b.dataset.go)); }
bindGo(document);
Auth.onChange(()=>{ renderAcct(); if(mode==='home') renderHome(); if(mode==='auth') setAuthView(authView); setYouSub(); });
window.addEventListener('popstate', ()=>{
  const m = location.hash.match(/^#\/(login|signup)$/);
  /* an address that names a page is opened by the router (16-router.js); only a bare address goes back to where the learner was */
  if(m) openAuth(m[1]); else if(mode==='auth' && !/^#\/[a-z]/.test(location.hash)) setMode(prevMode==='auth' ? 'home' : prevMode);
});

/* ---------------- progress to and from a file ----------------
   Without cloud accounts, progress lives in this browser. These move it to another browser or device:
   the file holds exactly the keys that cloud sync would carry (Auth.progress), nothing else. */
export function progExport(){
  const data = Auth.progress(), n = Object.keys(data).length;
  if(!n){ toast('Nothing to save yet: finish a lesson, a problem or a concept first.'); return; }
  const blob = new Blob([JSON.stringify({app:'learnersroom', version:1, saved:new Date().toISOString(), progress:data}, null, 1)], {type:'application/json'});
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `learnersroom-progress-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=> URL.revokeObjectURL(a.href), 1000);
  toast(`Saved ${n} progress item${n===1 ? '' : 's'} to ${a.download}.`);
}
export function progImport(text){
  let d; try{ d = JSON.parse(text); }catch(e){ return toast('That file is not a Learners Room progress file: it is not valid JSON.'); }
  if(!d || d.app!=='learnersroom' || typeof d.progress!=='object' || !d.progress) return toast('That file is not a Learners Room progress file.');
  const ok = Object.entries(d.progress).filter(([k, v])=> Auth.syncs(k) && typeof v==='string');
  if(!ok.length) return toast('That file holds no progress to load.');
  ok.forEach(([k, v])=> store.set(k, v));
  if(Auth.user) Auth.save();
  toast(`Loaded ${ok.length} progress item${ok.length===1 ? '' : 's'}. Refreshing the page.`);
  setTimeout(()=> location.reload(), 1200);
}
export function progPick(){
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'application/json,.json';
  inp.onchange = ()=>{ const f = inp.files && inp.files[0]; if(!f) return; f.text().then(progImport, ()=> toast('Could not read that file.')); };
  inp.click();
}
export function bindProg(root){ if(root) root.querySelectorAll('[data-prog]').forEach(b=> b.onclick = ()=>{ const m = $('#acct-menu'); if(m) m.hidden = true; b.dataset.prog==='export' ? progExport() : progPick(); }); }
window.LR_PROG = { export: progExport, import: progImport };
/* the home page line under "Your progress": filled in once Auth knows whether Google accounts are on */
export let youSubLocal = null;
export function setYouSub(){
  const el = $('#h-you-sub'); if(!el) return;
  if(youSubLocal===null) youSubLocal = el.innerHTML;
  if(Auth.cloud) el.textContent = Auth.user ? 'Saved to your account as you learn, on every device you sign in on.' : 'Saved in this browser as you learn. Log in with Google to keep it on every device.';
  else { el.innerHTML = youSubLocal; bindProg(el); }
}
setYouSub();

/* after the move from GitHub Pages (see the first script in src/index.html) */
(()=>{
  let moved = null; try{ moved = sessionStorage.getItem('lr.moved'); sessionStorage.removeItem('lr.moved'); }catch(e){}
  if(moved!==null){
    const n = +moved;
    toast(n ? `Welcome to learners-room.com. Your progress came with you (${n} item${n===1 ? '' : 's'}).` : 'Welcome to learners-room.com. Your progress here was already up to date.');
  }
  if(window.LR_MOVE_TOO_BIG){
    const h = window.LR_MOVE_TOO_BIG.replace('https://', '');
    setTimeout(()=>{ toast(`Learners Room now lives at ${h}. Your progress is too large to move by link: use "Save progress to a file" here, then "Load progress from a file" on ${h}.`, 20000); }, 600);
  }
})();
/* for the browser tests (tests/e2e/check_two_learners.cjs): who is signed in, the profiles, and the switch steps */
window.LR_LEARNER = { who: ()=> Auth.user, profiles: ()=> Auth.profiles, keys: LR_KEYS, mine: lrMine, park: lrPark, set: (k, v)=> store.set(k, v) };
