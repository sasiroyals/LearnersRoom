/* 10-auth.js: Log in and sign up pages, the account menu, and progress sync.
   Accounts are Google accounts through Amazon Cognito when the site serves /config/accounts.json (written by the
   AWS deploy from the learnersroom-accounts stack, see infra/aws/README.md). Progress then lives in the learner's
   account and follows them to every device. Without that file (GitHub Pages, a copy opened from disk) accounts
   fall back to accounts kept in this browser only. */

const Auth = (()=>{
  let user = null, cfg = null, elsewhere = null, ready = null, sync = {state:'idle', at:0}, access = null;
  const subs = [];
  const emit = ()=> subs.forEach(f=>f(user));
  /* what follows a learner between devices: course, problems and drafts, DSA and Important 150, labs, drills, builds, coach and their plan */
  const SYNC = /^(cs\.(trophy|last|solved|draft)\.|lr\.(course|sd|op|algo|drill|daily|plan|notes|dsa|i150|build|coach|iq|last)\b)/;
  const progressKeys = ()=>{
    const out = {};
    try{ for(let i=0;i<localStorage.length;i++){ const k = localStorage.key(i); if(SYNC.test(k)) out[k] = localStorage.getItem(k); } }catch(e){}
    Object.keys(mem).forEach(k=>{ if(SYNC.test(k)) out[k] = mem[k]; });
    return out;
  };
  /* Several learners can share one browser. Progress lives in plain keys while someone is logged in; logging out
     moves it into that account's own box (lr.acct.<email>) and clears it, so the next person starts clean, and
     logging in brings that account's box back. Progress made before logging in stays with whoever logs in next. */
  const ACCT = email => 'lr.acct.' + email;
  const drop = k => { try{ localStorage.removeItem(k); }catch(e){} delete mem[k]; };
  const clearProgress = ()=>{
    try{ for(let i = localStorage.length - 1; i >= 0; i--){ const k = localStorage.key(i); if(k && SYNC.test(k)) localStorage.removeItem(k); } }catch(e){}
    Object.keys(mem).forEach(k=>{ if(SYNC.test(k)) delete mem[k]; });
  };
  const stash = email => { store.set(ACCT(email), JSON.stringify(progressKeys())); clearProgress(); };
  const unstash = (email, keepMine)=>{
    let box = null; try{ box = JSON.parse(store.get(ACCT(email)) || 'null'); }catch(e){ console.warn('Saved progress for this account could not be read', e); }
    if(!box) return false;
    Object.entries(box).forEach(([k, v])=>{ if(SYNC.test(k) && typeof v==='string' && !(keepMine && store.get(k)!==null)) store.set(k, v); });
    drop(ACCT(email));
    return true;
  };
  const localErr = m => { const e = new Error(m); e.friendly = m; return e; };

  /* ---- Google accounts through Amazon Cognito (authorization code flow with PKCE; the site holds no secret) ---- */
  const TOK = 'lr.cloud.auth', META = 'lr.cloud.sync', FLOW = 'lr.cloud.flow';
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
      if(!c || !/^https:\/\//.test(c.site || '') || !c.clientId || !c.authDomain || !/^https:\/\//.test(c.api || '')) throw new Error('config/accounts.json is missing site, clientId, authDomain or api');
      if(c.site.replace(/\/$/,'') !== location.origin){ elsewhere = c.site.replace(/\/$/,''); return; }
      cfg = Object.assign({}, c, {site: c.site.replace(/\/$/,''), api: c.api.replace(/\/$/,'')});
    }catch(e){ console.warn('Google accounts are off: the account settings could not be read', e); }
  }
  async function tokenCall(params){
    let r;
    try{ r = await fetch(`https://${cfg.authDomain}/oauth2/token`, {method:'POST', headers:{'content-type':'application/x-www-form-urlencoded'}, body:new URLSearchParams(Object.assign({client_id:cfg.clientId}, params))}); }
    catch(e){ const x = localErr('Could not reach the sign-in service. Check your connection.'); x.offline = true; throw x; }
    const j = await r.json().catch(()=>({}));
    if(!r.ok){ const x = localErr(j.error==='invalid_grant' ? 'Your sign-in has ended. Please continue with Google again.' : 'Signing in did not work. Please try again.'); x.code = j.error; throw x; }
    return j;
  }
  const keepTokens = (j, refresh)=> store.set(TOK, JSON.stringify({id:j.id_token, access:j.access_token, refresh:j.refresh_token || refresh, exp:Date.now() + (j.expires_in - 120)*1000}));
  async function accessToken(){
    const t = readJSON(TOK);
    if(!t) throw localErr('You are not signed in.');
    if(Date.now() < t.exp) return t.access;
    try{ const j = await tokenCall({grant_type:'refresh_token', refresh_token:t.refresh}); keepTokens(j, t.refresh); user = userOf(j.id_token); return j.access_token; }
    catch(e){ if(e.code==='invalid_grant') ended(); throw e; }
  }
  /* the refresh token expired or was revoked: this browser's progress stays as a guest's, to join whoever signs in next */
  function ended(){
    drop(TOK); drop(META); user = null; access = null; emit();
    toast('Your sign-in has ended, so progress is only saved in this browser for now. Log in with Google to keep saving it to your account.');
  }
  async function api(method, path, body){
    let r;
    for(let i = 0; i < 2; i++){
      const a = await accessToken();
      try{ r = await fetch(cfg.api + path, {method, headers:Object.assign({authorization:'Bearer ' + a}, body ? {'content-type':'application/json'} : {}), body: body ? JSON.stringify(body) : undefined}); }
      catch(e){ const x = localErr('offline'); x.offline = true; throw x; }
      if(r.status!==401) break;
      const t = readJSON(TOK); if(t){ t.exp = 0; store.set(TOK, JSON.stringify(t)); }   /* refresh once and try again */
    }
    const j = await r.json().catch(()=>({}));
    if(!r.ok){ const x = localErr(`The ${/^\/v1\/java\//.test(path) ? 'Java runner' : 'progress service'} answered ${r.status}${j.error ? ': ' + j.error : ''}`); x.status = r.status; throw x; }
    return j;
  }

  /* Free Member or Full Access Member: only the server knows (the payment webhook writes it) */
  async function loadAccess(){
    try{ const r = await api('GET', '/v1/me'); access = r.access==='full' ? 'full' : 'free'; emit(); }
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
    const j = await tokenCall({grant_type:'authorization_code', code:q.get('code'), redirect_uri:redirectUri(), code_verifier:flow.verifier});
    keepTokens(j); user = userOf(j.id_token);
    /* an account made on this browser before with the same email brings its saved box along */
    const s = store.get('lr.session');
    if(s && s===user.email) store.set('lr.session', '');
    else unstash(user.email, true);
    const local = progressKeys(), dirty = {};
    setMeta({sub:user.uid, seen:0, dirty:{}});
    let remote;
    try{ remote = (await api('GET', '/v1/progress?since=0')).items || {}; }
    catch(e){ drop(TOK); drop(META); user = null; throw localErr('Signed in, but your saved progress could not be read, so nothing was changed. Please try again in a minute.'); }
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

  /* ---- browser-only accounts ---- */
  const LS_USERS = 'lr.users', LS_SESSION = 'lr.session';
  const users = ()=>{ try{ return JSON.parse(store.get(LS_USERS) || '{}'); }catch(e){ return {}; } };
  async function hash(pw, salt){
    const data = new TextEncoder().encode(salt + ':' + pw);
    const buf = await crypto.subtle.digest('SHA-256', data);
    return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('');
  }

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
    get oldAccounts(){ return Object.keys(users()); },
    onChange(f){ subs.push(f); },
    init(){
      ready = (async()=>{
        await loadConfig();
        if(!cfg){
          const s = store.get(LS_SESSION), u = s && users()[s];
          user = u ? {uid:s, name:u.name, email:s} : null; emit(); return;
        }
        const q = new URLSearchParams(location.search);
        if(q.has('code') || q.has('error')){
          emit(); toast('Signing you in…');
          try{ const r = await finishSignIn(q); authReload(`Signed in as ${user.name}. ` + (r.went ? 'This browser’s progress is now saved to your account.' : r.came ? 'Your progress is back.' : 'Your progress will be saved to your account as you learn.')); }
          catch(e){ console.warn('Google sign-in failed', e); emit(); openAuth('login'); authError(e.friendly || 'Signing in did not work. Please try again.'); }
          return;
        }
        const t = readJSON(TOK);
        if(t && t.id){ try{ user = userOf(t.id); }catch(e){ drop(TOK); } }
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
    /* an account made on this browser before: check its password, put its progress back, then sign in with Google */
    async moveOld(email, pw){
      const u = users()[email];
      if(!u || u.hash !== await hash(pw, u.salt)) throw localErr('That email and password do not match an account made on this browser.');
      if(store.get(LS_SESSION)!==email){ unstash(email, false); store.set(LS_SESSION, email); }
      return this.google();
    },
    async signUp(name, email, pw){
      const all = users(); if(all[email]) throw localErr('An account with that email already exists. Try logging in.');
      const salt = crypto.getRandomValues(new Uint32Array(2)).join('-');
      all[email] = {name, salt, hash: await hash(pw, salt), created: Date.now()};
      store.set(LS_USERS, JSON.stringify(all)); store.set(LS_SESSION, email);
      user = {uid:email, name, email}; emit();
    },
    async logIn(email, pw){
      const u = users()[email];
      if(!u || u.hash !== await hash(pw, u.salt)) throw localErr('That email and password do not match an account on this device.');
      store.set(LS_SESSION, email); user = {uid:email, name:u.name, email};
      /* the page holds the previous learner's state in memory, so it starts again with this account's progress */
      if(unstash(email, false)) return 'reload';
      emit();
    },
    async logOut(){
      if(cfg && user){
        await push();
        if(Object.keys(meta().dirty).length) throw localErr('Your latest progress is not in your account yet (you may be offline). Log out again once you are back online, so nothing is lost.');
        const t = readJSON(TOK);
        if(t && t.refresh) await fetch(`https://${cfg.authDomain}/oauth2/revoke`, {method:'POST', headers:{'content-type':'application/x-www-form-urlencoded'}, body:new URLSearchParams({token:t.refresh, client_id:cfg.clientId})}).catch(e=> console.warn('Could not revoke the sign-in', e));
        drop(TOK); drop(META); clearProgress(); user = null;
        try{ sessionStorage.setItem('lr.flash', 'You are logged out. Your progress is saved in your account.'); }catch(e){}
        location.assign(`https://${cfg.authDomain}/logout?` + new URLSearchParams({client_id:cfg.clientId, logout_uri:redirectUri()}));
        return 'away';
      }
      if(user) stash(user.email);
      store.set(LS_SESSION, ''); user = null;
      return 'reload';
    },
    save: push,
    progress: progressKeys,
    syncs: k=> SYNC.test(k)
  };
})();

/* ---------------- account pages ---------------- */
let authView = 'login', prevMode = 'home';
const AUTH_TEXT = {
  login: {title:'Log in', sub:'Pick up the lesson you left, with your plan and notes.', btn:'Log in', side:'Pick up right where you stopped',
          sw:'New to Learners Room? <button type="button" data-auth="signup">Create a free account</button>'},
  signup:{title:'Create your account', sub:'Save your progress, notes and plan as you learn.', btn:'Create account', side:'Learn to see what your code does',
          sw:'Already have an account? <button type="button" data-auth="login">Log in</button>'}
};
function pwScore(p){ let s = 0; if(p.length>=8) s++; if(p.length>=12) s++; if(/[A-Z]/.test(p) && /[a-z]/.test(p)) s++; if(/\d/.test(p) && /[^A-Za-z0-9]/.test(p)) s++; return p ? Math.max(1,s) : 0; }
const CLOUD_TEXT = {
  login: {sub:'Continue with Google to pick up where you left off, on any device.'},
  signup:{sub:'Use your Google account. Your progress, notes and plan are saved to it, so they follow you to any device.'}
};
function setAuthView(v){
  authView = v; const T = AUTH_TEXT[v], su = v==='signup', cloud = Auth.cloud;
  /* with Google accounts the email form is only for moving an account that was made on this browser before */
  const old = cloud && v==='login' && Auth.oldAccounts.length > 0, form = !cloud || old;
  $('#auth-title').textContent = T.title; $('#auth-sub').textContent = cloud ? CLOUD_TEXT[v].sub : T.sub;
  $('#au-submit').textContent = old ? 'Move it to Google sign-in' : T.btn;
  $('#auth-side-h').textContent = T.side; $('#auth-switch').innerHTML = T.sw;
  $('#fld-name').hidden = !su || cloud; $('#au-meter').hidden = !su || cloud;
  $('#fld-email').hidden = $('#fld-pass').hidden = $('#au-submit').hidden = !form;
  $('#au-pass').autocomplete = su ? 'new-password' : 'current-password';
  $('#au-forgot').hidden = true;
  ['login','signup'].forEach(k=>{ const b = $('#seg-'+k); b.setAttribute('aria-selected', k===v); });
  $('#au-err').hidden = true; $('#au-ok').hidden = true;
  const note = $('#auth-note');
  if(cloud) note.textContent = 'Google shares only your name, email address and profile picture with Learners Room. Your progress is stored with your account.';
  else note.innerHTML = (Auth.elsewhere ? `Sign in with Google works on <a href="${esc(Auth.elsewhere)}/#/${v}">${esc(Auth.elsewhere.replace('https://', ''))}</a>. Here, accounts` : 'Accounts')
    + ` and progress are kept in this browser only; nothing is sent to a server. To continue on another device, <button type="button" class="link-btn inline" data-prog="export">save your progress to a file</button> and <button type="button" class="link-btn inline" data-prog="import">load it</button> there.`;
  bindProg(note);
  $('#au-google').hidden = !cloud; $('#au-or').hidden = !old;
  $('#auth-form').querySelectorAll('[data-auth]').forEach(b=> b.onclick = ()=>{ setAuthView(b.dataset.auth); history.replaceState(null,'','#/'+b.dataset.auth); });
  renderMeter();
}
function renderMeter(){
  const s = pwScore($('#au-pass').value), m = $('#au-meter');
  m.dataset.s = s; m.querySelector('span').textContent = ['', 'Weak', 'Fair', 'Good', 'Strong'][s];
}
/* the page the learner was on before the log in page, so Google sign-in can bring them back to it */
let authBack = '';
function openAuth(v){
  if(mode!=='auth'){ prevMode = mode; const h = typeof routeNow==='function' ? routeNow() : null; authBack = h && h!=='#/' ? h : ''; }
  setMode('auth'); setAuthView(v);
  if(location.hash !== '#/'+v) history.pushState(null,'','#/'+v);
  /* focus the first field, unless the learner (or a test) has already moved into the form: a late focus would
     send the rest of their typing into the wrong field */
  setTimeout(()=>{ if(!$('#auth-form').contains(document.activeElement)) (v==='signup' ? $('#au-name') : $('#au-email')).focus({preventScroll:true}); }, 30);
}
function authError(m){ const e = $('#au-err'); e.textContent = m; e.hidden = false; }
$('#au-pass').addEventListener('input', renderMeter);
['#au-name','#au-email','#au-pass'].forEach(s=> $(s).addEventListener('input', ()=>{ $('#au-err').hidden = true; }));
$('#au-eye').onclick = ()=>{ const p = $('#au-pass'), show = p.type==='password'; p.type = show ? 'text' : 'password'; $('#au-eye').textContent = show ? 'Hide' : 'Show'; $('#au-eye').setAttribute('aria-label', show ? 'Hide password' : 'Show password'); };
$('#auth-form').addEventListener('submit', async e=>{
  e.preventDefault();
  const name = $('#au-name').value.trim(), email = $('#au-email').value.trim().toLowerCase(), pw = $('#au-pass').value;
  $('#au-err').hidden = true; $('#au-ok').hidden = true;
  if(authView==='signup' && !name) return authError('Please tell us your name.');
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return authError('Please enter a valid email address.');
  if(pw.length < 8) return authError('Your password needs at least 8 characters.');
  const btn = $('#au-submit'); btn.disabled = true; btn.classList.add('busy');
  try{
    if(Auth.cloud){ await Auth.moveOld(email, pw); return; }   /* the page leaves for Google */
    const r = authView==='signup' ? await Auth.signUp(name, email, pw) : await Auth.logIn(email, pw); afterAuth(r);
  }
  catch(err){ authError(err.friendly || 'Something went wrong. Please try again.'); }
  finally{ btn.disabled = false; btn.classList.remove('busy'); }
});
$('#au-google').onclick = async ()=>{
  const b = $('#au-google'); b.disabled = true; b.classList.add('busy');
  try{ await Auth.google(); }   /* the page leaves for Google's sign-in */
  catch(err){ authError(err.friendly || 'Could not start Google sign-in. Please try again.'); b.disabled = false; b.classList.remove('busy'); }
};
function afterAuth(r){
  $('#au-pass').value = ''; renderMeter();
  history.replaceState(null,'',location.pathname + location.search);
  setMode(prevMode==='auth' ? 'home' : prevMode);
  if(r==='reload'){ authReload(`Signed in as ${Auth.user.name}. Your progress is back.`); return; }
  const u = Auth.user; if(u) toast(`Signed in as ${u.name}.`);
}

/* start the page again after the learner changes, so nothing from the previous learner stays on screen; the message waits in sessionStorage */
function authReload(msg){ try{ sessionStorage.setItem('lr.flash', msg); }catch(e){} location.reload(); }
function authFlash(){ let m = null; try{ m = sessionStorage.getItem('lr.flash'); sessionStorage.removeItem('lr.flash'); }catch(e){} if(m) toast(m); }

/* ---------------- account menu in the header ---------------- */
function renderAcct(){
  const u = Auth.user, el = $('#acct');
  if(!u){
    el.innerHTML = `${Auth.cloud ? '<span class="acct-tier" title="You are learning as a guest">Guest</span>' : ''}<button class="link-btn" data-go="login">Log in</button><button class="btn-primary sm" data-go="signup">Sign up</button>`;
  } else {
    const ini = (u.name||u.email||'?').trim().split(/\s+/).map(w=>w[0]).slice(0,2).join('').toUpperCase();
    el.innerHTML = `<button class="avatar" id="acct-btn" aria-haspopup="menu" aria-expanded="false" title="${esc(u.name)}">${u.photo ? `<img src="${esc(u.photo)}" alt="">` : esc(ini)}</button>
      <div class="menu" id="acct-menu" role="menu" hidden><div class="menu-who"><b>${esc(u.name)}</b><span>${esc(u.email||'')}</span>${Auth.access ? `<span class="tier-pill" data-tier="${Auth.access}">${Auth.access==='full' ? 'Full Access Member' : 'Free Member'}</span>` : ''}${Auth.cloud ? '<em class="menu-sync" id="acct-sync"></em>' : ''}</div><button role="menuitem" id="acct-home">Home</button><button role="menuitem" data-prog="export">Save progress to a file</button><button role="menuitem" data-prog="import">Load progress from a file</button><button role="menuitem" id="acct-out">Log out</button></div>`;
    bindProg($('#acct-menu'));
    const btn = $('#acct-btn'), menu = $('#acct-menu');
    btn.onclick = ev=>{ ev.stopPropagation(); menu.hidden = !menu.hidden; btn.setAttribute('aria-expanded', !menu.hidden); };
    $('#acct-home').onclick = ()=> goHome();
    $('#acct-out').onclick = async ()=>{
      try{ const r = await Auth.logOut(); if(r==='reload') authReload('You are logged out. Your progress is saved with your account on this browser.'); }
      catch(err){ menu.hidden = true; toast(err.friendly || 'Logging out did not work. Please try again.'); }
    };
    renderSync();
  }
  bindGo(el);
  const band = $('.cta-band'); if(band) band.hidden = !!u;
}
/* where the learner's progress stands with their account, shown under their email in the menu */
function renderSync(){
  const el = $('#acct-sync'); if(!el) return;
  const s = Auth.sync;
  el.dataset.s = s.state;
  el.textContent = {idle:'Progress saves to your account', saving:'Saving progress to your account…', saved:'All progress saved to your account',
    partial:'Saved, except items too large for your account', offline:'Offline: progress will save when you are back online', error:'Could not save to your account: will try again'}[s.state] || '';
}
document.addEventListener('lr-sync', renderSync);
document.addEventListener('click', e=>{ const m = $('#acct-menu'); if(m && !m.hidden && !e.target.closest('#acct')){ m.hidden = true; $('#acct-btn').setAttribute('aria-expanded', false); } });
document.addEventListener('keydown', e=>{ const m = $('#acct-menu'); if(e.key==='Escape' && m && !m.hidden){ m.hidden = true; $('#acct-btn').setAttribute('aria-expanded', false); $('#acct-btn').focus(); } });
function bindGo(root){ root.querySelectorAll('[data-go]').forEach(b=> b.onclick = ()=> openAuth(b.dataset.go)); }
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
function progExport(){
  const data = Auth.progress(), n = Object.keys(data).length;
  if(!n){ toast('Nothing to save yet: finish a lesson, a problem or a concept first.'); return; }
  const blob = new Blob([JSON.stringify({app:'learnersroom', version:1, saved:new Date().toISOString(), progress:data}, null, 1)], {type:'application/json'});
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `learnersroom-progress-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=> URL.revokeObjectURL(a.href), 1000);
  toast(`Saved ${n} progress item${n===1 ? '' : 's'} to ${a.download}.`);
}
function progImport(text){
  let d; try{ d = JSON.parse(text); }catch(e){ return toast('That file is not a Learners Room progress file: it is not valid JSON.'); }
  if(!d || d.app!=='learnersroom' || typeof d.progress!=='object' || !d.progress) return toast('That file is not a Learners Room progress file.');
  const ok = Object.entries(d.progress).filter(([k, v])=> Auth.syncs(k) && typeof v==='string');
  if(!ok.length) return toast('That file holds no progress to load.');
  ok.forEach(([k, v])=> store.set(k, v));
  if(Auth.user) Auth.save();
  toast(`Loaded ${ok.length} progress item${ok.length===1 ? '' : 's'}. Refreshing the page.`);
  setTimeout(()=> location.reload(), 1200);
}
function progPick(){
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'application/json,.json';
  inp.onchange = ()=>{ const f = inp.files && inp.files[0]; if(!f) return; f.text().then(progImport, ()=> toast('Could not read that file.')); };
  inp.click();
}
function bindProg(root){ if(root) root.querySelectorAll('[data-prog]').forEach(b=> b.onclick = ()=>{ const m = $('#acct-menu'); if(m) m.hidden = true; b.dataset.prog==='export' ? progExport() : progPick(); }); }
window.LR_PROG = { export: progExport, import: progImport };
/* the home page line under "Your progress": filled in once Auth knows whether Google accounts are on */
let youSubLocal = null;
function setYouSub(){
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
    setTimeout(()=>{ toast(`Learners Room now lives at ${h}. Your progress is too large to move by link: use "Save progress to a file" here, then "Load progress from a file" on ${h}.`); clearTimeout(tt); tt = setTimeout(()=> $('#toast').hidden = true, 20000); }, 600);
  }
})();
