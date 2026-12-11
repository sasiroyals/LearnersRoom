/* src/run/boot.js: the only script in the runner frame's page (build.py puts it inline and pins it by hash in the frame's
   content policy). The frame is <iframe sandbox="allow-scripts"> on an opaque origin: no cookies, no storage, no
   access to the page. It takes one "boot" message from the page that made it (the checked text of Skulpt and of
   src/run/engine.js), then passes every later message from that page to the engine. */
(()=>{
'use strict';
/* the network and new windows are closed here as well as by the content policy (default-src 'none', connect-src blob:) */
const shut = (o, names)=> names.forEach(n=>{ try{ Object.defineProperty(o, n, {value: undefined, writable: false, configurable: false}); }catch(e){} });
shut(self, ['XMLHttpRequest', 'WebSocket', 'WebTransport', 'EventSource', 'RTCPeerConnection', 'webkitRTCPeerConnection', 'RTCDataChannel', 'open', 'opener', 'BroadcastChannel', 'SharedWorker']);
try{ shut(Navigator.prototype, ['sendBeacon', 'serviceWorker']); }catch(e){}
const realFetch = self.fetch.bind(self);
try{ Object.defineProperty(self, 'fetch', {value: u=> /^blob:/.test(String(u && u.url || u)) ? realFetch(u) : Promise.reject(new TypeError('The Python runner has no network.')), writable: false, configurable: false}); }catch(e){}
const home = parent;
const say = m=> home.postMessage(Object.assign({lr: 'run', v: 1}, m), '*');
let booted = false;
addEventListener('message', e=>{
  if(e.source !== home) return;
  const m = e.data;
  if(!m || typeof m !== 'object' || m.lr !== 'run' || m.v !== 1 || typeof m.kind !== 'string') return;
  if(m.kind === 'boot'){
    if(booted || !Array.isArray(m.code) || !m.code.length || !m.code.every(s=> typeof s === 'string')) return;
    booted = true;
    try{ m.code.forEach(s=> (0, eval)(s)); self.lrRunFrame.start(say, m); }
    catch(err){ say({kind: 'fail', msg: String(err && err.message || err)}); }
    return;
  }
  if(booted && self.lrRunFrame) self.lrRunFrame.job(m);
});
say({kind: 'hello'});
})();
